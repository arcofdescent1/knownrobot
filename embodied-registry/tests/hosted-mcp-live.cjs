// Disposable, excluded KnownRobot QA account only. Run once, then --finish
// after simulating a revision for its watch. Never log credentials or redirect URLs.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const base="https://knownrobot.com",resource=base+"/mcp/account";
const pair={
  "policy_url": "https://huggingface.co/aadarshram/act_pusht",
  "policy_revision": "6d403b142934aaef61fc07f5eec1515c4325751f",
  "dataset_url": "https://huggingface.co/datasets/lerobot/pusht",
  "dataset_revision": "7628202a2180972f291ba1bc6723834921e72c19"
};
const finish=process.argv.includes("--finish");
const email=process.env.KR_QA_EMAIL;
assert(/^delivered\+kr13qa[0-9]*@resend\.dev$/.test(email),"Only use an isolated Resend QA address");
const {password}=require(process.env.KR_QA_LOGIN);
const redirect_uri="https://chatgpt.com/connector_platform_oauth_redirect";
const register=uri=>fetch(base+"/oauth/register",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({redirect_uris:[uri],token_endpoint_auth_method:"none"})});
let step="registration";
(async()=>{
 assert.equal((await register(redirect_uri+"?other=1")).status,400);
 assert.equal((await register("https://claude.ai/api/mcp/auth_callback")).status,201);
 const reg=await register(redirect_uri);
 assert.equal(reg.status,201);
 const {client_id}=await reg.json();
 const code_verifier=crypto.randomBytes(32).toString("base64url");
 const code_challenge=crypto.createHash("sha256").update(code_verifier).digest("base64url");
 const state=crypto.randomUUID();
 const params=new URLSearchParams({response_type:"code",client_id,redirect_uri,state,code_challenge,code_challenge_method:"S256",resource});
 const browser=await chromium.launch({channel:"chrome"});
 try{
 const p=await browser.newPage({serviceWorkers:"block"});
 p.setDefaultTimeout(13000);
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 await p.route("https://chatgpt.com/**",r=>r.fulfill({body:"QA callback"}));
 step="login";
 await p.goto(base+"/oauth/authorize?"+params);
 await p.getByText("No thanks",{exact:true}).click();
 await p.locator("input[name=email]").fill(email);
 await p.locator("input[name=password]").fill(password);
 await click("Log in");
 await p.waitForURL(u=>u.pathname==="/oauth/authorize");
 step="consent";
 await p.locator("input[name=permission]").first().waitFor();
 for(const box of await p.locator("input[name=permission]").all())await box.check();
 await click("Allow selected access");
 await p.waitForURL(u=>u.origin+u.pathname===redirect_uri);
 const q=new URL(p.url()).searchParams;
 assert(q.get("state")===state&&q.get("iss")===base);
 step="exchange";
 const exchange=uri=>fetch(base+"/oauth/token",{method:"POST",body:new URLSearchParams({grant_type:"authorization_code",client_id,code:q.get("code"),code_verifier,redirect_uri:uri,resource})});
 assert.equal((await exchange("https://claude.ai/api/mcp/auth_callback")).status,400);
 const result=await exchange(redirect_uri);
 assert.equal(result.status,200);
 assert.equal((await exchange(redirect_uri)).status,400);
 const initial=await result.json();
 const renew=(refresh_token,extra={})=>fetch(base+"/oauth/token",{method:"POST",body:new URLSearchParams({grant_type:"refresh_token",client_id,refresh_token,resource,...extra})});
 assert(initial.refresh_token);
 for(const bad of [{client_id:"other"},{scope:"publish"},{resource:base+"/other"}]){
   assert.equal((await renew(initial.refresh_token,bad)).status,400);
 }
 const rotated=await renew(initial.refresh_token);
 assert.equal(rotated.status,200);
 const {access_token,refresh_token,scope}=await rotated.json();
 assert(scope===initial.scope&&access_token!==initial.access_token&&refresh_token!==initial.refresh_token);
 assert.equal((await fetch(resource,{method:"POST",headers:{authorization:"Bearer "+initial.access_token,"content-type":"application/json"},body:"{}"})).status,401);
 console.log("PASS rotation, scope and client binding, invalidation");
 console.log("PASS login return, hosted consent, callback binding, exchange, replay");
 const rpc=(method,params)=>fetch(resource,{method:"POST",headers:{"x-knownrobot-source":"qa",authorization:"Bearer "+access_token,"content-type":"application/json",accept:"application/json, text/event-stream"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
 async function call(name,args={}){
  step=name;
  const response=await rpc("tools/call",{name,arguments:args});
  const {result}=await response.json();
  assert(result?.structuredContent&&!result.isError);
  return result.structuredContent;
 }
 const prefs=p.locator("input[name=revisions]");
 async function setMail(on){
  step="preferences "+on;
  await p.goto(base+"/notifications");
  assert.equal(await prefs.isChecked(),!on);
  await prefs.setChecked(on);
  await click("Save email preferences");
  await p.getByText("Email preferences saved.").waitFor();
  await p.reload();
  assert.equal(await prefs.isChecked(),on);
  console.log("PASS preference persisted",on);
 }
 if(!finish){
  const saved=await call("save_check",pair);
  step="saved check";
  await p.goto(saved.url);
  assert((await p.locator("main.editorial-page").innerText()).includes("act_pusht"));
  const draft=await call("draft_evidence",{check_id:saved.id,observation:"QA only. Never publish this test."});
  step="review";
  await p.goto(draft.review_url);
  await click("Approve and publish discussion");
  assert(await p.locator("input[name=reviewed]").evaluate(el=>el.validity.valueMissing));
  await click("Discard private draft");
  await p.getByText("Draft discarded.").waitFor();
  console.log("PASS saved report, review gate, discard");
  await setMail(true);
  await call("watch_repository",{url:pair.dataset_url});
  assert.equal((await call("get_updates",{unread_only:false})).watches.length,1);
 }else{
  assert.equal((await call("get_updates")).watches.length,1);
  await setMail(false);
  step="acknowledge";
  await click("Mark revision read");
  await p.getByRole("button",{name:"Mark revision read"}).waitFor({state:"hidden"});
  assert.equal((await call("get_updates")).watches.length,0);
  await click("Stop watching");
  await p.getByRole("button",{name:"Stop watching"}).waitFor({state:"hidden"});
  assert.equal((await call("get_updates",{unread_only:false})).watches.length,0);
 }
 step="revoke";
 await p.goto(base+"/settings/mcp");
 await p.getByRole("button",{name:"Revoke access"}).first().waitFor();
 while(await p.getByRole("button",{name:"Revoke access"}).count()){
  const count=await p.getByRole("button",{name:"Revoke access"}).count();
  await p.getByRole("button",{name:"Revoke access"}).first().click();
  await p.waitForFunction(n=>document.querySelectorAll('button[value="revoke"]').length===n-1&&document.body.innerText.includes("Access revoked."),count);
 }
 assert.equal((await rpc("tools/list",{})).status,401);
 assert.equal((await renew(refresh_token)).status,400);
 console.log("PASS watch and revocation");
 }finally{await browser.close()}
})().catch(e=>{console.error("Failed at",step,e.name,e.code||"",e.message.split("\n")[0].replace(/https?:\/\/\S+/g,"[url]").replace(/kr_[\w-]+/g,"[token]"));process.exitCode=1});
