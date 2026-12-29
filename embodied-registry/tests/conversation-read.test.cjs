const test = require("node:test");
const assert = require("node:assert/strict");
const { readConversation } = require("../.test-build/src/lib/conversation-read");
const id = "2a5e3531-e4e8-4438-bdc0-d40311589537";
const through = "2026-01-01T00:00:00.000Z";
const input = { id, through };
function fixture() {
  const row = { recipient_id:"a", read_at:null, created_at:through };
  const notice = { ...row, href:"/messages/"+id, event_type:"message_request" };
  const message = { ...row, conversation_id:id };
  const later = "2026-01-01T00:00:01.000Z";
  const tables = {
    message_conversations:[{id,requester_id:"a",recipient_id:"b"}],
    direct_messages:[message,{...message,recipient_id:"b"},{...message,created_at:later}],
    notifications:[notice,{...notice,event_type:"direct_message"},{...notice,recipient_id:"b"},
      {...notice,href:notice.href+"1"},{...notice,event_type:"discussion_reply"},
      {...notice,created_at:later},{...notice,read_at:"earlier"}],
  };
  const db = {from(table){
    let rows=tables[table], patch;
    return {
      update(value){patch=value;return this},
      select(){if(!patch)return this;rows.forEach(r=>Object.assign(r,patch));return {data:rows}},
      maybeSingle(){return {data:rows[0]}},
      eq(k,v){rows=rows.filter(r=>r[k]===v);return this},
      is(k,v){return this.eq(k,v)},
      in(k,v){rows=rows.filter(r=>v.includes(r[k]));return this},
      lte(k,v){rows=rows.filter(r=>r[k]<=v);return this},
    };
  }};
  return {db,...tables};
}
test("only the viewer's matching messages and notices through the snapshot are read", async()=>{
  const {db,direct_messages:m,notifications:n}=fixture();
  assert.equal(await readConversation(db,"a",input),true);
  const now=m[0].read_at;
  assert.ok(now);
  assert.deepEqual(m.map(r=>r.read_at),[now,null,null]);
  assert.deepEqual(n.map(r=>r.read_at),[now,now,null,null,null,null,"earlier"]);
  assert.equal(await readConversation(db,"a",input),false);
});
test("opening an already-read thread reconciles request and message notifications",async()=>{
  const {db,direct_messages:m,notifications:n}=fixture();
  m[0].read_at="earlier";
  assert.equal(await readConversation(db,"a",input),true);
  assert.ok(n[0].read_at && n[1].read_at);
  assert.equal(m[0].read_at,"earlier");
});
test("invalid receipts and nonmembers cannot mark a thread read",async()=>{
  const {db,notifications:n}=fixture();
  assert.equal(await readConversation(db,"c",input),false);
  assert.equal(await readConversation(db,"a",{id,through:"invalid"}),false);
  assert.equal(n[0].read_at,null);
});

test("only newly read messages in accepted conversations notify the sender",async()=>{
  for(const status of ["pending","declined","closed","accepted"]){
    const {db,message_conversations}=fixture();
    message_conversations[0].status=status;
    const seen=[];
    await readConversation(db,"a",input,peer=>seen.push(peer));
    await readConversation(db,"a",input,peer=>seen.push(peer));
    assert.deepEqual(seen,status==="accepted"?["b"]:[]);
  }
});
