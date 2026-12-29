import {z} from "zod";
import catalog from "../data/robot-policies.json";

const text=z.string().trim().max(80);
const name=text.min(1,"Give each profile and environment a name.");
const number=z.string().regex(/^([1-9]\d{0,3})?$/,"Use a positive integer or leave blank.");
export const families=["SO-101","SO-100","PushT","ALOHA","LIBERO","MetaWorld","Other"] as const;
export const environment=z.object({id:z.uuid(),name,os:text,compute:text,python:text,lerobot:text,torch:text}).strict();
export const hardware=z.object({
 id:z.uuid(),name,context:z.enum(["Physical","Simulation"]),family:z.enum(families),
 state:number,action:number,hz:z.string().regex(/^(?:\d{1,4}(?:\.\d{1,3})?)?$/).refine(x=>!x||Number(x)>0,"Use positive Hz or leave blank."),
 gripper:text,order:text,units:text,environment:z.union([z.literal(""),z.uuid()]),
 cameras:z.array(z.object({key:name,view:text,width:number,height:number}).strict()).max(10)
}).strict().refine(r=>new Set(r.cameras.map(c=>shortKey(c.key))).size===r.cameras.length,"Camera keys must be unique.");
export const workspace=z.object({
 active:z.string(),robots:z.array(hardware).max(12),environments:z.array(environment).max(12)
}).strict().refine(w=>(w.robots.length?w.robots.some(r=>r.id===w.active):w.active==="")&&
 w.robots.every(r=>!r.environment||w.environments.some(e=>e.id===r.environment))&&
 [w.robots,w.environments].every(list=>new Set(list.map(x=>x.id)).size===list.length&&new Set(list.map(x=>x.name.toLowerCase())).size===list.length),
 "Use distinct names and select an existing environment.");
export type Workspace=z.infer<typeof workspace>;
export type Robot=z.infer<typeof hardware>;
export type Env=z.infer<typeof environment>;
export const empty:Workspace={active:"",robots:[],environments:[]};
export type Target={title:string;family:string;context:string;url:string;pin:string;fps?:number;dependencies:string[];features:{key:string;shape?:number[];visual:boolean}[]};
export const policies:Target[]=catalog;
const shortKey=(key:string)=>key.replace(/^observation\.images\./,"");
type Status="Match"|"Difference"|"Review";
export function assess(r:Robot,p:Target,env?:Env){
 const rows:{field:string;expected:string;actual:string;status:Status}[]=[];
 function add(field:string,expected:string,actual:string,review=false){
  const status:Status=review||!expected||!actual?"Review":expected===actual?"Match":"Difference";
  rows.push({field,expected:expected||"Unknown",actual:actual||"Unknown",status});
 }
 add("Context",p.context,r.context);
 add("Robot or task family",p.family,r.family==="Other"?"":r.family);
 for(const key of ["observation.state","action"]){
  const dims=p.features.find(f=>f.key===key)?.shape;
  add(key+" width",dims?.length===1?String(dims[0]):"",key==="action"?r.action:r.state);
 }
 for(const f of p.features){
  if(!f.visual){
   if(!["observation.state","action"].includes(f.key))add(f.key,f.shape?.join(" × ")||"","");
   continue;
  }
  const key=shortKey(f.key);
  const cam=r.cameras.find(c=>shortKey(c.key)===key);
  if(key.startsWith("empty_camera_")){add("Processor placeholder",key,"Check masking",true);continue;}
  add("Camera key",key,cam?key:r.cameras.length?"Missing key":"");
  if(!cam)continue;
  const shape=f.shape;
  const size=shape?.length===3&&[1,3,4].includes(shape[0])?shape[2]+" × "+shape[1]:"";
  add(key+" · width × height",size,cam.width&&cam.height?cam.width+" × "+cam.height:"");
  add(key+" · viewpoint","Verify labeled frame",cam.view,true);
 }
 if(!p.features.some(f=>f.visual))add("Camera inputs","","Check processor",true);
 add("Declared Hz vs controller",p.fps?String(p.fps):"",r.hz,true);
 for(const lib of ["lerobot","torch"] as const){
  const spec=p.dependencies.find(d=>d.toLowerCase().startsWith(lib)&&/^[\w-]+[<>=!~ ]/.test(d)&&d.split(/[<>=!~ ]/)[0].toLowerCase()===lib);
  const exact=spec?.match(/^\w+\s*==\s*([\d.]+)$/)?.[1];
  add(lib,exact||spec||"",env?.[lib]||"",!exact);
 }
 add("Gripper / order / units","Verify against training",[r.gripper,r.order,r.units].filter(Boolean).join(" · "),true);
 const differences=rows.filter(x=>x.status==="Difference").length;
 const matches=rows.filter(x=>x.status==="Match").length;
 return {rows,differences,matches,reviews:rows.length-differences-matches};
}
export function recommend(r:Robot,env?:Env){
 return policies.filter(p=>p.context===r.context&&p.family===r.family)
 .map(p=>({p,...assess(r,p,env)})).sort((a,b)=>a.differences-b.differences||b.matches-a.matches||a.reviews-b.reviews);
}
