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

const {batchProblem,attachments,objectKey}=require('../.test-build/src/lib/dm-file');
test('batch limits count and combined bytes',()=>{
 const files=Array(5).fill(new File(['test'],'qa.log'));
 assert.equal(batchProblem(files),undefined);
 assert.ok(batchProblem([...files,...files]));
 assert.ok(batchProblem(Array(2).fill(new File([Buffer.alloc(1600000)],'qa.log'))));
});
test('legacy download and extra files use separate keys',()=>{
 const row={attachment_name:'a.log',attachment_bytes:1,attachment_type:'text/plain'};
 assert.equal(attachments(row).length,1);
 assert.equal(objectKey('abc',0),'abc');
 assert.equal(objectKey('abc',1),'abc-1');
});
