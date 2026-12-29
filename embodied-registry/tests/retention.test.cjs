const test=require("node:test"),assert=require("node:assert/strict");
const {regressions,additions,weekOf}=require("../.test-build/src/lib/retention");
test("weekly UTC boundary",()=>assert.equal(weekOf(new Date("2027-01-03T23:59Z")),"2026-12-28"));
test("only new pins for a continuing profile context",()=>{
 const old={context_key:"sim",pins:["a"]};
 assert.deepEqual(additions(null,"sim",["a"]),[]);
 assert.deepEqual(additions(old,"real",["b"]),[]);
 assert.deepEqual(additions(old,"sim",["a","b"]),["b"]);
});
test("regression requires concrete loss of a match",()=>{
 const rows=(...s)=>s.map((status,i)=>({key:String(i),status}));
 assert.deepEqual(regressions(rows("match","match","review","match"),rows("unknown","review","mismatch","mismatch")),["3"]);
});
