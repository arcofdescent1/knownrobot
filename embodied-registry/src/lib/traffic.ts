export const events = ["visit","page_view","web_validator_start","web_validator_success","web_validator_failure","signup_start","signup_verified","validator_first_saved"] as const;
export const channels = ["direct","google","bing","duckduckgo","github","huggingface","reddit","instagram","facebook","tiktok","referral","campaign","qa"] as const;
export const pages = ["/","/validator","/discover","/lerobot-dataset-version-compatibility","/robot-policy-compatibility","/signup","/field-notes","/collections","/assessments","/artifacts","other"] as const;

export function channelFor(url: URL, referrer: string) {
  const tag = url.searchParams.get("utm_source")?.toLowerCase();
  if (tag === "knownrobot_qa") return "qa";
  const ref = referrer ? new URL(referrer) : null;
  if (!tag && (!ref || ref.origin === url.origin)) return "direct";
  const host = tag || ref?.hostname || "";
  for (const site of channels.slice(1,10)) {
    const domain = site + (site === "huggingface" ? ".co" : ".com");
    if (tag === site || host === domain || host.endsWith("." + domain)) return site;
  }
  return tag ? "campaign" : "referral";
}

export function recordTraffic(event: string) {
  if (!events.some(name => event === name)) return;
  try {
    const url = new URL(location.href);
    const key = "knownrobot.visit.v1";
    const prior = JSON.parse(sessionStorage.getItem(key) || "null");
    const now = Date.now();
    const fresh = !prior || now - prior.time >= 1800000 || (url.searchParams.get("utm_source") === "knownrobot_qa" && prior.channel !== "qa");
    const landing = fresh ? pages.find(p => p === url.pathname) ??
      (/^\/field-notes\/[a-z0-9-]+$/.test(url.pathname) ? url.pathname : pages.find(p => url.pathname.startsWith(p + "/")) ?? "other") : prior.landing;
    const channel = fresh ? channelFor(url, document.referrer) : prior.channel;
    sessionStorage.setItem(key, JSON.stringify({ time:now, landing, channel }));
    const count = (name:string) => void fetch("/api/traffic", {
      method:"POST", headers:{"Content-Type":"application/json"}, keepalive:true,
      credentials:"omit", referrerPolicy:"origin",
      body:JSON.stringify({event:name,landing,channel})
    }).catch(() => {});
    if (fresh) count("visit");
    count(event);
  } catch { /* Restricted storage must never interrupt the workflow. */ }
}
