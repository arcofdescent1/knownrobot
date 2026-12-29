import "server-only";
import {forumText} from "./forum-text";
import {signalInboxes} from "./inbox-live";
import {after} from "next/server";
import {getServiceSupabaseClient} from "./supabase/server";
import {deliverCommunityMail} from "./community-mail";
type DB=NonNullable<ReturnType<typeof getServiceSupabaseClient>>;
export function scheduleMail(){after(async()=>{await deliverCommunityMail().catch(()=>false);});}
export async function announce(db:DB, args:{actor:string;thread:string;key:string;href:string;body?:string;recipients?:Array<string|null>;kind:"question"|"reply"|"answer"|"status";title:string}){
 const {actor,thread,key,href,body,kind,title}=args;
 const {handles}=forumText(body||"");
 const [prefs,blocks,mentions]=await Promise.all([
   db.from("thread_preferences").select("account_id,following").eq("thread_id",thread),
   db.from("account_blocks").select("*").or("blocker_id.eq."+actor+",blocked_id.eq."+actor),
   handles.length?db.from("profiles").select("id").in("handle",handles):{data:[]}
 ]);
 if(blocks.error||prefs.error)return;
 const skip=new Set([actor,...(blocks.data||[]).flatMap(b=>[b.blocker_id,b.blocked_id]),...(prefs.data||[]).filter(p=>!p.following).map(p=>p.account_id)]);
 const named=new Set((mentions.data||[]).map(p=>p.id));
 const recipients=new Set([...(args.recipients||[]),...named,...(prefs.data||[]).filter(p=>p.following).map(p=>p.account_id)]);
 const rows=[...recipients].filter(id=>id&&!skip.has(id)).map(recipient_id=>{
   const mention=named.has(recipient_id);
   const prefix=mention?"Mention":kind==="answer"?"Answer accepted":kind==="status"?"Status changed":"Reply";
   return {recipient_id,actor_id:actor,event_type:kind==="status"||kind==="answer"?"collaboration_status":"discussion_reply",
     resource_key:(mention?"mention:":kind+":")+key,title:(prefix+": "+title).slice(0,200),href:href.split("#")[0],
     body:mention?"A contributor mentioned you in a public discussion.":"Open the discussion for the latest update."};
 });
 if(rows.length){
   const result=await db.from("notifications").upsert(rows,{onConflict:"recipient_id,event_type,resource_key",ignoreDuplicates:true});
   if(!result.error){scheduleMail();signalInboxes(db,...rows.map(r=>r.recipient_id!))}
 }
}
