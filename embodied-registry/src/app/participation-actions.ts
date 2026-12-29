"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {requireIdentity} from "@/lib/supabase/session";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {requireOperator} from "@/lib/operator-session";
import {announce} from "@/lib/participation";

async function member(){
 const {user}=await requireIdentity();
 const db=getServiceSupabaseClient();
 if(!db)throw Error("Unavailable");
 const profile=await db.from("profiles").select("id").eq("id",user.id).maybeSingle();
 if(!profile.data)throw Error("Complete your profile first");
 return {db,id:user.id};
}
export async function participate(_:string,form:FormData):Promise<string>{
 const {db,id}=await member();
 const tid=z.uuid().parse(form.get("thread"));
 const action=String(form.get("op"));
 const {data:t}=await db.from("discussion_threads").select("id,title,author_id,status,artifacts(slug)").eq("id",tid).single();
 if(!t)return "Thread unavailable.";
 const artifact=Array.isArray(t.artifacts)?t.artifacts[0]:t.artifacts;
 const href=(artifact?"/artifacts/"+artifact.slug:"")+"/discussions/"+tid;
 const pid=form.get("post");
 const post=pid?(await db.from("discussion_posts").select("id,author_id,body").eq("thread_id",tid).eq("id",z.uuid().parse(pid)).maybeSingle()).data:null;
 if(pid&&!post)return "Reply unavailable.";
 let message="Updated.";
 if(action==="follow"||action==="mute"){
   const {error}=await db.from("thread_preferences").upsert({thread_id:tid,account_id:id,following:action==="follow"});
   if(error)return "Subscription update failed.";
   message=action==="follow"?"Following this discussion.":"This discussion is muted.";
 }else if(action==="report"){
   const reason=z.enum(["Spam","Harassment","Unsafe advice","Other"]).parse(form.get("reason"));
   const {error}=await db.from("community_reports").insert({reporter_id:id,thread_id:tid,target_id:post?.id||tid,reason,details:String(form.get("details")||"").trim().slice(0,800)});
   return error?(error.code==="23505"?"Already reported.":"Report failed."):"Sent privately to moderators.";
 }else{
   if(!post||post.author_id===id||post.body==="[Removed by moderation]")return "Choose another contributor’s reply.";
   if(action==="accept"){
     if(t.author_id!==id||t.status==="closed")return "Only the question author can accept a reply.";
     const accepted=await db.rpc("accept_community_answer",{actor:id,tid,pid:post.id});
     if(!accepted.data)return "Could not accept this reply.";
     await announce(db,{actor:id,kind:"answer",title:t.title,thread:tid,href,key:post.id,recipients:[post.author_id]});
     message="Accepted and marked resolved.";
   }else if(action==="vote"||action==="unvote"){
     const votes=db.from("helpful_votes");
     const {error}=action==="vote"?await votes.upsert({account_id:id,post_id:post.id}):await votes.delete().eq("account_id",id).eq("post_id",post.id);
     if(error)return "Vote failed.";
     message=action==="vote"?"Marked helpful.":"Vote withdrawn.";
   }else return "Unknown action.";
 }
 revalidatePath(href);revalidatePath("/discussions");
 return message;
}
export async function preferences(_:string,form:FormData){
 const {db,id}=await member();
 const enabled=(key:string)=>form.get(key)==="on";
 const {error}=await db.from("community_preferences").upsert({account_id:id,replies:enabled("replies"),mentions:enabled("mentions"),answers:enabled("answers"),messages:enabled("messages"),revisions:enabled("revisions")});
 if(error)return "Could not save preferences.";
 revalidatePath("/notifications");
 return "Email preferences saved.";
}
export async function moderate(form:FormData){
 const {service,user}=await requireOperator();
 const rid=z.uuid().parse(form.get("report"));
 const outcome=z.enum(["dismiss","remove"]).parse(form.get("decision"));
 const {error}=await service.rpc("review_forum_report",{rid,outcome,actor:user.id,note:String(form.get("note")||"").trim().slice(0,500)});
 if(error)throw Error("Could not review this report.");
 revalidatePath("/operator/community");revalidatePath("/discussions");
}
