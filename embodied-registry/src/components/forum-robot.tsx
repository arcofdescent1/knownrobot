"use client";
import {useState} from "react";
import {Bot,ClipboardCheck,Stethoscope} from "lucide-react";
import Link from "next/link";
import {mySnapshots,checkReport} from "@/app/forum-robot-actions";
import {checks,guide,type Issue} from "@/lib/doctor";
import {reportParams} from "@/lib/forum-robot";

export function RobotTools(){
 const [robots,set]=useState<Awaited<ReturnType<typeof mySnapshots>>>();
 const [report,input]=useState(""),[error,fail]=useState(""),[busy,start]=useState(false);
 function add(button:HTMLButtonElement,text:string){
  const field=button.form?.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
  if(!field||field.value.length+text.length+4>field.maxLength){fail("Shorten your text first.");return}
  field.setRangeText("\n\n"+text+"\n",field.value.length,field.value.length,"end");
  field.dispatchEvent(new Event("input",{bubbles:true}));
  fail("");field.focus();
 }
 return <details className="kf-robot"><summary>Share My Robot or a pinned report</summary>
 <p>Insert a public text snapshot. Profile names, camera keys, private notes and software environments stay private.</p>
 <button type="button" disabled={busy} onClick={async()=>{
  start(true);try{set(await mySnapshots());fail("")}catch{fail("Sign in and save a robot first.")}finally{start(false)}
 }}><Bot size={17}/> Choose my robot</button> <Link href="/my-robot">Manage profiles</Link>
 {robots?.length===0&&<p>No saved profiles yet.</p>}
 {robots?.map(({label,summary})=><div key={label}><strong>{label} (private)</strong><p>{summary}</p>
 <button type="button" onClick={e=>add(e.currentTarget,"> **My Robot · self-reported** — "+summary)}>Insert this snapshot</button></div>)}
 <label>Public KnownRobot report or validator URL<input value={report} onChange={e=>input(e.target.value)} placeholder="https://knownrobot.com/reports?…"/></label>
 <button type="button" onClick={e=>{try{add(e.currentTarget,"https://knownrobot.com/reports?"+reportParams(report));input("")}catch{fail("Use a KnownRobot link with full revision hashes.")}}}>Insert pinned report</button>
 {error&&<p role="alert">{error}</p>}</details>
}
export function ReportCard({query}:{query:string}){
 const [result,set]=useState<Awaited<ReturnType<typeof checkReport>>>();
 const [busy,start]=useState(false);
 const q=new URLSearchParams(query),url="https://knownrobot.com/reports?"+query;
 return <section className="kf-robot"><strong><ClipboardCheck size={18}/> Pinned {q.get("mode")==="compare"?"compatibility":q.get("mode")} report</strong>
 {["source","paired"].map(k=>q.has(k)&&<p key={k}>{q.get(k)} <code>{q.get(k+"Pin")}</code></p>)}
 <button type="button" disabled={busy} onClick={async()=>{start(true);try{set(await checkReport(url))}catch{set(null)}finally{start(false)}}}>{busy?"Checking…":"Run embedded check"}</button>
 {result===null&&<p role="alert">Could not verify these revisions. Check the sources or retry.</p>}
 {result&&<div aria-live="polite"><p>{result.summary.label} · {result.summary.found}/{result.summary.total} metadata checks found</p>
 {result.rows.map((r,i)=><p key={i}><b>{r.key}</b> · {r.status} · {r.expected} → {r.observed}</p>)}</div>}
 <p>Metadata only. No hardware trial is implied.</p>
 <a href={url}>Full report</a> · <Link href={"/validator?"+query}>Open validator</Link></section>
}
export function DoctorCard({issue}:{issue:Issue}){
 const [title,step]=checks[issue];
 return <details className="kf-robot"><summary><Stethoscope size={17}/> Robot Doctor · {title}</summary>
 <p>{step}</p><Link href={"/robot-doctor?issue="+issue}>Open Robot Doctor</Link> · <Link href={guide(issue)}>Troubleshooting guide</Link></details>
}
