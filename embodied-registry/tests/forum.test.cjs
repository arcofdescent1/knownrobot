const {test}=require('node:test'),assert=require('node:assert/strict');
const {branches,rank,boardKey}=require('../.test-build/src/lib/forum');
test('forum ranking respects votes and age',()=>{
 const today='2026-01-02',now=Date.parse(today);
 assert.ok(rank('hot',1,2,today,now)>rank('hot',1,2,'2026-01-01',now));
 assert.equal(rank('top',3,0,today,now),3);
 assert.equal(rank('new',0,0,today,now),now);
 assert.equal(boardKey('constructor'),undefined);
});
test('forum nests descendants and retains replies with missing parents',()=>{
 const tree=branches([{id:'a',parent_id:null},{id:'b',parent_id:'a'},{id:'c',parent_id:'b'},{id:'d',parent_id:'missing'}]);
 assert.equal(tree.get('b')[0].id,'c');
 assert.deepEqual(tree.get('').map(p=>p.id),['a','d']);
});

test('mentions link once per recipient and ignore fenced and inline code',()=>{
 const {forumText}=require('../.test-build/src/lib/forum-text');
 const result=forumText('Hello @Alex and @alex. `@example` '+ '\n```py\n@sample\n```');
 assert.deepEqual(result.handles,['alex']);
 assert.match(result.text,/people\/alex/);
 assert.equal(forumText('@one @two @three @four @five @six').handles.length,5);
});

const {publicRobot,embeddedReport,solutionVerified}=require('../.test-build/src/lib/forum-robot');
test('robot sharing omits names and camera identifiers',()=>{
 const s=publicRobot({name:'private',family:'SO-101',cameras:[{key:'private',width:640,height:480}]});
 assert.match(s,/SO-101.*640.*480/);assert.doesNotMatch(s,/private/);
 assert.equal(embeddedReport('https://knownrobot.com/reports?source=missing'),undefined);
});
test('verified solution needs linked setup, confirmation and independent evidence',()=>{
 const t={id:'t',author_id:'a',accepted_post_id:'p',status:'resolved'};
 const common={thread:'t',state:'published',reviewed_by:'r'};
 const s={...common,id:'s',post:'p',kind:'setup',member:'b',details:{evidence:'https://example.org/first'}};
 const c={...common,kind:'confirm',member:'a',post:'p'};
 const e={...common,kind:'attempt',parent:'s',member:'d',details:{independent:'yes',outcome:'Reproduced',evidence:'https://example.org/second'}};
 const check=(rows,exclude=[],setup=s)=>solutionVerified(t,'b',setup,rows,new Set(exclude));
 assert.ok(check([c,e]));
 for(const rows of [[c],[e],[c,{...e,member:'b'}]])assert.equal(check(rows),false);
 assert.equal(check([c,e],['b']),false);
 assert.equal(check([c,e],[],{...s,post:null}),false);
});
