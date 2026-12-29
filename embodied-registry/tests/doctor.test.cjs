const {test}=require('node:test');
const assert=require('node:assert/strict');
const {checks,diagnose,guide,privateQuery,priorities}=require('../.test-build/src/lib/doctor');
const {matchesDiscovery}=require('../.test-build/src/lib/discovery-contract');
const {getFieldNote}=require('../.test-build/src/lib/field-notes');
const {events,pages}=require('../.test-build/src/lib/traffic');
test('errors resolve to actionable local checks and existing sources',()=>{
 for(const [q,k] of [["KeyError: 'action_is_pad'","padding"],["policy image features name mismatch","camera"],["IndexError: single positional indexer is out-of-bounds","index"],["CHW camera","layout"],["bad codebase_version","version"],["unrelated noise","unknown"]])assert.equal(diagnose(q),k);
 for(const k of Object.keys(checks))if(guide(k).startsWith('/field-notes/'))assert.ok(getFieldNote(checks[k][2]),k);
 assert.ok(matchesDiscovery("LeRobot action_is_pad missing?", "KeyError: 'action_is_pad'"));
 assert.ok(matchesDiscovery("SO-101 robot","SO101"));
});
test('debug text stays out of search parameters',()=>{
 for(const s of ["KeyError: 'action_is_pad'","Traceback (most recent call last)","File '/home/test/secret.py'","a\nb","token=example"])assert.ok(privateQuery(s));
 assert.equal(privateQuery("SO-101 camera"),false);
});
test('prioritize mismatches, preserve row order, avoid treating metadata as proof',()=>{
 const rows=[{key:'Rate (Hz)',status:'unknown'},{key:'observation.image',status:'review',reason:'Possible CHW to HWC'},{key:'action',status:'mismatch'},{status:'match'}];
 assert.deepEqual(priorities(rows).map(x=>x.issue),['action','layout','timing']);
 assert.equal(rows[0].status,'unknown');
 assert.ok(pages.includes('/robot-doctor'));
 for(const e of ['doctor_matched','doctor_unmatched','diagnostic_resolved','diagnostic_blocked','diagnostic_copy'])assert.ok(events.includes(e));
});
