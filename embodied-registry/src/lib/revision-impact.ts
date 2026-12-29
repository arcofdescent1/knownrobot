import {createHash} from "node:crypto";
import {inspectDataset,inspectPolicy} from "./inspectors";
import type {ValidationInput} from "./web-validator-contract";

export const migration={url:"https://huggingface.co/lerobot/diffusion_pusht",before:"84a7c23178445c6bbf7e1a884ff497017910f653",after:"046fc281b07dcb97b191aaf3d48b457347f3dabe"};
export function snapshot(input:ValidationInput,dataset:boolean){
 const fields=new Map<string,string>();
 const add=(k:string,v:unknown)=>{if(v!==undefined)fields.set(k,typeof v==="string"?v:JSON.stringify(v));};
 const info=dataset?inspectDataset(input):inspectPolicy(input);
 for(const f of info.features)add(f.direction+" · "+f.key,{shape:f.shape,type:f.dtype,axes:f.axes});
 add("Rate (Hz)",info.fps);
 if("architecture" in info){
  add("Architecture",info.architecture);
  add("Action steps",info.actionSteps);
  add("Chunk size",info.chunk);
  add("Normalization",[...info.normalization].sort());
  add("Dependencies",[...info.dependencies].sort());
 }else{
  add("Dataset version",info.version);
  add("Robot",info.robot);
  add("Frames",info.frames);
  add("Episodes",info.episodes);
 }
 const warnings=[...info.warnings];
 for(const f of input.files){
  if(f.omitted)warnings.push(f.path+" was omitted");
  if(f.path.endsWith(".json"))add("File · "+f.path,f.omitted||f.text===undefined?"Unreadable":"Present · "+createHash("sha256").update(f.text).digest("hex").slice(0,16));
 }
 return {fields,warnings};
}
export function impact(a:ValidationInput,b:ValidationInput,dataset=false){
 const left=snapshot(a,dataset),right=snapshot(b,dataset);
 const changes=[];
 for(const key of new Set([...left.fields.keys(),...right.fields.keys()])){
  const before=left.fields.get(key),after=right.fields.get(key);
  if(before===after)continue;
  const next=key.startsWith("File")?"Inspect the JSON diff. Formatting alone can change a digest. Check loader and processor requirements before changing pins.":
    /^(input|output|dataset) ·/.test(key)?"Compare one processed sample, feature order, shape and units.":
    /Rate|steps|Chunk/.test(key)?"Verify the control clock, sampling offsets and horizon offline.":
    "Recheck the training environment and rerun a pinned offline comparison.";
  changes.push({field:key,before:before??"Not observed",after:after??"Not observed",next});
 }
 const warnings=[...left.warnings.map(w=>"Baseline: "+w),...right.warnings.map(w=>"Candidate: "+w)];
 const title=changes.length?"Review "+changes.length+" metadata change"+(changes.length===1?"":"s"):warnings.length?"Inconclusive metadata comparison":"No changes detected in compared fields";
 const scope="Selected metadata and JSON presence and content digests only. Weights, processor behavior and hardware were not tested.";
 const clean=(s:string)=>s.replace(/[^a-z0-9 ._/,:()[\]{}"→·-]/gi," ").slice(0,400);
 const issue=["## "+title,"","### Reproduce","- Baseline: "+a.revisionUrl,"- Candidate: "+b.revisionUrl,
 "Compare "+(dataset?"dataset":"policy")+" metadata at these pins in KnownRobot.","","### Observed",
 ...changes.map(c=>"- "+clean(c.field)+": "+clean(c.before)+" → "+clean(c.after)),...warnings.map(w=>"- "+clean(w)),
 "","### Expected behavior","[Describe the expected mapping or loader behavior.]","",
 "### Next checks",...Array.from(new Set(changes.map(c=>"- "+c.next))),scope].join("\n");
 return {title,before:a.revisionUrl,after:b.revisionUrl,changes,warnings,scope,issue};
}
