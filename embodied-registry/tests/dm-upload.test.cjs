const test=require('node:test'),assert=require('node:assert/strict');
const {prepareUpload}=require('../.test-build/src/lib/dm-upload');
test('config preserves original bytes',async()=>{
 const f=new File(['speed: 1'],'robot.yaml');
 assert.equal((await prepareUpload(f)).data.toString(),'speed: 1');
});
test('reject fake, unsafe, empty and oversized uploads',async()=>{
 for(const [name,data] of [['wrong.jpg','fake'],['x.html','a'],['x.log',''],['x.txt',Buffer.alloc(3145729)],['x.cfg',Buffer.alloc(3)],['../x.ini','bad']])
  await assert.rejects(prepareUpload(new File([data],name)));
});
