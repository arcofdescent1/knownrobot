const {test}=require("node:test");
const assert=require("node:assert/strict");
const {parseRda,coverage,maxBytes}=require("../.test-build/src/lib/rda");
const target={repository:"lerobot/pusht",revision:"a".repeat(40),episodes:2,frames:4};
const source={...target,scope:"full"};
function fixture(){
 return {report_schema_version:"1.5",tool_version:"0.12.7",audit_effective:true,
 dataset:{num_episodes:2,total_frames:4,path:"private-machine"},
 summary:{total_episodes:2,verdict_counts:{PASS:1,REVIEW:1,EXCLUDE:0,UNVERIFIABLE:0},
 pass_rate:0.5,review_episodes:[1],exclude_episodes:[],unverifiable_episodes:[]},
 skipped_by_missing_dep:{av:2},
 episodes:["PASS","REVIEW"].map((verdict,episode_index)=>({episode_index,verdict,num_frames:2,
 task_description:"private-machine",metrics:{
 idle_ratio:{availability:"available",assessment:{status:"review",reason:"private-machine"}},
 video_freeze:{availability:"not_available",assessment:{status:"na"}}
 }}))};
}
const parse=r=>parseRda(JSON.stringify(r));
test("RDA strips paths, descriptions and reasons and preserves flags and missing checks",()=>{
 const a=parse(fixture());
 assert.equal(a.skipped,2);assert.equal(a.missingAv,2);assert.equal(a.observed,4);
 assert.deepEqual(a.groups.REVIEW,[1]);assert.equal(a.metrics[0].flagged,2);assert.equal(a.metrics[1].unavailable,2);
 assert.doesNotMatch(JSON.stringify(a),/private-machine/);
});
test("RDA structural validation fails closed",()=>{
 for(const change of [r=>r.report_schema_version="1.6",r=>r.episodes=[],r=>r.episodes[1].episode_index=0,
 r=>r.episodes[1].episode_index=2,r=>r.episodes[0].verdict="OK",r=>r.summary.verdict_counts.PASS=2,
 r=>r.summary.total_episodes=1,r=>r.episodes[0].num_frames=-1,r=>r.dataset.total_frames=5,
 r=>r.summary.pass_rate=1,r=>r.summary.review_episodes=[0],r=>r.skipped_by_missing_dep.av=-1,
 r=>r.episodes[0].metrics.idle_ratio.assessment.status="invalid",r=>delete r.audit_effective]){
 const r=fixture();change(r);assert.throws(()=>parse(r));
 }
 assert.throws(()=>parseRda("{"),/Invalid JSON/);
 assert.throws(()=>parseRda(" ".repeat(maxBytes+1)),/16 MiB/);
});
test("RDA coverage is distinct from attribution and audit effectiveness",()=>{
 const r=fixture();r.audit_effective=false;
 const a=parse(r);assert.equal(a.effective,false);
 assert.match(coverage(a,target,source),/remain unverified/);
 for(const field of ["repository","revision","scope"])assert.match(coverage(a,target,{...source,[field]:""}),/Unverified/);
 for(const field of ["repository","revision"])assert.match(coverage(a,target,{...source,[field]:"different"}),/Mismatch/);
 assert.match(coverage(a,target,{...source,scope:"subset"}),/Partial/);
 assert.match(coverage(a,{...target,frames:undefined},source),/Unverified/);
 assert.match(coverage(a,{...target,episodes:206},source),/Mismatch/);
 r.dataset.num_episodes=206;r.dataset.total_frames=25650;
 assert.match(coverage(parse(r),{...target,episodes:206,frames:25650},source),/Partial/);
});
