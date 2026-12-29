"use client";
import Link from "next/link";
import {useState} from "react";
import {sendEvent} from "./analytics";
type Result={issue?:string;next?:string;report?:{comparison?:Array<{key:string;status:string;reason:string}>;summary:{label:string};source:{revision:string}};results?:{title:string;url:string}[];title?:string};
export function McpDemo({tools}:{tools:readonly (readonly [string,string,object])[]}){
 const [index,choose]=useState(4);
 const [name,help,example]=tools[index];
 const [args,edit]=useState(JSON.stringify(tools[4][2],null,2));
 const [data,show]=useState<Result>();
 const [busy,setBusy]=useState(false),[error,fail]=useState("");
 function reset(i:number){
   choose(i);edit(JSON.stringify(tools[i][2],null,2));show(undefined);fail("");
 }
 async function run(){
  setBusy(true);show(undefined);fail("");
  try{
   let input;
   try{input=JSON.parse(args)}catch{throw Error("Use valid JSON or restore the example.")}
   const qa=new URLSearchParams(location.search).get("utm_source")==="knownrobot_qa";
   async function post(method:string,params:object,id?:number){
    const res=await fetch("/mcp",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream","x-knownrobot-source":qa?"qa":"demo"},
      body:JSON.stringify({jsonrpc:"2.0",method,params,id}),signal:AbortSignal.timeout(45000)});
    if(!res.ok)throw Error(res.status===429?"Too many calls. Wait a minute and retry.":"MCP request failed ("+res.status+"). Check the arguments and retry.");
    if(id===undefined)return;
    const reply=await res.json();
    if(reply.error||reply.result?.isError)throw Error(reply.error?.message||reply.result?.content?.[0]?.text||"Tool unavailable");
    return reply.result;
   }
   await post("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"knownrobot-demo",version:"1.0.0"}},1);
   await post("notifications/initialized",{});
   const result=await post("tools/call",{name,arguments:input},2);
   show(result.structuredContent);
  }catch(e){fail(e instanceof Error?e.message:"Unable to reach KnownRobot.")}
  finally{setBusy(false)}
 }
 return <section id="demo" className="boundary-note" style={{minWidth:0}}>
 <p className="eyebrow">Interactive demo · live server</p><h2>Try a tool before connecting</h2>
 <p>Choose a tool and edit its JSON or use the pinned example. Only enter public URLs. Inspections read upstream metadata.</p>
 <div className="identity-form" style={{width:"100%",maxWidth:"100%"}}>
 <label>Tool<select disabled={busy} value={index} onChange={e=>reset(Number(e.target.value))}>{tools.map(([n],i)=><option key={n} value={i}>{n}</option>)}</select></label>
 <p>{help}</p><label>Arguments<textarea style={{fontFamily:"monospace",width:"100%"}} disabled={busy} rows={8} value={args} onChange={e=>{edit(e.target.value);show(undefined);fail("")}}/></label>
 <button onClick={run} disabled={busy}>{busy?"Calling KnownRobot…":"Run tool"}</button>
 <button onClick={()=>reset(index)} disabled={busy}>Restore example</button></div>
 {error&&<p role="alert">{error}</p>}
 {data&&<div aria-live="polite"><h3>Live result</h3>
 {data.report&&<p>{data.report.summary.label} · {data.report.source.revision.slice(0,12)}</p>}
 {data.report?.comparison?.map((r,i)=><p key={i}><strong>{r.key} · {r.status}</strong><br/>{r.reason}</p>)}
 {data.results?.map(r=><p key={r.url}><a href={r.url}>{r.title}</a></p>)}
 {data.results?.length===0&&<p>No public matches. Try a broader term.</p>}
 {data.title&&<p>{data.title}</p>}{data.next&&<p>{data.next}</p>}{data.issue&&<pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{data.issue}</pre>}
 <details><summary>Inspect JSON response</summary><pre style={{maxHeight:360,overflow:"auto",whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(data,null,2)}</pre></details>
 <p>These results cannot establish physical compatibility.</p>
 <Link onClick={()=>sendEvent("mcp_contribute")} href="/discussions/new?kind=compatibility_question">Discuss a finding →</Link></div>}
 <p><a href="#install" onClick={()=>sendEvent("mcp_setup")}>Connect your assistant ↓</a></p></section>
}
