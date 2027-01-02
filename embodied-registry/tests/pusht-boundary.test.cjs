const {test}=require("node:test");
const assert=require("node:assert/strict");
const first=require("../public/pusht-0.6.0.json");
const second=require("../public/pusht-0.7.1.json");
test("pinned PushT releases agree on all six action windows",()=>{
 assert.deepEqual(first.cases,second.cases);
 assert.deepEqual([first.packages.lerobot,second.packages.lerobot],["0.6.0","0.7.1"]);
 for(const run of [first,second]){
  assert.equal(run.revision,"7628202a2180972f291ba1bc6723834921e72c19");
  assert.equal(run.episode,0);
  assert.equal(run.fps,10);
  assert.equal(run.omitted,"observation.image");
 }
 assert.equal(first.cases.length,6);
 for(const width of [3,16])for(const anchor of [158,159,160]){
  const row=first.cases.find(c=>c.anchor===anchor&&c.width===width);
  const idx=Array.from({length:width},(_,i)=>anchor+i);
  assert.deepEqual(row.action_x,idx.map(i=>i===158?159:i===159?161:164));
  assert.deepEqual(row.action_is_pad,idx.map(i=>i>160));
 }
});
