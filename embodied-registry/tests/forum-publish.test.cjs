const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {compileFunction}=require("node:vm");
const ts=require("typescript");
const sharp=require("sharp");

// Exercise production actions against isolated session, database and storage doubles.
function load(file, deps){
 const src=readFileSync("src/"+file+".ts","utf8");
 const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const result={};
 compileFunction(js,["require","exports"])(id=>deps[id]||{},result);
 return result;
}
function setup(){
 const a=crypto.randomUUID(),b=crypto.randomUUID();
 const rows={profiles:[{id:a,handle:"alice"},{id:b,handle:"bravo"}]},objects=new Map(),signals=[];
 let actor=a;
 const db={
  storage:{from(name){
   assert.equal(name,"forum-media");
   return {
    async upload(key,data){objects.set(key,data);return {error:null}},
    async remove(keys){for(const k of keys)objects.delete(k)},
    async download(key){return {data:new Blob([objects.get(key)])}}
   };
  }},
  rpc:async()=>({}),
  from(name){
   const all=rows[name]??=[];
   let data=all;
   return {
    select(){return this},or(){return this},gte(){return this},
    eq(key,value){data=data.filter(r=>r[key]===value);return this},
    neq(key,value){data=data.filter(r=>r[key]!==value);return this},
    in(key,values){data=data.filter(r=>values.includes(r[key]));return this},
    insert(row){all.push(row);data=[row];return this},
    upsert(items){all.push(...items);return {}},
    update(){return this},
    single(){return {data:data[0]}},maybeSingle(){return this.single()},
    get data(){return data},get count(){return data.length}
   };
  }
 };
 const deps={
  zod:require("zod"),"./dm-file":require("../.test-build/src/lib/dm-file"),"./dm-upload":require("../.test-build/src/lib/dm-upload"),
  "./forum-text":require("../.test-build/src/lib/forum-text"),"./inbox-live":{signalInboxes:(_, ...ids)=>signals.push(...ids)},
  "@/lib/supabase/server":{getServiceSupabaseClient:()=>db},
  "@/lib/supabase/session":{requireIdentity:async()=>({user:{id:actor},client:db})},
  "@/lib/community-contract":require("../.test-build/src/lib/community-contract"),
  "@/lib/outreach":{validSource:()=>false},"next/cache":{revalidatePath(){}},
  "next/server":{after(){}}
 };
 deps["@/lib/dm-file"]=deps["./dm-file"];
 deps["@/lib/forum-media"]=load("lib/forum-media",deps);
 deps["@/lib/participation"]=load("lib/participation",deps);
 return {a,b,rows,db,objects,signals,login:id=>actor=id,
  ...load("app/community-actions",deps),...load("app/api/forum/[id]/route",deps),...deps["@/lib/forum-media"]};
}
test("publish with files, mention once, reply, download, revoke on moderation",async()=>{
 const h=setup(),form=new FormData();
 for(const [key,value] of Object.entries({title:"Hardware configuration",board:"hardware",kind:"discussion",body:"**Check** this sample @bravo, please. @bravo, see the attached setup.",desired_outcome:""}))form.set(key,value);
 const png=await sharp({create:{width:10,height:10,channels:3,background:"green"}}).png().toBuffer();
 form.append("media",new File([png],"sample.png"));
 form.append("media",new File(["robot: test"],"setup.yaml"));
 const root=await h.createDiscussion({},form);
 assert.equal(root.ok,true,root.message);
 const thread=h.rows.discussion_threads[0];
 assert.deepEqual(h.signals,[h.b]);
 assert.equal(h.rows.notifications[0].title.startsWith("Mention:"),true);
 const get=(id,params)=>h.GET(new Request("https://knownrobot.com/api/forum/"+id+"?"+params),{params:Promise.resolve({id})});
 assert.equal((await get(thread.id,"preview")).headers.get("content-type"),"image/png");
 assert.equal(await (await get(thread.id,"part=1")).text(),"robot: test");
 h.login(h.b);
 const reply=new FormData();
 reply.set("thread_id",thread.id);reply.set("parent_id","");reply.set("body","See the following sample log.");
 reply.append("media",new File(["step=1"],"qa.log"));
 const sent=await h.replyToDiscussion({},reply);
 assert.equal(sent.ok,true,sent.message);
 const post=h.rows.discussion_posts[0];
 assert.deepEqual(h.signals,[h.b,h.a]);
 const notice=h.rows.notifications[1];
 assert.equal(notice.href,root.href);
 const {noticeLink}=require("../.test-build/src/lib/forum-text");
 assert.equal(noticeLink(notice.href,notice.resource_key),root.href+"#post-"+post.id);
 assert.equal(noticeLink(root.href,"mention:"+thread.id),root.href);
 assert.equal(await (await get(post.id,"reply")).text(),"step=1");
 post.body="[Removed by moderation]";
 assert.equal((await get(post.id,"reply")).status,404);
 thread.title="Removed by moderation";
 assert.equal((await get(thread.id,"preview")).status,404);
});
test("invalid file blocks the whole batch and rejected posts can discard files",async()=>{
 const h=setup(),form=new FormData();
 form.append("media",new File(["ok"],"log.txt"));
 form.append("media",new File(["invalid"],"bad.png"));
 await assert.rejects(h.storeForumFiles(h.db,form));
 assert.equal(h.objects.size,0);
 form.set("media",new File(["valid"],"run.log"));
 const media=await h.storeForumFiles(h.db,form);
 assert.equal(h.objects.size,1);await media.discard();assert.equal(h.objects.size,0);
});

test("empty multipart file controls allow text-only publishing",async()=>{
 const h=setup(),form=new FormData();
 form.append("media",new File([],"blob"));
 assert.deepEqual((await h.storeForumFiles(h.db,form)).files,[]);
 assert.equal(h.objects.size,0);
});
