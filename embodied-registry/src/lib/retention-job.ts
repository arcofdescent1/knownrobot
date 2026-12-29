import "server-only";
import type {SupabaseClient} from "@supabase/supabase-js";
import {createHash} from "node:crypto";
import {workspace,recommend} from "./my-robot";
import {diagnostic} from "./diagnostic";
import {pinnedReport} from "./pinned-report";
import {additions,regressions,weekOf} from "./retention";

export async function retention(db:SupabaseClient){
 const week=weekOf(new Date());
 let failures=0;
 const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
 async function notify(recipient_id:string,resource_key:string,title:string,body:string,href:string){
  const {error}=await db.from("notifications").upsert({recipient_id,resource_key,title,body:body.slice(0,990),href,event_type:"collection_update"},{onConflict:"recipient_id,event_type,resource_key",ignoreDuplicates:true});
  if(error)throw Error("Notification failed");
 }
 const [profiles,baselines,watches]=await Promise.all([
  db.from("robot_workspaces").select("owner_id,workspace").limit(1000),
  db.from("policy_baselines").select("*").limit(1000),
  db.from("repository_watches").select("account_id,source_url,head,unread").limit(1000)
 ]);
 if(profiles.error||baselines.error||watches.error)throw Error("Retention data unavailable");
 for(const {owner_id:id,workspace:value} of profiles.data){
  const parsed=workspace.safeParse(value);
  if(!parsed.success)continue;
  const w=parsed.data,r=w.robots.find(x=>x.id===w.active);
  if(!r)continue;
  const candidates=recommend(r,w.environments.find(x=>x.id===r.environment));
  const context_key=r.context+":"+r.family;
  const pins=candidates.map(x=>hash(x.p.url+"@"+x.p.pin));
  const prior=baselines.data.find(b=>b.account_id===id);
  const fresh=additions(prior||null,context_key,pins);
  for(const pin of fresh){
   const {p,differences}=candidates[pins.indexOf(pin)];
   await notify(id,"candidate:"+pin,"New "+r.family+" policy revision",p.title+" · "+p.pin.slice(0,12)+" · "+differences+" metadata differences. Review before use.","/my-robot");
  }
  if(!prior||prior.context_key!==context_key||JSON.stringify(prior.pins)!==JSON.stringify(pins)){
   const {error}=await db.from("policy_baselines").upsert({account_id:id,context_key,pins});
   if(error)throw Error("Baseline failed");
  }
  const unread=watches.data.filter(x=>x.account_id===id&&x.unread).length;
  const best=candidates[0];
  if(best||unread)await notify(id,"digest:"+week,"Technical digest · week of "+week,
    r.family+" · "+candidates.length+" curated candidates · "+unread+" unread repository changes."+
    (best?" Closest metadata fit: "+best.p.title+" ("+best.differences+" differences, "+best.reviews+" to review).":""),"/dashboard");
 }
 const cache=new Map<string,ReturnType<typeof pinnedReport>>();
 for(const id of new Set(watches.data.map(x=>x.account_id))){
  const {data,error}=await db.from("saved_validator_checks").select("id,report").eq("account_id",id).order("saved_at",{ascending:false}).limit(20);
  if(error){failures++;continue;}
  for(const check of data){
   if(!check.report?.comparison?.length)continue;
   const base=new URL(diagnostic(check.report).rerun).searchParams;
   for(const key of ["source","paired"]){
    const watch=watches.data.find(x=>x.account_id===id&&x.source_url===base.get(key));
    if(!watch?.head||watch.head===base.get(key+"Pin"))continue;
    const q=new URLSearchParams(base);
    q.set(key+"Pin",watch.head);
    const url="/reports?"+q;
    try{
     if(!cache.has(url))cache.set(url,pinnedReport(q));
     const current=await cache.get(url)!;
     const changed=regressions(check.report.comparison,current.comparison||[]);
     if(changed.length)await notify(id,"regression:"+check.id+":"+hash(url),"Possible compatibility regression",
       watch.source_url+" @ "+watch.head.slice(0,12)+" · formerly matching keys now differ: "+changed.join(", ")+". Compare against saved check "+check.id+".","/validator/checks");
    }catch{failures++;}
   }
  }
 }
 if(failures)throw Error("Some comparisons unavailable");
}
