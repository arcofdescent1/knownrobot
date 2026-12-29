import "server-only";
import {noticeLink} from "./forum-text";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
const site="https://knownrobot.com";
const topics={revisions:"Watched repository updated",messages:"Private coordination update",mentions:"You were mentioned",answers:"An answer was accepted",replies:"New discussion reply"};
export async function deliverCommunityMail(){
 const key=process.env.RESEND_API_KEY;
 const db=getServiceSupabaseClient();
 if(!key||!db)return false;
 const {data:jobs,error}=await db.rpc("claim_community_mail");
 if(error)return false;
 for(const job of jobs||[]){
  const mark=async(state:string)=>{await db.from("community_mail").update({state}).eq("notice_id",job.notice_id)};
  const {data:n,error:err}=await db.from("notifications").select("recipient_id,actor_id,href,resource_key").eq("id",job.notice_id).maybeSingle();
  if(err)continue;
  const revision=job.category==="revisions";
  if(!n || (revision?n.href!=="/notifications":!/^\/(messages|artifacts|discussions)\//.test(n.href))){await mark("skipped");continue}
  const pref=await db.from("community_preferences").select("*").eq("account_id",n.recipient_id).maybeSingle();
  if(pref.error)continue;
  if(!pref.data?.[job.category]){await mark("skipped");continue}
  if(n.actor_id){
   const blocks=await db.from("account_blocks").select("blocked_id").or("and(blocker_id.eq."+n.recipient_id+",blocked_id.eq."+n.actor_id+"),and(blocker_id.eq."+n.actor_id+",blocked_id.eq."+n.recipient_id+")");
   if(blocks.error)continue;
   if(blocks.data?.length){await mark("skipped");continue}
  }
  let detail="";
  if(revision){
    const match=/^revision:([0-9a-f-]{36}):([0-9a-f]{40,64})$/.exec(n.resource_key);
    if(!match){await mark("skipped");continue}
    const watch=await db.from("repository_watches").select("source_url,head").eq("account_id",n.recipient_id).eq("id",match[1]).eq("head",match[2]).eq("unread",true).maybeSingle();
    if(watch.error)continue;
    if(!watch.data){await mark("skipped");continue}
    detail="\n\n"+watch.data.source_url+"\nNew revision "+watch.data.head;
  }else if(!n.href.startsWith("/messages/")){
    const sub=await db.from("thread_preferences").select("following").eq("account_id",n.recipient_id).eq("thread_id",n.href.split("/").pop()).maybeSingle();
    if(sub.error)continue;
    if(sub.data?.following===false){await mark("skipped");continue}
  }
  const {data:{user},error:lookup}=await db.auth.admin.getUserById(n.recipient_id);
  if(lookup)continue;
  if(!user?.email_confirmed_at||!user.email){await mark("skipped");continue}
  const unsubscribe=site+"/notifications/unsubscribe/"+pref.data.unsubscribe_id;
  const subject=!n.actor_id && n.resource_key.startsWith("delivery-test:")?"Community email delivery test":topics[job.category as keyof typeof topics];
  const response=await fetch("https://api.resend.com/emails",{method:"POST",signal:AbortSignal.timeout(5000),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"notice-"+job.notice_id},
    body:JSON.stringify({from:"Known Robot <notifications@knownrobot.com>",to:[user.email],subject:subject+" · Known Robot",
      text:subject+detail+"\n\nOpen the update on KnownRobot\n"+site+noticeLink(n.href,n.resource_key)+"\n\nYou requested community notifications. Manage them at "+site+"/notifications or unsubscribe at "+unsubscribe,
      headers:{"List-Unsubscribe":"<"+unsubscribe+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}})}).catch(()=>null);
  if(response?.ok)await mark("sent");
  await new Promise(resolve=>setTimeout(resolve,600));
 }
 return true;
}
