// Disposable QA identity only. Leaves a private saved check and draft until fixture cleanup.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
const {key,code,verifier}=JSON.parse(readFileSync(process.env.KR_DISPOSABLE_FIXTURE,"utf8"));
const base="https://knownrobot.com",resource=base+"/mcp/account";
const pair={
  "policy_url": "https://huggingface.co/aadarshram/act_pusht",
  "policy_revision": "6d403b142934aaef61fc07f5eec1515c4325751f",
  "dataset_url": "https://huggingface.co/datasets/lerobot/pusht",
  "dataset_revision": "7628202a2180972f291ba1bc6723834921e72c19"
};
const redirect_uri="http://127.0.0.1:49178/callback";
async function connect(token,n){
 const client=new Client({name:"knownrobot-smoke",version:"1.0.0"});
 await client.connect(new StreamableHTTPClientTransport(new URL(resource),{requestInit:{headers:{authorization:"Bearer "+token,"x-knownrobot-source":"qa"}}}));
 const {tools}=await client.listTools();
 assert.equal(tools.length,n);
 assert(!tools.some(t=>t.name.includes("publish")));
 return client;
}
for(const authorization of ["","Bearer invalid"]){
 const r=await fetch(resource,{method:"POST",headers:{authorization,"content-type":"application/json"},body:"{}"});
 assert.equal(r.status,401);
 assert.match(r.headers.get("www-authenticate"),/resource_metadata/);
}
assert.equal((await (await fetch(base+"/.well-known/oauth-protected-resource/mcp/account")).json()).resource,resource);
assert.equal((await (await fetch(base+"/.well-known/oauth-authorization-server")).json()).issuer,base);
console.log("PASS auth challenge and discovery");
if(code&&!process.argv.includes("--skip-exchange")){
 const reg=await fetch(base+"/oauth/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({redirect_uris:[redirect_uri]})});
 assert.equal(reg.status,201);
 const {client_id}=await reg.json();
 const exchange=code_verifier=>fetch(base+"/oauth/token",{method:"POST",body:new URLSearchParams({grant_type:"authorization_code",client_id,code,code_verifier,redirect_uri,resource})});
 assert.equal((await exchange("x".repeat(43))).status,400);
 const response=await exchange(verifier);
 assert.equal(response.status,200);
 assert.equal((await exchange(verifier)).status,400);
 const limited=await connect((await response.json()).access_token,8);
 assert((await limited.listTools()).tools.every(t=>t.annotations.readOnlyHint));
 await limited.close();
 console.log("PASS PKCE, replay rejection, read-only discovery");
}
const c=await connect(key,14);
async function call(name,args={},fail=false){
 const r=await c.callTool({name,arguments:args});
 assert.equal(!!r.isError,fail,name+" failed");
 console.log("PASS",name,fail?"rejected":"");
 return r.structuredContent;
}
try{
 const {id}=await call("save_check",pair);
 assert((await call("list_saved_checks")).checks.some(x=>x.id===id));
 assert((await call("get_saved_check",{id})).report.comparison);
 const draft=await call("draft_evidence",{check_id:id,observation:"Temporary QA check. Do not publish."});
 assert.equal(draft.status,"private_review_required");
 assert(draft.review_url.startsWith(base+"/settings/mcp?draft="));
 const url=pair.dataset_url,revision="0".repeat(40); // synthetic stale baseline
 assert(!(await call("get_updates",{unread_only:false})).watches.length,"Expected empty QA watches");
 const {watch}=await call("watch_repository",{url,revision});
 try{
  assert.equal((await call("watch_repository",{url})).watch.id,watch.id);
  const [alert]=(await call("get_updates")).watches;
  assert.equal(alert.id,watch.id);
  await call("acknowledge_revision",{id:watch.id,head:revision},true);
  await call("acknowledge_revision",{id:watch.id,head:alert.head});
  assert.equal((await call("get_updates")).watches.length,0);
 }finally{await call("unwatch_repository",{id:watch.id})}
 assert.equal((await call("get_updates",{unread_only:false})).watches.length,0);
}finally{await c.close()}
