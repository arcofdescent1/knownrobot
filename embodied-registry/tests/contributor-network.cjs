const assert=require("node:assert/strict");
const {test}=require("node:test");
const {edition,roster,suggest}=require("../.test-build/src/lib/network.js");
const {getFieldNote}=require("../.test-build/src/lib/field-notes.js");
test("50 named automations trade roles and cite real Field Notes",()=>{
 const bots=roster();
 assert.equal(new Set(bots.map(p=>p.id)).size,50);
 assert.equal(new Set(bots.map(p=>p.name)).size,50);
 const cards=edition(40500);
 assert.deepEqual(cards,edition(40500));
 assert.equal(new Set(cards.map(p=>p.note)).size,25);
 for(const [i,c] of cards.entries()){
  assert(getFieldNote(c.note),c.note);
  assert.equal(c.asker.id,edition(40501)[i].responder.id);
  assert.notEqual(c.question,edition(40501)[i].question);
 }
});
test("worked examples stay finite and internally distinct across a year",()=>{
 for(let s=40000;s<40730;s++){
  const batch=edition(s);
  assert.equal(new Set(batch.map(c=>c.question)).size,25);
  assert.doesNotMatch(JSON.stringify(batch),/NaN|undefined|Infinity/);
 }
});
test("no chatter on unrelated or ambiguous discussions and no member text echoed",()=>{
 assert.equal(suggest("Does this work?",null,12),null);
 assert.equal(suggest("gripper with a camera port",null,12),null);
 const r=suggest("HWC or CHW? private-text",null,12);
 assert.equal(r.note,"lerobot-chw-hwc");
 assert(!r.body.includes("private-text"));
 assert.match(suggest("What runtime details are required to reproduce ACT PushT?",null,12).body,/controller clock/);
});
