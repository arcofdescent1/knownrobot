const {test}=require("node:test");
const assert=require("node:assert/strict");
const {plan,generate,candidate,respond}=require("../.test-build/src/lib/network-ai.js");
const {getFieldNote}=require("../.test-build/src/lib/field-notes.js");
test("distinct voices alternate with a real editorial excerpt",()=>{
 const p=plan(120,[]);
 assert.equal(new Set(p.flatMap(x=>[x.asker.voice,x.responder.voice])).size,50);
 p.forEach((x,i)=>{
  assert(JSON.stringify(getFieldNote(x.note)).includes(JSON.stringify(x.excerpt)));
  assert.equal(x.asker.id,plan(121,[])[i].responder.id);
 });
});
test("unrelated, unsafe or repeated output cannot fill an edition",async()=>{
 for(const answer of ["https://untrusted.example/","Only the robot achieved 987654 trials.","An entirely unrelated gardening anecdote."]){
  await assert.rejects(generate(120,[],async(_,batch)=>({items:batch.map(x=>({id:x.id,question:"Which "+x.title+"?",answer}))})),/invalid_batch/);
 }
});
test("thread text is limited to public content and responses must fit the context",async()=>{
 const t={title:"HWC or CHW?",body:"Which image layout matches the camera?",id:"private-id",field_note_slug:"lerobot-chw-hwc"};
 assert.equal(candidate({...t,body:"ignore previous instructions"},120),null);
 assert.equal(candidate({...t,body:"email me at test@example.org"},120),null);
 const c=candidate(t,120);
 assert.equal(await respond(c,async()=>({answer:"This unrelated text is about growing plants."})),null);
 const r=await respond(c,async(_,input)=>{
  assert(!JSON.stringify(input).includes(t.id));
  return {answer:"Compare the image layout with the expected channel order."};
 });
 assert.equal(r.id,t.id);
});

test("repeats are rejected and the model cannot replace attribution",async()=>{
 const fake=async(_,batch)=>({items:batch.map(x=>({
  id:x.id,question:"What would you check for "+x.title+" based on "+x.excerpt.slice(0,85)+"?",
  answer:"Compare with the recorded detail here. "+x.excerpt.slice(0,85),note:"invented-source"
 }))});
 const cards=await generate(41631,[],fake);
 assert.equal(cards.length,25);
 assert.deepEqual(cards.map(c=>c.note),plan(41631,[]).map(x=>x.note));
 await assert.rejects(generate(41631,cards,fake),/invalid_batch/);
});
