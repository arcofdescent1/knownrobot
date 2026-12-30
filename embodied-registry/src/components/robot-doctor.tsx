"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {checks,diagnose,guide,privateQuery,priorities,type Issue} from "@/lib/doctor";
import type {Row} from "@/lib/inspectors";
import {sendEvent} from "./analytics";

export function Outcome(){
 const [answer,set]=useState("");
 return <div className="kr-outcome" role="status">{answer||<>Did this solve it?
 {["Resolved","Still blocked"].map((label,i)=><button key={label} type="button" onClick={()=>{
  set(i?"Still blocked? Share a redacted example with the community.":"Thanks for confirming.");
  sendEvent(i?"diagnostic_blocked":"diagnostic_resolved");
 }}>{label}</button>)}</>}{answer.startsWith("Still")&&<Link href="/discussions/new">Ask a question →</Link>}</div>;
}
export function Advice({issue}:{issue:Issue}){
 const [title,step]=checks[issue];
 return <div className="kr-advice"><strong>{title}</strong><p>{step}</p>
 <Link href={guide(issue)} onClick={()=>sendEvent("diagnostic_guide")}>{issue==="unknown"?"Browse troubleshooting guides":"See the worked example"} →</Link></div>;
}
export function NextChecks({rows}:{rows:Row[]}){
 const pending=priorities(rows);
 const unique=pending.filter((item,i)=>pending.findIndex(x=>x.issue===item.issue)===i);
 const mismatches=pending.filter(x=>x.row.status==="mismatch").length;
 return <section className="kr-panel"><p className="eyebrow">Next steps · metadata only</p>
 <h3>{mismatches?mismatches+" declared mismatch"+(mismatches===1?"":"es"):pending.length?pending.length+" open check"+(pending.length===1?"":"s"):"Verify the processed sample"}</h3>
 <p>{rows.length-pending.length} of {rows.length} rows match. Coverage measures documentation, not readiness to run.</p>
 {unique.slice(0,2).map(({row,issue})=><div key={issue}><p><b>{row.key}</b> · {row.expected} → {row.observed} · {row.status}</p><Advice issue={issue}/></div>)}
 {!pending.length&&<p>Compare one processed sample with the policy inputs. Verify units, feature order and timing before interpreting a shape match.</p>}
 {unique.length>2&&<a href="#comparison-rows">Review all rows ↓</a>}
 <Outcome/></section>;
}
const examples=["KeyError: 'action_is_pad'","Policy image features name mismatch","IndexError: single positional indexer is out-of-bounds"];
export function Doctor({initial}:{initial?:Issue}){
 const [input,set]=useState("");
 const [issue,show]=useState(initial);
 function run(text:string){
  if(!text.trim())return;
  const next=diagnose(text);
  show(next);
  sendEvent(next==="unknown"?"doctor_unmatched":"doctor_matched");
  requestAnimationFrame(()=>document.getElementById("doctor-result")?.focus());
 }
 return <div className="kr-doctor">
 <label htmlFor="symptom">Error or symptom</label>
 <textarea id="symptom" autoComplete="off" spellCheck={false} rows={4} value={input} onChange={e=>{set(e.target.value);show(undefined)}} placeholder={examples[0]}/>
 <small>Local pattern matching only. Text stays in this tab. Remove secrets before pasting.</small>
 <div className="kr-actions"><button type="button" disabled={!input.trim()} onClick={()=>run(input)}>Find my next step →</button><button type="button" onClick={()=>{set("");show(undefined)}}>Clear</button></div>
 {issue&&<section id="doctor-result" className="kr-panel" tabIndex={-1} aria-live="polite">
 <p className="eyebrow">{issue==="unknown"?"No specific match":"Suggested check · verify against your setup"}</p>
 <Advice issue={issue}/><div className="kr-actions"><Link href="/validator?mode=compare" onClick={()=>sendEvent("diagnostic_compare")}>Compare repositories →</Link><Link href="/discussions/new">Ask the community</Link></div>
 <Link href={"/discussions/new?board=troubleshooting&issue="+issue}>Ask the community about this check</Link>
 <Outcome key={issue}/></section>}
 <h2>Try an example</h2>{examples.map(x=><button key={x} className="kr-example" type="button" onClick={()=>{set(x);run(x)}}>{x}</button>)}</div>;
}
export function Search({home=false,value=""}:{home?:boolean;value?:string}){
 const router=useRouter();
 function submit(text:string){
  if(privateQuery(text)){
   router.push("/robot-doctor?issue="+diagnose(text));
  }else router.push("/discover?q="+encodeURIComponent(text.trim()));
 }
 return <form className={home?"home-search":"search-row discovery-search"} onSubmit={e=>{e.preventDefault();submit(e.currentTarget.querySelector("input")!.value)}}>
 <label className={home?undefined:"search-box"}><span className="sr-only">Search artifacts, guides and errors</span>
 <input required minLength={2} autoComplete="off" defaultValue={value} placeholder="SO-101, camera mismatch, action_is_pad…" onPaste={e=>{
 const text=e.clipboardData.getData("text");if(privateQuery(text)){e.preventDefault();submit(text);}
 }}/></label><button className="filter-button" type="submit">Search</button></form>;
}
