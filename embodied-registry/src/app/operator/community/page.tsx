import {HelpReview} from "./help";
import {NetworkAdmin} from "./network";
import {sources as invitations} from "@/lib/outreach";
import Link from "next/link";
import {requireOperator} from "@/lib/operator-session";
import {moderate} from "@/app/participation-actions";
import {SiteHeader} from "@/components/site-header";
export const metadata={robots:{index:false}};
export default async function Community(){
 const {service,reportStart}=await requireOperator();
 const [outreach,metrics,reports,messages,returns,traffic,diagnostics,decisions]=await Promise.all([
 service.rpc("outreach_results"),service.rpc("community_metrics"),
 service.from("community_reports").select("id,reason,details,created_at,thread_id,target_id,discussion_threads(title,artifacts(slug))").is("decision",null).order("created_at").limit(100),
 service.from("message_reports").select("id,reason,status").eq("status","open").limit(100), service.rpc("contributor_returns"),
 service.from("traffic_counts").select("landing,channel,event,hits").gte("day",reportStart).neq("channel","qa").in("event",["visit","page_view","port_checked","port_question","signup_start","signup_verified","thread_published","web_validator_start","open_checks_view","finding_invitation_open","finding_draft_saved","discussion_reply","reply_published"]).limit(1000),
 service.from("traffic_counts").select("event,hits").gte("day",reportStart).neq("channel","qa").in("event",["doctor_matched","doctor_unmatched","diagnostic_copy","diagnostic_guide","diagnostic_compare","diagnostic_question_start","diagnostic_resolved","diagnostic_blocked"]).limit(1000),
 service.from("community_reports").select("id,thread_id,target_id,reason,reviewed_at,decision,review_note").not("decision","is",null).order("reviewed_at",{ascending:false}).limit(25),
 ]);
 if(metrics.error||reports.error||messages.error)throw Error("Community data unavailable");
 const sources=new Map<string,Record<string,number>>();
 for(const row of traffic.data||[]){
  const label=row.channel+" · "+row.landing;
  const counts=sources.get(label)||{};
  counts[row.event]=(counts[row.event]||0)+Number(row.hits);
  sources.set(label,counts);
 }
 return <><SiteHeader/><main className="app-page"><h1>Community health</h1><HelpReview/><NetworkAdmin/><Link href="/operator/mcp">MCP adoption →</Link>
 <p>Last 28 days. Questions, replies, votes and subscriptions exclude accounts on the measurement exclusion list. Active subscriptions and open reports are current totals. Response counts include recent questions still inside their first 48 hours.</p>
 <div className="kpi-grid">{Object.entries(metrics.data||{}).map(([name,n])=><article className="kpi-card" key={name}><strong>{String(n)}</strong><h3>{name}</h3></article>)}</div>
 <h2>Diagnostic outcomes · 28 days</h2>
 <p>Consenting visits only. Counts are actions, not unique visitors. Resolution is self-reported. QA traffic excluded.</p>
 {diagnostics.error?<p>Diagnostic counts unavailable.</p>:<>{diagnostics.data.length>=1000&&<p>Partial counts. Reporting row limit reached.</p>}<div className="kpi-grid">
 {Object.entries({doctor_matched:"Suggested checks",doctor_unmatched:"No specific match",diagnostic_copy:"Reports copied",diagnostic_guide:"Guides opened",diagnostic_compare:"Compare selected",diagnostic_question_start:"Questions started",diagnostic_resolved:"Reported resolved",diagnostic_blocked:"Still blocked"}).map(([event,label])=><article className="kpi-card" key={event}><strong>{diagnostics.data.filter(r=>r.event===event).reduce((n,r)=>n+Number(r.hits),0)}</strong><h3>{label}</h3></article>)}
 </div></>}
 <h2>Which invitations brought contributors back?</h2>
 <p>Since launch, by first voluntary answer on a published reply. Excludes listed internal accounts and removed replies. New means this was their first recorded public contribution. Returns count later UTC dates across contribution types. Fractions include only complete windows since that reply. A dash means nobody is eligible yet.</p>
 {outreach.error?<p>Outreach data unavailable</p>:!outreach.data?.length?<p>No attributed contributors yet.</p>:outreach.data.map((row:Record<string,string|number>)=><article className="compact-card" key={row.channel}>
 <h3>{invitations[row.channel as keyof typeof invitations]}</h3>
 <p>Contributors {row.contributors} · New {row.newcomers} · Returned {row.returned}</p>
 <p>7 days {Number(row.eligible7)?row.returned7+"/"+row.eligible7:"—"} · 28 days {Number(row.eligible28)?row.returned28+"/"+row.eligible28:"—"}</p></article>)}
 <h2>Where participants started · distribution and signups</h2>
 <p>28 days of consented event counts by channel and landing page. Excludes tagged QA. Repeat actions and untagged internal activity may appear here. These are separate from account retention. Counts are independent events, not unique people. Confirm signups in Supabase and genuine activity above. github_5939 identifies the tagged SO-101 issue link. pusht_audit_9 identifies the Hugging Face dataset audit link.</p>
 {traffic.error?"Traffic unavailable":!sources.size?"No measured visits or actions yet.":Array.from(sources,([source,c])=><article className="compact-card" key={source}><h3>{source}</h3><p>Visits {c.visit||0} · Views {c.page_view||0} · Validator starts {c.web_validator_start||0}</p>
 {(c.port_checked||c.port_question||source.includes("so101-lerobot-serial-port"))?<p>Port checks {c.port_checked||0} · Ask clicks {c.port_question||0}</p>:null}
 <p>Signup starts {c.signup_start||0} · Verified signups {c.signup_verified||0} · Threads published {c.thread_published||0}</p><p>Call opened {c.open_checks_view||0} · Invitations followed {c.finding_invitation_open||0} · Draft saves {c.finding_draft_saved||0} · Reply attempts {c.discussion_reply||0} · Published {c.reply_published||0}</p></article>)}
 {traffic.data?.length===1000&&<p>Partial report. The query reached its row limit.</p>}
 <h2>Do contributors come back?</h2>
 <p>Counts questions, replies, artifact contributions and published evaluations by account and UTC date. Excludes accounts on the measurement exclusion list and moderated removals. The rolling 28 days include today. Separate dates do not prove separate visits.</p>
 <p>Each cohort covers 28 first-contribution dates with a complete follow-up window. Day 1 starts the next UTC date. No eligible accounts means the rate is unknown.</p>
 {returns.error||!returns.data?<p>Retention report unavailable</p>:<>
 <div className="kpi-grid">{Object.entries(returns.data).map(([label,value])=><article key={label} className="kpi-card"><strong>{String(value)}</strong><h3>{label}</h3></article>)}</div>
 {[7,28].map(d=>{const n=Number(returns.data[d+"-day cohort"]);const r=Number(returns.data["Returned within "+d+" days"]);return <p key={d}>{d}-day return · {n?r+" of "+n+" ("+(100*r/n).toFixed(1)+"%)":"Awaiting eligible contributors"}</p>})}
 </>}
 <h2>Public content reports</h2>
 {reports.data.map(r=>{
 const thread=Array.isArray(r.discussion_threads)?r.discussion_threads[0]:r.discussion_threads;
 const a=Array.isArray(thread?.artifacts)?thread.artifacts[0]:thread?.artifacts;
 const reply=r.thread_id!==r.target_id;
 const path=(a?"/artifacts/"+a.slug:"")+"/discussions/"+r.thread_id+(reply?"#post-"+r.target_id:"");
 return <article key={r.id}><Link href={path}>{r.reason} · {thread?.title} · {reply?"reply":"question"}</Link>
 <p>{new Date(r.created_at).toLocaleString("en-US")} · {r.details||"No additional context"}</p>
 <form className="identity-form" action={moderate}><label>Private review note<textarea name="note" maxLength={500}/></label><input type="hidden" name="report" value={r.id}/>
 <button name="decision" value="dismiss">Dismiss report</button><details><summary>Moderate</summary><button name="decision" value="remove">Replace reported content with a removal notice</button></details></form></article>
 })}
 {!reports.data.length&&<p>No public reports awaiting review.</p>}
 <details><summary>Recent forum decisions</summary>
 {decisions.error?<p>Review history is unavailable.</p>:decisions.data.map(r=><article key={r.id}>
 <strong>{r.thread_id===r.target_id?"Discussion":"Reply"} · {r.reason} · {r.decision==="remove"?"Removed":"Dismissed"}</strong>
 <p>{new Date(r.reviewed_at).toLocaleString("en-US")} · {r.review_note||"No review note"}</p>
 </article>)}</details>
 <h2>Private message reports</h2><p>{messages.data.length} open. Private text is excluded.</p>
 {messages.data.map(r=><p key={r.id}>{r.reason} · {r.id}</p>)}</main></>
}
