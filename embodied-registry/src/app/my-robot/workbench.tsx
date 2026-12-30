"use client";
import Link from "next/link";
import {useState,type FormEvent} from "react";
import {assess,families,policies,recommend,workspace,type Workspace,type Robot,type Env,type Target} from "@/lib/my-robot";
import {saveWorkspace} from "./actions";
import type {WebValidationResult} from "@/lib/web-validator-contract";

function blank():Robot{
 return {id:crypto.randomUUID(),name:"",family:"Other",context:"Physical",state:"",action:"",hz:"",units:"",order:"",gripper:"",environment:"",cameras:[]};
}
function Field({label,value,set,hint="",required=false}:{label:string;value:string;set:(s:string)=>void;hint?:string;required?:boolean}){
 return <label>{label}<input maxLength={80} placeholder={hint} value={value} required={required} onChange={e=>set(e.target.value)}/></label>;
}
function Check({robot,env,target}:{robot:Robot;env?:Env;target:Target}){
 const {rows,differences,matches,reviews}=assess(robot,target,env);
 const first=rows.find(x=>x.status==="Difference");
 return <article className="rig-card">
 <p className="eyebrow">{target.context||"Context unknown"} · {target.family||"Family unknown"}</p>
 <h3>{target.title}</h3><p>{matches} {matches===1?"match":"matches"} · {differences} {differences===1?"difference":"differences"} · {reviews} to review</p>
 <p>{first?"Check "+first.field+" first. The policy expects "+first.expected+" and your setup lists "+first.actual+".":"Review missing declarations, sensor views and action semantics before an offline trial."}</p>
 <details><summary>Compare with {robot.name}</summary>
 <div className="rig-row"><b>Requirement</b><b>Policy</b><b>Your setup</b></div>
 {rows.map((x,i)=><div key={i} className="rig-row"><div>{x.field}<strong data-result={x.status}>{x.status}</strong></div><div>{x.expected}</div><div>{x.actual}</div></div>)}
 <p>Check calibration, preprocessing, axis order and units with a recorded sample. A name alone cannot verify the view.</p>
 <Link href="/robot-doctor">Troubleshoot differences →</Link></details>
 <div className="rig-line"><a href={target.url+"/tree/"+target.pin}>Source · {target.pin.slice(0,10)} ↗</a>
 <Link href={"/validator?"+new URLSearchParams({mode:"policy",source:target.url,sourcePin:target.pin})}>Inspect metadata →</Link></div>
 </article>;
}
type Preset={url:string;pin:string};
function Compare({robot,env,preset}:{robot:Robot;env?:Env;preset?:Preset}){
 const [pin,select]=useState(policies.find(p=>p.url===preset?.url&&p.pin===preset.pin)?.pin||"");
 const [external,set]=useState<Target>();
 const [status,message]=useState("");
 const [pending,busy]=useState(false);
 const ranked=recommend(robot,env);
 const choice=policies.find(p=>p.pin===pin);
 async function inspect(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  busy(true);message("Reading public metadata…");set(undefined);
  try{
   const res=await fetch("/api/validator",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"policy",source_url:data.get("url"),revision:data.get("revision")})});
   if(!res.ok)throw Error();
   const report:WebValidationResult=await res.json();
   const p=report.policy;
   if(!p?.features.length)throw Error();
   const known=policies.find(x=>x.pin===report.source.revision&&x.url===report.source.url);
   set({title:report.source.repository,url:report.source.url,pin:report.source.revision,context:known?.context||"",family:known?.family||"",features:p.features,fps:p.fps,dependencies:p.dependencies});
   message(p.warnings.join(" "));
  }catch{message("Could not read policy features. Verify the public URL, revision and config.json. No match inferred.");}finally{busy(false)}
 }
 return <>
 <section className="rig-card"><p className="eyebrow">Personalized discovery</p><h2>Policies for {robot.name}</h2>
 <p>{robot.family} · {robot.context} · {env?.name||"No environment selected"}</p>
 {env&&<p>{[env.os,env.compute,env.python&&"Python "+env.python,env.lerobot&&"LeRobot "+env.lerobot,env.torch&&"PyTorch "+env.torch].filter(Boolean).join(" · ")}</p>}
 {preset&&<p><a href="#policy-input">Review the policy from your validator report ↓</a></p>}
 <p>Filtered by family and context, then sorted by fewer differences and more matching declarations. Family and context come from editorial records. Differences may need adapters. These checks cannot establish safety or performance.</p>
 {!ranked.length&&<p>No curated policy for this combination yet. Check a public checkpoint below or <Link href="/discover">browse discovery</Link>.</p>}
 </section>
 {ranked.map(({p})=><Check key={p.pin} robot={robot} env={env} target={p}/>)}
 <section id="policy-input" className="rig-card"><h2>Check another policy</h2>
 <label>All pinned policies<select value={pin} onChange={e=>select(e.target.value)}><option value="">Choose a policy</option>{policies.map(p=><option key={p.pin} value={p.pin}>{p.title}</option>)}</select></label>
 {choice&&<Check robot={robot} env={env} target={choice}/>}
 <form onSubmit={inspect} onChange={()=>{set(undefined);message("")}}>
 <label>Public policy URL<input name="url" defaultValue={preset?.url} type="url" required placeholder="https://huggingface.co/lerobot/diffusion_pusht" /></label>
 <label>Revision (optional)<input name="revision" defaultValue={preset?.pin} placeholder="Branch, tag or commit"/></label>
 <button disabled={pending}>Compare public policy</button><p role="status">{status}</p>
 </form>
 {external&&<Check robot={robot} env={env} target={external}/>}</section></>;
}
export function Workbench({initial,version,owner,preset}:{preset?:Preset;initial:Workspace;version:string|null;owner:string}){
 const [w,update]=useState(initial);
 const [stamp,setStamp]=useState(version);
 const [draft,edit]=useState<Robot>();
 const [software,configure]=useState<Env>();
 const [pending,busy]=useState(false);
 const [msg,message]=useState("");
 const robot=w.robots.find(x=>x.id===w.active);
 const env=w.environments.find(x=>x.id===robot?.environment);
 async function save(next:Workspace,done?:()=>void){
  const parsed=workspace.safeParse(next);
  if(!parsed.success){message(parsed.error.issues[0].message);return;}
  busy(true);message("Saving…");
  try{
   const result=await saveWorkspace(parsed.data,stamp,owner);
   if(!result.version){message(result.error||"Save failed.");return;}
   update(parsed.data);setStamp(result.version);done?.();message("Saved to your account.");
  }catch{message("Could not save. Reload to check your session.")}finally{busy(false)}
 }
 function modify(delta:Partial<Robot>){if(draft)edit({...draft,...delta})}
 function example(sim:boolean){
  const r=blank();
  edit({...r,name:sim?"PushT practice":"SO-101 example",context:sim?"Simulation":"Physical",family:sim?"PushT":"SO-101",state:sim?"2":"6",action:sim?"2":"6",
   cameras:(sim?["observation.image"]:["wrist","overhead"]).map(key=>({key,view:key,width:sim?"96":"640",height:sim?"96":"480"}))});
 }
 return <div className="rig">
 <fieldset disabled={pending}>
 {!draft&&!software&&<section className="rig-card">
 {robot?<><label>Active robot<select value={robot.id} onChange={e=>save({...w,active:e.target.value})}>{w.robots.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
 <button onClick={()=>edit(robot)}>Edit setup</button> <Link href="/discussions/new?board=hardware">Share a snapshot in a discussion</Link></>:<><h2>Build your first setup</h2><p>Start blank or adapt a hypothetical example. Review every field before saving.</p>
 <button onClick={()=>example(false)}>SO-101 example</button><button onClick={()=>example(true)}>PushT example</button></>}
 <button onClick={()=>edit(blank())}>New robot</button></section>}
 {draft&&!software&&<form className="rig-card" onSubmit={e=>{e.preventDefault();save({...w,active:draft.id,robots:[...w.robots.filter(r=>r.id!==draft.id),draft]},()=>edit(undefined))}}>
 <h2>Hardware configuration</h2><p>Use descriptive labels. Omit credentials, serial numbers and private paths.</p>
 <div className="rig-fields">
 <Field required label="Profile name" value={draft.name} set={name=>modify({name})}/>
 <label>Robot or task<select value={draft.family} onChange={e=>modify({family:e.target.value as Robot["family"]})}>{families.map(f=><option key={f}>{f}</option>)}</select></label>
 <label>Context<select value={draft.context} onChange={e=>modify({context:e.target.value as Robot["context"]})}><option>Physical</option><option>Simulation</option></select></label>
 {([["state","State width"],["action","Action width"],["hz","Control rate (Hz)"],["gripper","Gripper"],["order","Joint order"],["units","Action units"]] as const).map(([k,l])=><Field key={k} label={l} value={draft[k]} set={v=>modify({[k]:v})}/>)}</div>
 <h3>Camera inputs</h3>
 {draft.cameras.map((cam,i)=><div key={i} className="rig-fields">
 {([["key","Feature key"],["view","Viewpoint"],["width","Width (px)"],["height","Height (px)"]] as const).map(([k,l])=><Field key={k} required={k==="key"} label={l} value={cam[k]} set={v=>modify({cameras:draft.cameras.map((c,j)=>j===i?{...c,[k]:v}:c)})}/>)}
 <button type="button" onClick={()=>modify({cameras:draft.cameras.filter((_,j)=>j!==i)})}>Remove camera</button></div>)}
 <button type="button" onClick={()=>modify({cameras:[...draft.cameras,{key:"",view:"",width:"",height:""}]})}>Add camera</button>
 <label>Software environment<select value={draft.environment} onChange={e=>modify({environment:e.target.value})}><option value="">Unknown</option>{w.environments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <button type="button" onClick={()=>configure({id:crypto.randomUUID(),name:"",python:"",os:"",compute:"",torch:"",lerobot:""})}>Create environment</button>
 <div><button className="rig-save">Save robot</button><button type="button" onClick={()=>{edit(undefined);message("")}}>Cancel</button>
 {robot?.id===draft.id&&<button type="button" onClick={()=>{if(confirm("Remove this saved robot?")){const robots=w.robots.filter(x=>x.id!==draft.id);save({...w,robots,active:robots[0]?.id||""},()=>edit(undefined))}}}>Delete robot</button>}</div>
 </form>}
 {software?<form className="rig-card" onSubmit={e=>{e.preventDefault();save({...w,environments:[...w.environments.filter(x=>x.id!==software.id),software]},()=>{modify({environment:software.id});configure(undefined)})}}>
 <h2>Software environment</h2><p>Changes apply to all linked robots. Enter package versions without credentials.</p>
 <div className="rig-fields">{([["name","Environment name"],["os","Operating system"],["compute","Compute device"],["python","Python"],["lerobot","LeRobot"],["torch","PyTorch"]] as const).map(([k,l])=><Field key={k} required={k==="name"} label={l} value={software[k]} set={v=>configure({...software,[k]:v})}/>)}</div>
 <button className="rig-save">Save environment</button><button type="button" onClick={()=>configure(undefined)}>Cancel</button>
 {w.environments.some(x=>x.id===software.id)&&<button type="button" onClick={()=>{if(w.robots.some(r=>r.environment===software.id)){message("Unlink this environment from robots before deleting.");return}if(confirm("Delete this environment?"))save({...w,environments:w.environments.filter(x=>x.id!==software.id)},()=>configure(undefined))}}>Delete environment</button>}</form>
 :!draft&&<section className="rig-card"><h3>Software environments</h3>{w.environments.map(x=><button key={x.id} onClick={()=>configure(x)}>Edit {x.name}</button>)}<button onClick={()=>configure({id:crypto.randomUUID(),name:"",python:"",os:"",compute:"",torch:"",lerobot:""})}>New environment</button></section>}
 <p role="status">{msg}</p></fieldset>
 <div>{robot&&!draft&&!software?<Compare preset={preset} key={robot.id} robot={robot} env={env}/>:<section className="rig-card"><h2>What gets compared?</h2><p>State and action widths, camera keys, image sizes, timing and declared dependencies. Your saved setup stays private. Only a public repository and revision are sent for inspection.</p><Link href="/dashboard">Back to dashboard →</Link></section>}</div>
 </div>;
}
