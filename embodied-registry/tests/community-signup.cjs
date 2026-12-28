// Run in embodied-registry with playwright-core and Chrome. Only the local app
// is exercised. Supabase auth and storage are replaced by in-memory fixtures.
const http=require("node:http");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const listen=server=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port)));
const user={id:crypto.randomUUID(),email:"test@example.invalid",aud:"authenticated",identities:[{}]};
let profile,thread;
const api=http.createServer(async(req,res)=>{
 const path=new URL(req.url,"http://localhost").pathname;
 let body="";
 for await(const chunk of req)body+=chunk;
 let value=[];
 if(path==="/auth/v1/signup")value=user;
 if(path==="/auth/v1/verify"){
   user.email_confirmed_at=new Date().toISOString();
   value={access_token:"fixture",token_type:"bearer",expires_in:3600,refresh_token:"fixture",user};
 }
 if(path==="/auth/v1/user")value=user;
 if(path==="/rest/v1/profiles"){
   if(req.method==="POST")profile=JSON.parse(body);
   value=profile?[profile]:[];
 }
 if(path==="/rest/v1/discussion_threads"){
   if(req.method==="POST"){
     thread={...JSON.parse(body),id:crypto.randomUUID(),profiles:profile,artifacts:null,status:"open",created_at:new Date().toISOString()};
     value=thread;
   }else value=thread?[thread]:[];
 }
 res.setHeader("Content-Type","application/json");
 res.end(JSON.stringify(value));
});
(async()=>{
 const url=await listen(api);
 Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:"local",SUPABASE_SERVICE_ROLE_KEY:"local",KNOWNROBOT_EMAIL_AUTH_READY:"true",NEXT_TELEMETRY_DISABLED:"1",NODE_ENV:"development"});
 const server=http.createServer();
 const host=await listen(server);
 const app=require("next")({dev:true,webpack:true,hostname:"127.0.0.1",port:server.address().port});
 await app.prepare();
 server.on("request",app.getRequestHandler());
 const browser=await chromium.launch({channel:"chrome"});
 const p=await browser.newPage();
 p.setDefaultTimeout(20000);
 const fill=(name,v)=>p.locator("[name="+name+"]").first().fill(v);
 const submit=async()=>{await p.locator('form button[type=submit]:visible').first().click()};
 const note="fetchreach-feedback-control";
 try{
  await p.goto(host+"/discussions/new?note="+note,{timeout:90000});
  await p.getByText("No thanks",{exact:true}).click();
  const title="Can two controllers share the same seeds?";
  await fill("title",title);
  await fill("body","How can I verify reset positions with different control strategies?");
  await p.getByText("Create an account to publish").click();
  await fill("email",user.email);
  await fill("password","LocalFixture070");
  await fill("confirm_password","LocalFixture070");
  await p.locator("[name=terms]").check();
  await submit();
  await fill("token","123456");
  await submit();
  await p.getByText(/Draft restored/).waitFor();
  assert.equal(await p.locator("[name=title]").inputValue(),title);
  console.log("PASS registration and verification return");
  await p.getByText("Choose a public handle to continue").click();
  await fill("handle","local-qa");
  await fill("display_name","Local QA");
  await p.locator("[name=public_consent]").check();
  await p.getByRole("button",{name:"Save profile"}).click();
  await p.getByText(/Draft restored/).waitFor();
  await p.getByText("Preview discussion").click();
  assert.equal(thread,undefined);
  await p.getByText("Publish discussion",{exact:true}).click();
  await p.waitForURL(u=>!!thread && u.pathname==="/discussions/"+thread.id);
  await p.getByRole("heading",{name:title,level:1,exact:true}).waitFor();
  assert.equal(thread.artifact_id,null);
  assert.equal(thread.field_note_slug,note);
  assert.equal(thread.author_id,user.id);
  assert.equal(new URL(p.url()).pathname,"/discussions/"+thread.id);
  console.log("PASS profile, restored draft, explicit preview, publication and public detail");
 }catch(e){console.log(p.url(),(await p.locator("body").innerText().catch(()=>"")).slice(-380));throw e}
 finally{await browser.close();server.close();api.close();await app.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
