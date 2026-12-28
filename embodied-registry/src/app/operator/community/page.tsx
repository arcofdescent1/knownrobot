import Link from "next/link";
import {requireOperator} from "@/lib/operator-session";
import {moderate} from "@/app/participation-actions";
import {SiteHeader} from "@/components/site-header";
export const metadata={robots:{index:false}};
export default async function Community(){
 const {service}=await requireOperator();
 const [metrics,reports,messages]=await Promise.all([
 service.rpc("community_metrics"),
 service.from("community_reports").select("id,reason,thread_id,target_id,discussion_threads(title,artifacts(slug))").is("decision",null).order("created_at").limit(100),
 service.from("message_reports").select("id,reason,status").eq("status","open").limit(100)
 ]);
 if(metrics.error||reports.error||messages.error)throw Error("Community data unavailable");
 return <><SiteHeader/><main className="app-page"><h1>Community health</h1>
 <p>Last 28 days. Questions, replies, votes and subscriptions exclude accounts on the measurement exclusion list. Active subscriptions and open reports are current totals. Response counts include recent questions still inside their first 48 hours.</p>
 <div className="kpi-grid">{Object.entries(metrics.data||{}).map(([name,n])=><article className="kpi-card" key={name}><strong>{String(n)}</strong><h3>{name}</h3></article>)}</div>
 <h2>Public content reports</h2>
 {reports.data.map(r=>{
 const thread=Array.isArray(r.discussion_threads)?r.discussion_threads[0]:r.discussion_threads;
 const a=Array.isArray(thread?.artifacts)?thread.artifacts[0]:thread?.artifacts;
 const reply=r.thread_id!==r.target_id;
 const path=(a?"/artifacts/"+a.slug:"")+"/discussions/"+r.thread_id+(reply?"#post-"+r.target_id:"");
 return <article key={r.id}><Link href={path}>{r.reason} · {thread?.title} · {reply?"reply":"question"}</Link>
 <form className="identity-form" action={moderate}><input type="hidden" name="report" value={r.id}/>
 <button name="decision" value="dismiss">Dismiss report</button><details><summary>Moderate</summary><button name="decision" value="remove">Replace reported content with a removal notice</button></details></form></article>
 })}
 <h2>Private message reports</h2><p>{messages.data.length} open. Private text is excluded.</p>
 {messages.data.map(r=><p key={r.id}>{r.reason} · {r.id}</p>)}</main></>
}
