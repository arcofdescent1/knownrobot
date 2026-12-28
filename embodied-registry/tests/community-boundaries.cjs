const {test}=require("node:test");
const assert=require("node:assert/strict");
const {safeReturn}=require("../src/lib/return-path.ts");
const {acceptsClinic}=require("../src/lib/clinic-window.ts");

test("only staffed, future clinics with available seats take submissions",()=>{
 const clinic={starts_at:"2027-01-02T17:00:00Z",host_confirmed:true,status:"open",capacity:5,clinic_submissions:[{count:4}]};
 const time=Date.parse(clinic.starts_at);
 assert.equal(acceptsClinic(clinic,time-1),true);
 for(const now of [time,time+1])assert.equal(acceptsClinic(clinic,now),false);
 for(const diff of [{host_confirmed:false},{status:"cancelled"},{status:"full"},{clinic_submissions:[{count:5}]},{starts_at:"unknown"}]){
   assert.equal(acceptsClinic({...clinic,...diff},time-1),false);
 }
});
test("return paths preserve context and reject non-local targets",()=>{
 for(const path of ["/discussions/new?note=fetchreach-feedback-control","/artifacts/example?tab=discussions#reply","/sprints#apply"]){
  assert.equal(safeReturn(path),path);
 }
 for(const path of [null,"https://example.org","//example.org","/\\example.org","/a/..//example.org","/\texample.org"]){
  assert.equal(safeReturn(path),"/dashboard");
 }
});
