const {test}=require('node:test'),assert=require('node:assert/strict');
const {messageChange,patch}=require('../.test-build/src/lib/dm-actions');
const id=crypto.randomUUID();
test('recipient cannot change content or erase messages',()=>{
 for(const action of ['edit','delete'])assert.equal(patch({action,id,body:'changed'},false,'now'),null);
 assert.equal(patch({action:'delete',id},true,'now').attachment_name,null);
});
test('reaction updates only the current participant',()=>{
 assert.deepEqual(patch({action:'react',id,value:'like'},false,'now'),{recipient_reaction:'like'});
 assert.deepEqual(patch({action:'react',id,value:null},true,'now'),{sender_reaction:null});
 assert.equal(messageChange.safeParse({id,action:'react',value:'unknown'}).success,false);
 assert.equal(messageChange.safeParse({id,action:'edit',body:'  '}).success,false);
});
