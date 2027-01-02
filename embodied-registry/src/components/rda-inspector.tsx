"use client";

import {useRef,useState} from "react";
import {FileCheck2,FileUp,ShieldCheck,Trash2} from "lucide-react";
import {coverage,maxBytes,parseRda,verdicts,type Audit} from "@/lib/rda";
import type {Dataset} from "@/lib/inspectors";
import "./rda.css";

const empty = {repository:"",revision:"",scope:""};

export function RdaInspector({dataset}:{dataset:Dataset}){
  const [report,setReport]=useState<Audit>();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [declaration,declare]=useState(empty);
  const generation=useRef(0);
  function reset(){
    generation.current++;
    setBusy(false);
    setError("");
    setReport(undefined);
    declare(empty);
  }
  async function load(file:File){
    reset();
    const current=generation.current;
    if(file.size>maxBytes){setError("File exceeds 16 MiB. Export a smaller report.");return}
    setBusy(true);
    let text:string;
    try {text=await file.text()}
    catch {if(current===generation.current){setBusy(false);setError("Cannot read this file. Choose a local JSON report.")}return}
    if(current!==generation.current)return;
    try {setReport(parseRda(text))}
    catch(e){setError(e instanceof Error?e.message:"Invalid report.")}
    finally {setBusy(false)}
  }
  const binding=report?coverage(report,dataset,declaration):"";
  const flags=report?.metrics.filter(m=>m.flagged)??[];
  return <section className="rda" aria-label="Dataset integrity">
    <div className="rda-head"><h3><FileCheck2 aria-hidden="true"/> Dataset integrity</h3>
      <small>RDA · Local preview</small></div>
    <p>Compare an RDA audit with <strong>{dataset.repository}</strong> at <code>{dataset.revision.slice(0,12)}</code>. Stored data checks complement the metadata comparison. They do not change compatibility scores.</p>
    <div className="rda-actions">
      <label className="rda-pick"><FileUp size={17} aria-hidden="true"/>{report?"Replace report":"Import RDA report"}
        <input type="file" accept=".json,application/json" onChange={e=>{
          const file=e.currentTarget.files?.[0];
          e.currentTarget.value="";
          if(file)void load(file);
        }}/>
      </label>
      {(report||busy||error)&&<button type="button" onClick={reset}><Trash2 size={16}/> Clear report</button>}
      <small>JSON · schema 1.5 · up to 16 MiB</small>
    </div>
    <small>Processed in this tab only. Excluded from saved checks, shared links and analytics. Changing datasets or leaving the page clears the import.</small>
    <details><summary>How to create the JSON report</summary>
      <p>In your local environment, use <a href="https://github.com/liesliy/rda" rel="noreferrer" target="_blank">robot-data-audit (RDA)</a> on the dataset checkout you want to inspect. Keep a record of its repository and commit.</p>
      <pre>pip install robot-data-audit{"\n"}rda audit /path/to/dataset</pre>
      <p>Choose rda_report.json from the dataset folder. Use the complete report, including episode metrics. No dataset files are needed here.</p>
    </details>
    {busy&&<p role="status">Reading local report…</p>}
    {error&&<p className="rda-warning" role="alert">{error}</p>}
    {report&&<>
      <div className="rda-result">
        <strong>RDA {report.tool} · {report.audited===report.episodes?"All declared episodes":"Partial report"}</strong>
        <p>Audited {report.audited} of {report.episodes} episodes · {report.observed} of {report.frames} frames in the report’s dataset.</p>
        <p>Pinned metadata · {dataset.episodes??"Unknown"} episodes · {dataset.frames??"Unknown"} frames</p>
        <p role="status" className={binding.startsWith("Mismatch")?"rda-warning":"rda-status"}>{binding}</p>
        <details><summary>Check the audited source against this pin</summary>
          <p>RDA 1.5 does not prove which commit was audited. Enter the source from your audit records. Leave unknown fields blank.</p>
          <div className="rda-fields">
            <label>Audited repository ID<input autoComplete="off" value={declaration.repository} placeholder="owner/dataset" maxLength={180} onChange={e=>declare({...declaration,repository:e.target.value})}/></label>
            <label>Audited commit<input autoComplete="off" value={declaration.revision} placeholder="40-character Git SHA" maxLength={64} onChange={e=>declare({...declaration,revision:e.target.value})}/></label>
            <label>Audit scope<select value={declaration.scope} onChange={e=>declare({...declaration,scope:e.target.value})}>
              <option value="">Unknown</option><option value="full">Entire dataset</option><option value="subset">Selected episodes</option>
            </select></label>
          </div>
          <small>Target commit · {dataset.revision}</small>
        </details>
      </div>
      <h4>Episode verdicts</h4>
      <div className="rda-grid">{verdicts.map(v=><div key={v}><strong>{report.groups[v].length}</strong><small>{v}</small></div>)}</div>
      {verdicts.slice(1).map(v=>report.groups[v].length>0?<p key={v}>{v} · Episode indices {report.groups[v].slice(0,25).join(", ")}{report.groups[v].length>25?" (first 25)":""}</p>:null)}
      {!report.effective&&<p className="rda-warning">Ineffective audit. Do not rely on PASS verdicts. Check the available modalities and run the audit again.</p>}
      {report.errors>0&&<p className="rda-warning">{report.errors} metric errors. Inspect the local report before using these results.</p>}
      {report.assessed===0&&<p className="rda-warning">No assessed metrics available.</p>}
      {report.skipped>0&&<p className="rda-warning">Missing dependencies skipped {report.skipped} metric checks{report.missingAv?" ("+report.missingAv+" require PyAV)":""}. Resolve missing dependencies before rerunning.</p>}
      <p>Audit effective: {report.effective?"yes":"no"} · {report.assessed} assessed checks · {report.skipped} skipped for missing dependencies</p>
      <h4>Metric findings</h4>
      {flags.length?flags.map(m=><div className="rda-line" key={m.name}><span>{m.name}</span><strong>{m.flagged} flagged</strong></div>):<p>No additional metric flags reported.</p>}
      <p>Flags count individual checks. Review them in your local report even when an episode passes.</p>
      {report.metrics.some(m=>m.unavailable>0)&&<details><summary>Unavailable, skipped or inapplicable checks</summary>
        {report.metrics.filter(m=>m.unavailable).map(m=><div className="rda-line" key={m.name}><span>{m.name}</span><strong>{m.unavailable}</strong></div>)}
      </details>}
      <small><ShieldCheck size={15} aria-hidden="true"/> Local report only. This does not verify dataset contents, reader padding, or a working policy.</small>
    </>}
  </section>
}
