export const events = ["port_checked","port_question","thread_published","doctor_matched","doctor_unmatched","diagnostic_guide","diagnostic_compare","diagnostic_resolved","diagnostic_blocked","diagnostic_copy","diagnostic_question_start","visit","page_view","web_validator_start","web_validator_success","web_validator_failure","signup_start","signup_verified","validator_first_saved","open_checks_view","finding_invitation_open","finding_draft_saved","discussion_reply","reply_published","mcp_contribute","mcp_setup"] as const;
export const channels = ["direct","google","bing","duckduckgo","github","huggingface","reddit","instagram","facebook","tiktok","referral","campaign","qa","hf_forum","github_5939","pusht_audit_9"] as const;
export const pages = ["/","/help","/reports","/dashboard","/developers/maintainers","/robot-doctor","/developers/mcp","/validator","/discover","/discussions","/lerobot-dataset-version-compatibility","/robot-policy-compatibility","/signup","/field-notes","/collections","/assessments","/artifacts","other"] as const;

export function channelFor(url: URL, referrer: string) {
  const tag = url.searchParams.get("utm_source")?.toLowerCase();
  if (tag==="huggingface" && url.searchParams.get("utm_campaign")==="pusht_audit_28" && url.searchParams.get("utm_content")==="dataset_9") return "pusht_audit_9";
  if (tag==="github" && url.searchParams.get("utm_campaign")==="so101_port_28" && url.searchParams.get("utm_content")==="5939") return "github_5939";
  if (tag === "huggingface" && url.searchParams.get("utm_medium")==="forum") return "hf_forum";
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
    // Confirmation links usually open a second tab in the same browser.
    const pending = "knownrobot.signup-visit.v1";
    const verifying = url.searchParams.get("verified_signup") === "1";
    const carry = verifying ? localStorage.getItem(pending) : null;
    if (verifying) localStorage.removeItem(pending);
    const prior = JSON.parse(carry || sessionStorage.getItem(key) || "null");
    const now = Date.now();
    const fresh = (["independent_checks_9","so101_port_28","pusht_audit_28"].includes(url.searchParams.get("utm_campaign") || "") && prior?.channel!==channelFor(url,document.referrer)) || !prior || now - prior.time >= 1800000 || (url.searchParams.get("utm_source") === "knownrobot_qa" && prior.channel !== "qa");
    const landing = fresh ? pages.find(p => p === url.pathname) ??
      (/^\/field-notes\/[a-z0-9-]+$/.test(url.pathname) ? url.pathname : pages.find(p => url.pathname.startsWith(p + "/")) ?? "other") : prior.landing;
    const channel = fresh ? channelFor(url, document.referrer) : prior.channel;
    const context = JSON.stringify({ time:now, landing, channel });
    sessionStorage.setItem(key, context);
    if (event === "signup_start") localStorage.setItem(pending, context);
    const count = (name:string) => void fetch("/api/traffic", {
      method:"POST", headers:{"Content-Type":"application/json"}, keepalive:true,
      credentials:"omit", referrerPolicy:"origin",
      body:JSON.stringify({event:name,landing,channel})
    }).catch(() => {});
    if (fresh) count("visit");
    count(event);
    return { landing, channel };
  } catch { /* Restricted storage must never interrupt the workflow. */ }
}
