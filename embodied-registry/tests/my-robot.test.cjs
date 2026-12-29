const {test}=require("node:test");
const assert=require("node:assert/strict");
const {workspace,assess,recommend,policies}=require("../.test-build/src/lib/my-robot");
const id=crypto.randomUUID();
const robot={id,name:"Desk",family:"SO-101",context:"Physical",gripper:"",units:"",order:"",environment:"",hz:"",state:"6",action:"6",cameras:["wrist","overhead"].map(key=>({key,view:key,width:"640",height:"480"}))};
const data={active:id,robots:[robot],environments:[]};
test("validate private workspaces and references",()=>{
 assert.ok(workspace.safeParse(data).success);
 for(const d of [{active:""},{robots:[robot,robot]},...[{environment:crypto.randomUUID()},{action:"-1"},{cameras:[robot.cameras[0],{...robot.cameras[0],key:"observation.images.wrist"}]}].map(x=>({robots:[{...robot,...x}]}))])assert.equal(workspace.safeParse({...data,...d}).success,false);
});
test("separate simulation, named hardware and unknown targets",()=>{
 const candidates=recommend(robot);
 assert.equal(candidates.length,1);
 assert.match(candidates[0].p.title,/SO-101/);
 assert.equal(candidates[0].differences,0);
 assert.ok(candidates[0].reviews>=4);
 assert.equal(recommend({...robot,context:"Simulation"})[0].differences,1);
 assert.deepEqual(recommend({...robot,family:"Other"}),[]);
 assert.ok(policies.every(p=>/^[0-9a-f]{40}$/.test(p.pin)));
});
test("wrong width, camera key, unverified viewpoint, package and frequency",()=>{
 const target={...recommend(robot)[0].p,dependencies:["lerobot==0.4.0"],fps:10};
 const result=assess({...robot,hz:"10",action:"7",cameras:[robot.cameras[0]]},target,{lerobot:"0.3.0"});
 assert.equal(result.differences,3);
 assert.ok(result.rows.some(x=>x.field.includes("viewpoint")&&x.status==="Review"));
 assert.ok(result.rows.some(x=>x.field.includes("Hz")&&x.status==="Review"));
});
test("PushT profiles rank image declarations above missing image matches",()=>{
 const list=recommend({...robot,family:"PushT",context:"Simulation",state:"2",action:"2",cameras:[{key:"observation.image",width:"96",height:"96",view:"top"}]});
 assert.equal(list.length,4);
 assert.match(list.at(-1).p.title,/keypoints/);
});
