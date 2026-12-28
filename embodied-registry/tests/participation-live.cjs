const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const origin="https://knownrobot.com";
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
 const ctx=await b.newContext({viewport:{width:360,height:844},permissions:["clipboard-read","clipboard-write"]});
 const p=await ctx.newPage();
 p.setDefaultTimeout(15000);
 const go=async path=>{
   await p.goto(origin+path);
   await p.locator("h1").first().waitFor();
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360,path);
 };
 const button=(name)=>p.getByRole("button",{name,exact:true}).first();
 await go("/discussions?q=SmolVLA");
 await button("No thanks").click();

 assert.equal(await p.locator("h2 a[href*='/discussions/']").count(),1);
 await p.locator("h2 a[href*='/discussions/']").first().click();
 await p.getByText("Sign in to follow or report").waitFor();
 await go("/people");
 await button("Search contributors").waitFor();
 console.log("PASS live search, follow/report entry, contributor directory");
 await go("/validator?mode=compare&example=act-pusht");
 await button("Use pinned ACT + PushT pair").click(); const action=button("Compare policy and dataset");
 await action.click();
 await button("Copy diagnostic report").click();
 const summary=(await p.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,"\n");
 assert.match(summary,/metadata only/);
 const link=new URL(summary.split("\n").pop());
 assert.equal(link.origin,origin);
 assert.equal(link.searchParams.get("mode"),"compare");
 for(const key of ["sourcePin","pairedPin"])assert.match(link.searchParams.get(key),/^[0-9a-f]{40}$/);
 assert.ok(!summary.includes("snapshot"));
 await button("Ask about this result").click();
 await p.getByText(/Draft restored/).waitFor();
 assert.ok((await p.locator("[name=body]").inputValue()).includes(summary));
 await p.locator("[name=tags]").fill("pusht, lerobot");
 await button("Preview discussion").click();
 await p.getByText("Public preview").waitFor();
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
 await button("Discard draft").click();
 await go(link.pathname+link.search);
 const inputs=await p.locator(".web-validator input").evaluateAll(xs=>xs.map(el=>el.value));
 for(const key of ["sourcePin","pairedPin","source","paired"])assert.ok(inputs.includes(link.searchParams.get(key)),key);
 console.log("PASS public pinned comparison → clipboard → draft → preview → pinned inputs");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
