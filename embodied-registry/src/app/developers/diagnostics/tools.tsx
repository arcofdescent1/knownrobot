"use client";
import {useState,type FormEvent} from "react";
import {review} from "@/lib/config-review";
import {migration,type impact} from "@/lib/revision-impact";
import {IssueDraft} from "@/components/issue-draft";

type Pair={url:string;before:string;after:string};
export function Revisions({preset}:{preset:Pair}){
 const [data,set]=useState<ReturnType<typeof impact>>();
 const [pending,busy]=useState(false),[error,fail]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const fields=Object.fromEntries(new FormData(e.currentTarget));
  if(!fields.candidate_url)delete fields.candidate_url;
  busy(true);set(undefined);fail("");
  try{
   const response=await fetch("/api/revision-impact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fields)});
   if(!response.ok)throw Error();
   set(await response.json());
  }catch{fail("Cannot compare these revisions. Check the public URLs, type and pins, then retry.")}
  finally{busy(false)}
 }
 return <section className="rig-card" id="impact"><h2>Revision impact</h2>
 <p>Start with the Diffusion PushT processor migration or compare two public policies or datasets. Use full commit IDs for repeatable results.</p>
 <form onSubmit={submit} onChange={()=>{set(undefined);fail("")}}>
 <fieldset disabled={pending} style={{minWidth:0}}>
 <label>Artifact type<select name="kind" defaultValue={preset.url.includes("/datasets/")?"dataset":"policy"}><option value="policy">Policy</option><option value="dataset">Dataset</option></select></label>
 <label>Public repository URL<input required name="url" type="url" defaultValue={preset.url}/></label>
 <label>Baseline revision<input required name="before" defaultValue={preset.before}/></label>
 <label>Candidate repository (optional)<input name="candidate_url" type="url" placeholder="Leave blank for the same repository"/></label>
 <label>Candidate revision<input required name="after" defaultValue={preset.after}/></label>
 <button className="rig-save">{pending?"Inspecting both revisions…":"Compare revisions"}</button>
 <a href={"/developers/diagnostics?"+new URLSearchParams(migration)}>Load example</a>
 </fieldset></form>
 <p role="alert">{error}</p>
 {data&&<div aria-live="polite"><h3>{data.title}</h3>
 <a href={data.before}>Baseline pin ↗</a> · <a href={data.after}>Candidate pin ↗</a>
 <p>{data.scope}</p>{data.warnings.map((w,i)=><p key={i}>{w}</p>)}
 {data.changes.map(c=><div className="kr-panel" key={c.field}><strong>{c.field}</strong><p>{c.before} → {c.after}</p><p>{c.next}</p></div>)}
 <IssueDraft body={data.issue}/></div>}</section>
}
export function Local(){
 const [files,choose]=useState<File[]>([]);
 const [diff,set]=useState<ReturnType<typeof review>>();
 const [error,fail]=useState("");
 const [pending,busy]=useState(false);
 async function run(){
  busy(true);fail("");set(undefined);
  try{
   if(files.some(f=>f.size>1048576))throw Error();
   const pair=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
   set(review(pair[0],pair[1]));
  }catch{fail("Choose two valid JSON objects up to 1 MiB each.")}
  finally{busy(false)}
 }
 return <section className="rig-card"><h2>Review a local correction</h2>
 <p>Choose your current policy JSON and a trusted reference from the same training run. Files stay in this tab. Only existing action and observation step counts qualify for a patch.</p>
 <fieldset disabled={pending} style={{minWidth:0}}>
 {["Local configuration","Trusted reference"].map((label,i)=><label key={label}>{label}<input type="file" accept=".json" onChange={e=>{const list=files.slice();const file=e.currentTarget.files?.[0];if(file)list[i]=file;else delete list[i];choose(list);set(undefined);fail("")}}/></label>)}
 <button disabled={!files[0]||!files[1]} onClick={run}>Compare local files</button></fieldset>
 <p role="alert">{error}</p>
 {diff&&<div role="status"><h3>{diff.fields.length?"Changed fields":"No configuration differences"}</h3>
 {diff.fields.map(f=><p key={f}>{f}</p>)}
 {diff.patch.length?<><p>Proposed JSON Patch. Check the reference, then test against a disposable copy offline. The original files are untouched.</p>
 <pre style={{whiteSpace:"pre-wrap"}}>{JSON.stringify(diff.patch,null,2)}</pre>
 <a href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(diff.patch,null,2))} download="review.patch.json">Download proposed patch</a></>:<p>No automatic correction proposed. Inspect dimensions, preprocessing and timing before changing the contract.</p>}</div>}
 </section>
}
