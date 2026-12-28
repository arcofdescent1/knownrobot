// Signed-out checks only. Run with Chrome and playwright-core in NODE_PATH.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const origin="https://knownrobot.com";
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  const go=async path=>{
    const r=await p.goto(origin+path);
    assert.equal(r.status(),200,path);
    await p.locator("h1").first().waitFor();
    const width=await p.evaluate(()=>document.documentElement.scrollWidth);
    console.log(path,width);
    assert.ok(width<=390,"Overflow "+path);
  };
  const text=()=>p.locator("body").innerText();
  const note="fetchreach-feedback-control";
  await go("/");
  await p.getByText("No thanks",{exact:true}).click();
  assert.match(await text(),/Recent activity/i);
  await go("/discussions");
  assert.equal(await p.locator("a[href^='/discussions/new']").count()>=2,true);
  const threads=await p.locator("h2 a[href*='/discussions/']").evaluateAll(xs=>xs.map(x=>x.getAttribute("href")));
  assert.equal(threads.filter(x=>x.includes("a1000000-")).length,3);
  const invitations=await p.locator("#open-checks article").evaluateAll(cards=>cards.map(card=>Array.from(card.querySelectorAll("a"),a=>a.getAttribute("href"))));
  assert.equal(invitations.length,3);
  for(const [target,guide] of invitations){
    assert.ok(threads.includes(target.split("#")[0]));
    await go(guide);
    assert.equal(await p.locator("#open-checks a").getAttribute("href"),target);
  }
  await go("/discussions?view=unanswered");
  assert.equal(await p.getByText("Unanswered",{exact:true}).count(),1);
  for(const path of threads.filter(x=>x.includes("a1000000-"))){
    await go(path);
    assert.match(await text(),/Known Robot Editorial/i);
    assert.equal(await p.locator("#reply-to-discussion textarea").count(),1);
    const link=await p.locator("#reply-to-discussion a[href^='/login']").getAttribute("href");
    assert.equal(new URL(link,origin).searchParams.get("next"),path+"#reply-to-discussion");
  }
  await go("/opportunities");
  assert.doesNotMatch(await text(),/5 of 5 remaining|Join a clinic/i);
  await go("/opportunities/clinics/so101-compatibility-clinic-01");
  assert.match(await text(),/Archived clinic/i);
  await go("/sprints");
  assert.doesNotMatch(await text(),/Apply to join the sprint/i);
  assert.equal((await (await ctx.request.get(origin+"/sprints/status.json")).json()).applicationsOpen,false);
  await go("/discussions/new?kind=reproduction_request");
  assert.equal(await p.locator("[name=kind]").inputValue(),"reproduction_request");
  await go("/discussions/new?artifact=huggingface-lerobot-pusht-image");
  assert.match(await p.locator("[name=artifact_id] option:checked").innerText(),/PushT image/i);
  await go("/field-notes/"+note);
  await p.getByRole("link",{name:/Ask about this Field Note/i}).click();
  await p.waitForURL("**/discussions/new?note="+note);
  assert.equal(await p.locator("[name=artifact_id]").inputValue(),"");
  const title="QA draft only — how do I compare two simulation seeds?";
  const body="A private draft for verifying restoration across signup and sign-in.";
  await p.locator("[name=title]").fill(title);
  await p.locator("[name=body]").fill(body);
  await p.getByRole("button",{name:"Preview discussion"}).click();
  await p.getByText("Public preview",{exact:true}).waitFor();
  await p.getByRole("link",{name:"Create an account to publish"}).click();
  await p.waitForURL("**/signup?**");
  const next=new URL(p.url()).searchParams.get("next");
  assert.equal(next,"/discussions/new?kind=compatibility_question&note="+note);
  assert.equal(await p.locator("input[name=next]").first().inputValue(),next);
  await p.locator("a[href^='/login?next=']").first().click();
  await p.waitForURL("**/login?**");
  assert.equal(new URL(p.url()).searchParams.get("next"),next);
  await go(next);
  await p.getByText(/Draft restored/).waitFor();
  assert.equal(await p.locator("[name=title]").inputValue(),title);
  assert.equal(await p.locator("[name=body]").inputValue(),body);
  await p.getByRole("button",{name:"Discard draft"}).click();
  assert.equal(await p.locator("[name=title]").inputValue(),"");
  await go("/discussions?note="+note);
  assert.doesNotMatch(await text(),/Something went wrong|Application error/);
  const record=await (await ctx.request.get(origin+"/simulations/fetchreach/record.json")).json();
  assert.equal(record.hardware_trial,false);
  assert.deepEqual(record.results.map(x=>x.successes),[0,20]);
  console.log("PASS signed-out journey, drafts, events, editorial updates and simulation");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
