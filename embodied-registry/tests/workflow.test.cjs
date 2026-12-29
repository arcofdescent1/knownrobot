const {test}=require("node:test");
const assert=require("node:assert/strict");
const {review}=require("../.test-build/src/lib/config-review");
const {impact}=require("../.test-build/src/lib/revision-impact");
test("review requires matching architecture and no unrelated drift",()=>{
 const local={type:"act",n_action_steps:2,chunk_size:8};
 const trusted={...local,n_action_steps:4};
 const preview=review({policy:local},{policy:trusted});
 assert.deepEqual(preview.patch,[{op:"test",path:"/policy/n_action_steps",value:2},{op:"replace",path:"/policy/n_action_steps",value:4}]);
 for(const delta of [{type:"other"},{n_action_steps:20},{token:"secret"},{output_shapes:{action:[9]}}])
 assert.equal(review(local,{...trusted,...delta}).patch.length,0);
 assert.equal(local.n_action_steps,2);
});
test("revision review detects processor additions and action changes separately",()=>{
 const config=n=>({path:"config.json",text:JSON.stringify({type:"act",input_shapes:{state:[6]},output_shapes:{action:[n]}})});
 const a={files:[config(6)],revisionUrl:"before"},b={files:[config(7),{path:"policy_preprocessor.json",text:"{}"}],revisionUrl:"after"};
 const d=impact(a,b);
 assert.equal(d.changes.length,3);
 const changed={...b,files:[config(7),{path:"policy_preprocessor.json",text:'{"edited":true}'}]};
 assert.equal(impact(b,changed).changes.length,1);
 assert.equal(impact(b,changed).changes[0].field,"File \u00b7 policy_preprocessor.json");
 assert.match(d.issue,/policy_preprocessor/);
 assert.ok(d.changes.some(c=>c.field.includes("action")));
 assert.equal(impact(a,a).changes.length,0);
 assert.match(impact({files:[]},{files:[]}).title,/Inconclusive/);
});
test("dataset FPS changes have timing guidance",()=>{
 const info=fps=>({files:[{path:"meta/info.json",text:JSON.stringify({fps,features:{state:{shape:[2]}}})}]});
 assert.match(impact(info(10),info(20),true).changes[0].next,/clock/);
});
