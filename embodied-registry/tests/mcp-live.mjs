import assert from "node:assert/strict";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
const url=new URL(process.argv[2]||"https://knownrobot.com/mcp");
const client=new Client({name:"knownrobot-smoke",version:"1.0.0"});
const pair={
  "policy_url": "https://huggingface.co/aadarshram/act_pusht",
  "policy_revision": "6d403b142934aaef61fc07f5eec1515c4325751f",
  "dataset_url": "https://huggingface.co/datasets/lerobot/pusht",
  "dataset_revision": "7628202a2180972f291ba1bc6723834921e72c19"
};
const names=["search_artifacts","get_artifact","inspect_policy","inspect_dataset","check_compatibility","search_evidence"];
async function call(name,args){
 const result=await client.callTool({name,arguments:args});
 assert.ok(!result.isError,JSON.stringify(result.content).slice(0,240));
 const data=result.structuredContent;
 assert.equal(data.schema,"knownrobot-mcp/1.0");
 assert.deepEqual(JSON.parse(result.content[0].text),data);
 assert.equal(data.tool,name);
 console.log("PASS",name);
 return data;
}
try{
 await client.connect(new StreamableHTTPClientTransport(url,{requestInit:{headers:{"x-knownrobot-source":"qa"}}}));
 await client.ping();
 const {tools}=await client.listTools();
 assert.deepEqual(tools.map(t=>t.name).sort(),names.sort());
 assert.ok(tools.every(t=>t.annotations.readOnlyHint && !t.annotations.destructiveHint));
 console.log("PASS initialize, ping, discovery");
 const hits=await call("search_artifacts",{query:"pusht",limit:20});
 const item=hits.results.find(r=>r.slug==="huggingface-aadarshram-act-pusht");
 assert.ok(item);
 const artifact=await call("get_artifact",{slug:item.slug});
 assert.equal(artifact.url,item.url);
 assert.ok(artifact.revisions.length);
 const evidence=await call("search_evidence",{query:"pusht",limit:20});
 assert.ok(evidence.results.some(r=>r.url.endsWith("/pusht-act-policy-dataset-feature-map")));
 assert.ok(evidence.results.some(r=>r.kind==="assessment"&&r.source.revision.length===40));
 for(const kind of ["policy","dataset"]){
   const {report}=await call("inspect_"+kind,{url:pair[kind+"_url"],revision:pair[kind+"_revision"]});
   assert.equal(report.source.revision,pair[kind+"_revision"]);
   assert.ok(report[kind].features.length);
   assert.ok(!("snapshot" in report));
 }
 const {report}=await call("check_compatibility",pair);
 assert.equal(report.source.revision,pair.policy_revision);
 assert.equal(report.dataset.revision,pair.dataset_revision);
 assert.ok(report.comparison.length>=3);
 console.log(report.comparison.map(r=>[r.key,r.status]));
 for(const [name,args] of [["get_artifact",{slug:"nonexistent-knownrobot-smoke-record"}],["inspect_policy",{url:pair.dataset_url}],["inspect_dataset",{url:"https://example.com/foo/bar"}],["search_artifacts",{query:"test",limit:21}]]){
   const r=await client.callTool({name,arguments:args});
   assert.equal(r.isError,true,name);
 }
 const headers={accept:"application/json, text/event-stream","content-type":"application/json"};
 for(const [extra,body,code] of [[{origin:"https://example.org"},"{}",403],[{},"x".repeat(17000),413],[{},"{",400]]){
   const res=await fetch(url,{method:"POST",headers:{...headers,...extra},body});
   assert.equal(res.status,code);
 }
 assert.equal((await fetch(url,{headers:{accept:"text/event-stream"}})).status,405);
 console.log("PASS tool errors, origin, body size, malformed JSON, stream refusal");
}finally{await client.close()}
