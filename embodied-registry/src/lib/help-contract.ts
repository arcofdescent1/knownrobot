import {z} from "zod";
export const topics=["Camera mapping","Timing and control","Dataset formats","Policy loading","Reproduction","General robotics"] as const;
const note=z.string().trim().min(15).max(1200);
const label=z.string().trim().min(2).max(150);
const link=z.string().trim().max(600).refine(value=>{
 try{
  const u=new URL(value);
  return u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash&&["github.com","huggingface.co","zenodo.org","doi.org","knownrobot.com"].includes(u.hostname)&&u.pathname.length>3;
 }catch{return false}
},"Use a public HTTPS evidence link without query parameters.");
export const details={
 expert:z.object({topic:z.enum(topics),experience:note,evidence:link}),
 claim:z.object({}),
 setup:z.object({name:label,policy:link.refine(v=>/^https:\/\/(?:github\.com|huggingface\.co)\/[\w.-]+\/[\w.-]+\/tree\/[a-f0-9]{40}$/i.test(v),"Use an immutable policy tree link."),context:z.enum(["Simulation","Physical"]),hardware:label,runtime:label,protocol:note,result:note,evidence:link}),
 attempt:z.object({outcome:z.enum(["Reproduced","Partial","Failed","Blocked"]),method:note,result:note,evidence:link,independent:z.literal("yes")}),
 confirm:z.object({result:note}),
 session:z.object({topic:label,start:z.iso.datetime(),plan:note}),
 rsvp:z.object({}),
 recap:z.object({result:note})
};
export type Kind=keyof typeof details;
export type Entry={id:string;kind:Kind;member:string;thread:string|null;post:string|null;parent:string|null;created_at:string;state:"published"|"pending"|"hidden";details:Record<string,string>;reviewed_by:string|null;profiles:{handle:string|null;display_name:string|null}|null};
export type Question={id:string;title:string;author_id:string|null;status:string;accepted_post_id:string|null;kind:string;tags:string[]|null;created_at:string;artifacts:{slug:string}|null};
export function threadPath(t:Question){return (t.artifacts?"/artifacts/"+t.artifacts.slug:"")+"/discussions/"+t.id}
export const open=(t:Question)=>["open","blocked","in_progress"].includes(t.status)&&!t.accepted_post_id;
export const reviewed=(e:Entry)=>e.state==="published"&&!!e.reviewed_by&&e.reviewed_by!==e.member;
export const activeClaim=(e:Entry,now:number)=>e.kind==="claim"&&e.state==="published"&&Date.parse(e.created_at)+86400000>now;
export function sessionTime(e:Entry,now:number){
 const start=Date.parse(e.details.start);
 return now<start?"Upcoming":now<start+3600000?"Live":"Ended";
}
export function separate(setup:Entry,actor:string,evidence:string){
 return setup.kind==="setup"&&reviewed(setup)&&actor!==setup.member&&evidence.replace(/\/+$/,"")!==setup.details.evidence.replace(/\/+$/,"");
}
export function verified(setup:Entry,entries:Entry[],excluded:Set<string>){
 return !excluded.has(setup.member)&&entries.some(e=>e.kind==="attempt"&&e.parent===setup.id&&e.thread===setup.thread&&
 reviewed(e)&&!excluded.has(e.member)&&e.reviewed_by!==setup.member&&e.details.independent==="yes"&&e.details.outcome==="Reproduced"&&separate(setup,e.member,e.details.evidence));
}
export function validConfirmation(t:Question,e:Entry){
 return e.kind==="confirm"&&e.state==="published"&&e.member===t.author_id&&e.thread===t.id&&!!e.post&&e.post===t.accepted_post_id&&t.status==="resolved";
}
