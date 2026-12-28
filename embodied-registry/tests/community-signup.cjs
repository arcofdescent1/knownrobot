// Run in embodied-registry with playwright-core and Chrome. Only the local app
// is exercised. Supabase auth and storage are replaced by in-memory fixtures.
const http=require("node:http");
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const listen=server=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port)));
const user={id:crypto.randomUUID(),email:"test@example.invalid",aud:"authenticated",identities:[{}]};
let profile,thread,conversation;
const artifact={id:crypto.randomUUID(),slug:"test",title:"Fixture arm"},messages=[];
const helper={id:crypto.randomUUID(),email:"helper@example.invalid",handle:"robot-helper",display_name:"Helper",email_confirmed_at:new Date().toISOString(),aud:"authenticated"};
const attribution=[];
const grants=[],draftId=crypto.randomUUID(),published=[];
const posts=[],votes=[],prefs=[],notices=[];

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
 if(path==="/auth/v1/token")value={access_token:"second",token_type:"bearer",expires_in:3600,refresh_token:"secondary",user:helper};
 if(path==="/auth/v1/user")value=req.headers.authorization==="Bearer second"?helper:user;
 const payload=body?JSON.parse(body):{};
 const args=new URL(req.url,"http://localhost").searchParams;
 const single=req.headers.accept?.includes("object+json");
 if(path==="/rest/v1/mcp_grants"){
  if(req.method==="POST")grants.push({...payload,id:crypto.randomUUID()});
  value=req.method==="DELETE"?grants.splice(0,1):grants;
 }
 if(path==="/rest/v1/mcp_drafts")value=[{id:draftId,title:"Test private draft",body:"Metadata only"}];
 if(path==="/rest/v1/rpc/publish_mcp_draft"){published.push(payload);value=thread.id;}
 if(path==="/rest/v1/rpc/mcp_adoption")value={observed:4,repeat:2,tools:[
   {segment:"client",tool:"search_evidence",calls:10,errors:1,days:3,avg_ms:150},
   {segment:"qa",tool:"inspect_policy",calls:2,errors:2,days:1,avg_ms:10}
 ]};
 if(path==="/rest/v1/traffic_counts")value=[{channel:"github",event:"mcp_contribute",hits:3}];
 if(path==="/rest/v1/contributor_sources")attribution.push(payload);
 if(path==="/rest/v1/discussion_posts"){
   if(req.method==="POST"){
    value={...payload,id:crypto.randomUUID(),profiles:helper,created_at:new Date().toISOString()};
    posts.push(value);
   }else value=posts;
 }
 if(path==="/rest/v1/helpful_votes"){
   if(req.method==="POST")votes.push(payload);
   value=votes;
 }
 if(path==="/rest/v1/notifications"&&req.method==="POST")notices.push(...payload);
 if(path==="/rest/v1/thread_preferences"){
   if(req.method==="POST"){
    const old=prefs.find(r=>r.account_id===payload.account_id);
    if(old)Object.assign(old,payload);else prefs.push(payload);
   }
   value=prefs.filter(r=>!args.has("account_id")||"eq."+r.account_id===args.get("account_id"));
 }
 if(path==="/rest/v1/rpc/accept_community_answer"){
   assert.equal(payload.actor,user.id);
   thread.accepted_post_id=payload.pid;
   thread.status="resolved";
   value=true;
 }
 if(path==="/rest/v1/profiles"){
   if(req.method==="POST")profile=JSON.parse(body);
   value=args.get("handle")==="eq."+helper.handle||args.get("id")==="eq."+helper.id?[helper]:profile?[profile]:[];
 }
 if(path==="/rest/v1/discussion_threads"){
   if(req.method==="POST"){
     thread={...JSON.parse(body),id:crypto.randomUUID(),profiles:profile,artifacts:null,status:"open",created_at:new Date().toISOString()};
     value=thread;
   }else value=thread?(single?thread:[thread]):[];
 }
 if(path==="/rest/v1/artifacts")value=[artifact];
 if(path==="/rest/v1/rpc/shared_contributors")value=payload.viewer===user.id?[{handle:helper.handle,title:artifact.title,artifact_id:artifact.id}]:[];
 if(path==="/rest/v1/message_conversations"){
   if(req.method==="POST")conversation={...payload,id:crypto.randomUUID(),status:"pending",requester:profile,recipient:helper,artifacts:artifact,updated_at:new Date().toISOString()};
   if(req.method==="PATCH")Object.assign(conversation,payload);
   value=single?conversation:conversation?[conversation]:[];
 }
 if(path==="/rest/v1/direct_messages"){
   if(req.method==="POST")messages.push({...payload,id:crypto.randomUUID(),created_at:new Date().toISOString()});
   value=single?messages.at(-1):messages;
 }
 res.setHeader("Content-Type","application/json");
 res.end(JSON.stringify(value));
});
(async()=>{
 const url=await listen(api);
 Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:"local",SUPABASE_SERVICE_ROLE_KEY:"local",KNOWNROBOT_EMAIL_AUTH_READY:"true",NEXT_TELEMETRY_DISABLED:"1",NODE_ENV:"development",RESEND_API_KEY:"",KNOWNROBOT_OPERATOR_EMAILS:helper.email});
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
  const second=await browser.newPage();
  second.setDefaultTimeout(30000);
  await second.goto(host+"/discussions/"+thread.id);
  const finding="Compare each reset observation before taking any action.";
  await second.getByText("No thanks",{exact:true}).click();
  await second.locator("#reply-to-discussion textarea").fill(finding);
  await second.getByRole("button",{name:"Save draft on this device"}).click();
  await second.getByText(/Draft saved on this browser/).waitFor();
  await second.locator("#reply-to-discussion a[href^='/login']").click();
  await second.locator("input[name=email]").fill(helper.email);
  await second.locator("input[name=password]").fill("LocalFixture070");
  await second.getByRole("button",{name:"Log in",exact:true}).click();
  const click=(page,name)=>page.getByRole("button",{name,exact:true}).first().click();
  await click(second,"Follow discussion");
  await second.getByText("Following this discussion.").waitFor();
  await second.getByText(/Draft restored. Review/).waitFor();
  assert.equal(await second.locator("#reply-to-discussion textarea").inputValue(),finding);
  await second.locator("#reply-to-discussion select[name=invitation]").selectOption("space");
  await click(second,"Publish reply");
  await second.getByText("Reply published.").waitFor();
  assert.equal(await second.evaluate(id=>localStorage.getItem("kr.reply.v1:"+id),thread.id),null);
  console.log("PASS signed-out reply draft through login and cleanup");
  assert.equal(notices[0].recipient_id,user.id);
  assert.equal(await second.getByText("Accept answer",{exact:true}).count(),0);
  assert.equal(await second.getByRole("button",{name:/^Helpful/}).count(),0);
  await p.reload();
  await click(p,"Helpful · 0");
  await p.getByText("Marked helpful.").waitFor();
  assert.equal(votes[0].account_id,user.id);
  await click(p,"Accept answer");
  await p.getByText("Accepted by the question author").waitFor();
  assert.equal(notices.at(-1).recipient_id,helper.id);
  await click(second,"Following · mute thread");
  await second.getByText("This discussion is muted.").waitFor();
  const before=notices.length;
  await p.locator("#reply-to-discussion textarea").fill("These match now. Thank you for checking.");
  await click(p,"Publish reply");
  await p.getByText("Reply published.").waitFor();
  assert.equal(notices.length,before);
  assert.deepEqual(attribution,[{account_id:helper.id,post_id:posts[0].id,source:"space"}]);
  console.log("PASS two-account follow, reply, author-only acceptance, helpful vote and mute");
  await p.goto(host+"/messages?person=robot-helper");
  await p.getByText("@robot-helper · Fixture arm").click();
  await p.locator("textarea[name=note]").fill("Can we compare the reset observations for this arm together?");
  await click(p,"Request private conversation");
  await p.getByText("Waiting for recipient approval.").waitFor();
  assert.equal(await p.locator("textarea[name=body]").count(),0);
  await second.goto(host+"/messages");
  await click(second,"Accept");
  await second.locator("textarea[name=body]").fill("Yes, compare the reset frames first.");
  await click(second,"Send message");
  await second.getByText("Yes, compare the reset frames first.").waitFor();
  await p.reload();
  await p.getByText("Yes, compare the reset frames first.").waitFor();
  assert.equal(messages.length,2);
  console.log("PASS shared work, private request, recipient approval and private reply");
  await p.goto(host+"/operator/mcp");
  await p.waitForURL(host+"/dashboard");
  await second.goto(host+"/operator/mcp");
  await second.getByRole("heading",{name:"MCP adoption"}).waitFor();
  const report=await second.locator("main").innerText();
  assert.match(report,/2 of 4 opt-in installations/);
  assert.match(report,/10 calls · 1 failures · 90.0% success/);
  assert.match(report,/2 calls · 2 failures · 0.0% success/);
  assert.match(report,/github · 0 setup · 3 discussion/);
  console.log("PASS operator MCP adoption, referral totals, QA isolation and non-operator redirect");
  await p.goto(host+"/settings/mcp?draft="+draftId);
  await p.locator("input[name=label]").fill("Test connection");
  await p.locator("input[value='checks:read']").check();
  await click(p,"Create 30-day token");
  const token=await p.getByLabel("New MCP token").inputValue();
  assert.match(token,/^kr_.{43}$/);
  assert.equal(grants[0].digest,require("crypto").createHash("sha256").update(token).digest("hex"));
  await click(p,"Hide token");
  await click(p,"Revoke access");
  await p.getByText("Access revoked.").waitFor();
  assert.equal(grants.length,0);
  await p.goto(host+"/settings/mcp?draft="+draftId);
  await click(p,"Approve and publish discussion");
  assert.equal(published.length,0);
  await p.locator("input[name=reviewed]").check();
  await click(p,"Approve and publish discussion");
  await p.waitForURL(host+"/discussions/"+thread.id);
  assert.deepEqual(published,[{owner_id:user.id,draft_id:draftId}]);
  console.log("PASS token creation, revocation and explicit draft review");
  const params=new URLSearchParams({client_id:"kr_local_"+require("crypto").createHash("sha256").update("127.0.0.1/callback").digest("hex"),redirect_uri:"http://127.0.0.1:49178/callback",state:"qa",code_challenge_method:"S256",code_challenge:"x".repeat(43),response_type:"code",resource:"https://knownrobot.com/mcp/account"});
  await p.route("http://127.0.0.1:49178/**",r=>r.fulfill({body:"Done"}));
  await p.goto(host+"/oauth/authorize?"+params);
  await p.locator("input[value='checks:read']").check();
  await click(p,"Allow selected access");
  await p.waitForURL(u=>u.pathname==="/callback"&&u.searchParams.has("code"));
  assert.deepEqual(grants[0].scopes,["checks:read"]);
  console.log("PASS OAuth consent and callback");
 }catch(e){console.log(p.url(),(await p.locator("body").innerText().catch(()=>"")).slice(-380));throw e}
 finally{await browser.close();server.close();api.close();await app.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
