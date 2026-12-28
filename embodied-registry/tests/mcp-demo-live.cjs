const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({channel:"chrome"});try{
const p=await b.newPage({viewport:{width:360,height:800}});p.setDefaultTimeout(22000);
const host='https://knownrobot.com';
for(const path of ['/.well-known/ai-catalog.json','/mcp/server-card','/operator/mcp']){
 const r=await p.request.get(host+path);console.log(r.url(),r.status(),r.headers()['content-type']);assert.ok(r.ok());if(path==='/operator/mcp'){assert.ok(!(await r.text()).includes('Returning installations'));await p.goto(host+path);await p.waitForURL(/login/);console.log("PASS private dashboard gated")}else await r.json();
}
await p.goto(host+"/developers/mcp?utm_source=knownrobot_qa#demo");
await p.getByText('No thanks',{exact:true}).click();
for(const i of [4,0,1,2,3,5]){
 await p.locator('#demo select').selectOption(String(i));
 await p.getByRole('button',{name:'Run tool'}).click();
 await p.locator('#demo h3, #demo [role=alert]').first().waitFor();
 const msg=await p.locator('#demo').innerText();console.log(i,msg.split('Restore example').pop().slice(0,90),await p.evaluate(()=>document.documentElement.scrollWidth));assert.match(msg,/Live result/);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
}
await p.locator('#demo textarea').fill('{');await p.getByRole('button',{name:'Run tool'}).click();await p.getByText(/Use valid JSON/).waitFor();console.log("PASS validation");
}finally{await b.close()}})()
