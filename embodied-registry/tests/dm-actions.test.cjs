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

test('pins shared, deletion clears pin, preferences scoped by role',()=>{
 const {preferenceKey,preference}=require('../.test-build/src/lib/dm-actions');
 for(const own of [true,false])assert.deepEqual(patch({action:'pin',value:true},own,'now'),{pinned_at:'now'});
 assert.equal(patch({action:'delete'},true,'now').pinned_at,null);
 assert.equal(preferenceKey(true,'muted'),'requester_muted');
 assert.equal(preferenceKey(false,'archived'),'recipient_archived');
 assert.equal(preference.safeParse({id,field:'status',value:true}).success,false);
});

test('pins and reminders use personal columns and drafts are account and conversation specific',()=>{
 const {draftKey,savedDraft,preferenceKey}=require('../.test-build/src/lib/dm-actions');
 assert.equal(preferenceKey(true,'pinned'),'requester_pinned');
 assert.equal(preferenceKey(false,'reminder'),'recipient_reminder');
 assert.notEqual(draftKey('a',id),draftKey('b',id));
 assert.notEqual(draftKey('a',id),draftKey('a',crypto.randomUUID()));
 assert.deepEqual(savedDraft.parse({body:'QA',reply:id,files:['file']}),{body:'QA',reply:id});
});
