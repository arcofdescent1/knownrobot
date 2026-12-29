const test=require("node:test"),assert=require("node:assert/strict");
const {record,status,pulse}=require("../.test-build/src/lib/chat-status");
const tab=crypto.randomUUID(),thread=crypto.randomUUID();
test("activity contains no drafts and typing requires a conversation",()=>{
 const event={kind:"typing",tab,seq:1};
 assert.ok(!pulse.safeParse(event).success);
 assert.ok(!pulse.safeParse({...event,thread,body:"private"}).success);
 assert.ok(pulse.safeParse({...event,thread}).success);
});
test("typing is isolated, expires, and ignores out of order updates",()=>{
 const map=new Map(),event={tab,thread,seq:1,kind:"typing"};
 record(map,event,100);
 assert.equal(status(map,thread,101),"Typing…");
 assert.equal(status(map,"other",101),"");
 assert.equal(status(map,thread,5101),"Online");
 assert.equal(status(map,thread,45101),"");
 record(map,{...event,kind:"stopped",seq:2},110);
 assert.equal(record(map,event,120),false);
 assert.equal(status(map,thread,121),"Online");
});
test("one tab going away does not hide another connected tab",()=>{
 const map=new Map(),event={tab,thread,seq:1,kind:"online"};
 record(map,event,10);
 record(map,{...event,tab:"other"},10);
 record(map,{...event,kind:"away",seq:2},20);
 assert.equal(status(map,thread,21),"Online");
 record(map,{...event,tab:"other",kind:"away",seq:2},30);
 assert.equal(status(map,thread,31),"");
});
