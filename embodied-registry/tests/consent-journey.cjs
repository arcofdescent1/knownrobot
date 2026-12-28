/* Opt-in production QA. Run with playwright-core and installed Chrome. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const accept of [false, true]) {
      const page = await browser.newPage();
      const hits = [], analytics = [], responses = [];
      page.on("response", res => {
        if (new URL(res.url()).pathname.endsWith("/collect")) responses.push(res.status());
      });
      page.on("request", req => {
        const u = new URL(req.url());
        if (/\.(google-analytics|googletagmanager)\.com$/.test(u.hostname) || u.pathname === "/api/traffic") analytics.push(u.pathname);
        if (!u.pathname.endsWith("/collect")) return;
        for (const line of (req.postData() || "").split("\n")) {
          const q = new URLSearchParams(u.search + "&" + line);
          hits.push(Object.fromEntries(["tid","en","dl","sid","ep.entry_path","ep.traffic_type"].map(k=>[k,q.get(k)])));
        }
      });
      const path = "/lerobot-dataset-version-compatibility";
      await page.goto("https://knownrobot.com"+path+"?utm_source=knownrobot_qa&utm_medium=referral&utm_campaign=phase5_check");
      await page.getByRole("button",{name:accept?"Allow analytics":"No thanks",exact:true}).click();
      await page.waitForTimeout(3200);
      await page.getByRole("link",{name:/Inspect the pinned PushT dataset version/}).click();
      await page.getByRole("button",{name:"Inspect dataset",exact:true}).click();
      await page.getByText("next.success",{exact:true}).first().waitFor({timeout:15000});
      await page.waitForTimeout(5500);
      console.log({accept,analytics,responses,hits});
      if (!accept) assert.equal(analytics.length,0);
      else {
        const views = hits.filter(h=>h.en==="page_view");
        assert.ok(responses.length && responses.every(status=>status>=200 && status<300));
        assert.equal(new URL(views[0].dl).searchParams.get("utm_source"),"knownrobot_qa");
        assert.equal(hits.filter(h=>h.en==="web_validator_success").length,1);
        assert.deepEqual(views.map(h=>new URL(h.dl).pathname),[path,"/validator"]);
        const starts = hits.filter(h=>h.en==="web_validator_start");
        assert.equal(starts.length,1);
        assert.equal(starts[0]["ep.entry_path"],path);
        assert.ok(views[0].sid && hits.every(h=>h.sid===views[0].sid && h.tid==="G-VX8E3S5LCB"));
      }
      await page.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
