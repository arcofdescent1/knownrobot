const {test}=require("node:test");
const assert=require("node:assert/strict");
const {verified,activeClaim,open,reviewed,details,separate,validConfirmation,sessionTime,threadPath}=require("../.test-build/src/lib/help-contract");
const setup={id:"a",kind:"setup",member:"author",thread:"t",state:"published",reviewed_by:"staff",details:{evidence:"https://github.com/org/a"}};
const attempt={...setup,id:"b",kind:"attempt",parent:"a",member:"replicator",details:{outcome:"Reproduced",evidence:"https://github.com/org/b",independent:"yes"}};
test("review requires a separate operator, independent evidence and same configuration",()=>{
 const qualifies=(entry,excluded=[])=>verified(setup,[entry],new Set(excluded));
 assert.ok(qualifies(attempt));
 for(const change of [{member:"author"},{reviewed_by:"author"},{reviewed_by:"replicator"},{state:"pending"},{state:"hidden"},{parent:"c"},{thread:"other"},{reviewed_by:null}])assert.ok(!qualifies({...attempt,...change}));
 for(const change of [{independent:"no"},{evidence:setup.details.evidence+"/"},{outcome:"Blocked"},{outcome:"Partial"},{outcome:"Failed"}])assert.ok(!qualifies({...attempt,details:{...attempt.details,...change}}));
 for(const person of ["replicator","author"])assert.ok(!qualifies(attempt,[person]));
 assert.ok(!separate({...setup,state:"hidden"},"another","https://github.com/org/c"));
 assert.ok(!reviewed({...setup,reviewed_by:"author"}));
});
test("confirmation requires current author, accepted post and resolved state",()=>{
 const question={id:"t",status:"resolved",author_id:"a",accepted_post_id:"p"};
 const confirm={thread:"t",member:"a",post:"p",kind:"confirm",state:"published"};
 assert.ok(validConfirmation(question,confirm));
 for(const patch of [{status:"open"},{accepted_post_id:null},{accepted_post_id:"changed"},{author_id:"other"}])assert.ok(!validConfirmation({...question,...patch},confirm));
 assert.ok(!validConfirmation(question,{...confirm,state:"hidden"}));
 assert.ok(!open(question));
 assert.ok(open({...question,status:"blocked",accepted_post_id:null}));
 assert.equal(threadPath({...question,artifacts:{slug:"act"}}),"/artifacts/act/discussions/t");
});
test("claims expire, sessions run for an hour in UTC",()=>{
 const start="2026-12-29T17:00:00.000Z",time=Date.parse(start);
 const claim={kind:"claim",created_at:start,state:"published"};
 assert.ok(activeClaim(claim,time+86399999));
 assert.ok(!activeClaim(claim,time+86400000));
 const session={details:{start}};
 assert.equal(sessionTime(session,time-1),"Upcoming");
 assert.equal(sessionTime(session,time),"Live");
 assert.equal(sessionTime(session,time+3600000),"Ended");
});
test("configuration submissions reject branches and private or credentialed links",()=>{
 const s={name:"Arm",context:"Physical",hardware:"SO-101",runtime:"LeRobot",protocol:"One fixed reset and recorded traces",result:"One trial completed after the reset",policy:"https://huggingface.co/org/model/tree/"+"a".repeat(40),evidence:"https://github.com/org/example"};
 assert.ok(details.setup.safeParse(s).success);
 for(const change of [{policy:"https://github.com/org/model/tree/main"},{evidence:"http://localhost/data"},{evidence:s.evidence+"?token=private"},{evidence:"https://user@github.com/org/data"}])assert.ok(!details.setup.safeParse({...s,...change}).success);
});
