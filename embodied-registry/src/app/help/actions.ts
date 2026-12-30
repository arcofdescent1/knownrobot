"use server";
import {z} from "zod";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireIdentity} from "@/lib/supabase/session";
import {requireOperator} from "@/lib/operator-session";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {details,open,sessionTime,separate,threadPath,type Entry,type Kind,type Question} from "@/lib/help-contract";
import {announce} from "@/lib/participation";

function back(id:string,msg:string):never{
 revalidatePath("/help");revalidatePath("/operator/community");
 redirect("/help?"+new URLSearchParams({...(id?{thread:id}:{}),notice:msg}));
}
export async function submitHelp(form:FormData){
 const {user}=await requireIdentity("/help");
 const db=getServiceSupabaseClient();
 if(!db)throw Error("Help service unavailable");
 const member=user.id;
 const op=String(form.get("kind"));
 const kind=op as Kind;
 const thread=z.uuid().safeParse(form.get("thread")).data||"";
 const parent=z.uuid().safeParse(form.get("parent")).data||null;
 const profile=await db.from("profiles").select("handle").eq("id",member).maybeSingle();
 if(!profile.data?.handle)back(thread,"profile");
 if(op==="withdraw"){
  if(!parent)back(thread,"invalid");
  const res=await db.from("help_entries").update({state:"hidden"}).eq("id",parent).eq("member",member).select("id").maybeSingle();
  back(thread,res.data?"withdrawn":"invalid");
 }
 if(!Object.hasOwn(details,kind))back(thread,"invalid");
 if(kind==="session"){
  const utc=String(form.get("utc"));
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(utc)||!Number.isFinite(Date.parse(utc+"Z")))back(thread,"date");
  form.set("start",new Date(utc+"Z").toISOString());
 }
 const parsed=details[kind].safeParse(Object.fromEntries(form));
 if(!parsed.success)back(thread,"invalid");
 const info=parsed.data as Record<string,string>;
 const {data}=thread?await db.from("discussion_threads").select("id,author_id,title,status,accepted_post_id,artifacts(slug)").eq("id",thread).maybeSingle():{data:null};
 const t=data as unknown as Question|null;
 if(kind==="expert"?!!thread:!t||t.status==="closed")back(thread,"invalid");
 const needsParent=["attempt","rsvp","recap"].includes(kind);
 if(needsParent!==!!parent)back(thread,"invalid");
 const base=parent?(await db.from("help_entries").select("*").eq("id",parent).eq("thread",thread).eq("state","published").maybeSingle()).data as Entry:null;
 const now=Date.now();
 if(kind==="attempt"&&(!base||!separate(base,member,info.evidence)))back(thread,"independent");
 if(kind==="claim"||kind==="session"){
  const expert=await db.from("help_entries").select("reviewed_by").eq("member",member).eq("kind","expert").eq("state","published").maybeSingle();
  if(!expert.data?.reviewed_by||!t||!open(t))back(thread,"invalid");
  if(kind==="claim"){
   if(t.author_id===member)back(thread,"invalid");
   await db.from("help_entries").update({state:"hidden"}).eq("kind","claim").eq("thread",thread).lt("created_at",new Date(now-86400000).toISOString());
  }else if(Date.parse(info.start)<=now||Date.parse(info.start)>now+90*86400000)back(thread,"date");
 }
 if(kind==="rsvp"||kind==="recap"){
  if(base?.kind!=="session"||!base.reviewed_by)back(thread,"invalid");
  const ended=sessionTime(base,now)==="Ended";
  if(kind==="rsvp"?ended||base.member===member:!ended||base.member!==member)back(thread,"invalid");
 }
 let post=kind==="confirm"?t?.accepted_post_id:null;
 if(kind==="setup"&&form.get("solution")){
  if(!t?.accepted_post_id||form.get("solution")!==t.accepted_post_id||t.status!=="resolved")back(thread,"invalid");
  const answer=await db.from("discussion_posts").select("id").eq("id",t.accepted_post_id).eq("thread_id",thread).eq("author_id",member).neq("body","[Removed by moderation]").maybeSingle();
  if(!answer.data)back(thread,"invalid");
  post=answer.data.id;
 }
 let responder:string|null=null;
 if(kind==="confirm"){
  if(!post||t?.author_id!==member||t.status!=="resolved"||form.get("post")!==post)back(thread,"invalid");
  responder=(await db.from("discussion_posts").select("author_id").eq("id",post).eq("thread_id",thread).neq("body","[Removed by moderation]").maybeSingle()).data?.author_id;
  if(!responder||responder===member)back(thread,"invalid");
 }
 const state=["claim","confirm","rsvp"].includes(kind)?"published":"pending";
 const saved=await db.from("help_entries").insert({kind,member,state,thread:thread||null,parent,post,details:info}).select("id").single();
 if(saved.error)back(thread,saved.error.code==="23505"?"duplicate":"invalid");
 if(t&&(kind==="claim"||kind==="confirm")){
  revalidatePath(threadPath(t));
  await announce(db,{actor:member,thread,key:saved.data.id,href:"/help?thread="+thread,recipients:[responder,t.author_id],kind:"status",title:(kind==="claim"?"Reviewer volunteered: ":"Solution confirmed: ")+t.title});
 }
 back(thread,state==="pending"?"pending":"saved");
}
export async function moderateHelp(form:FormData){
 const {service:db,user}=await requireOperator();
 const id=z.uuid().parse(form.get("entry"));
 const entry=(await db.from("help_entries").select("*").eq("id",id).single()).data as Entry|null;
 if(!entry)return;
 const approve=form.get("decision")==="publish";
 if(approve){
  if(entry.member===user.id||entry.state!=="pending"||form.get("checked")!=="yes")return;
  if(entry.kind==="session"&&Date.parse(entry.details.start)<=Date.now())return;
  if(entry.parent){
   const base=(await db.from("help_entries").select("*").eq("id",entry.parent).eq("state","published").maybeSingle()).data as Entry|null;
   if(!base||base.member===user.id||entry.kind==="attempt"&&!separate(base,entry.member,entry.details.evidence))return;
  }
 }
 const updated=await db.from("help_entries").update({state:approve?"published":"hidden",reviewed_by:user.id}).eq("id",id).eq("state",entry.state).select("id").maybeSingle();
 if(!updated.data)throw Error("Review failed. Refresh and retry.");
 if(entry.thread&&approve)await announce(db,{actor:user.id,thread:entry.thread,key:id,href:"/help?thread="+entry.thread,recipients:[entry.member],kind:"status",title:"Community review published: "+entry.kind});
 revalidatePath("/help");revalidatePath("/operator/community");
}
