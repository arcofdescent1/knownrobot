import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { messageChange, patch } from "@/lib/dm-actions";
import { attachments, objectKey } from "@/lib/dm-file";
import { signalInboxes } from "@/lib/inbox-live";

export async function POST(req:Request) {
  const fail=(status:number)=>new Response(null,{status});
  if(req.headers.get("sec-fetch-site")!=="same-origin" || req.headers.get("content-type")!=="application/json") return fail(403);
  if(Number(req.headers.get("content-length"))>16384) return fail(413);
  const input=messageChange.safeParse(await req.json().catch(()=>null));
  if(!input.success) return fail(400);
  const session=await getSessionClient();
  const user=(await session?.auth.getUser())?.data.user;
  const db=getServiceSupabaseClient();
  if(!user?.email_confirmed_at||!db) return fail(403);
  const {id,action}=input.data;
  const {data:m}=await db.from("direct_messages")
    .select("conversation_id,sender_id,recipient_id,attachment_name,attachment_bytes,attachment_type,extra_files,message_conversations!inner(status)")
    .eq("id",id).is("deleted_at",null).eq("message_conversations.status","accepted")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).maybeSingle();
  if(!m) return fail(404);
  const own=m.sender_id===user.id;
  const now=new Date().toISOString();
  const values=patch(input.data,own,now);
  if(!values) return fail(403);
  const peer=own?m.recipient_id:m.sender_id;
  const blocks=await db.from("account_blocks").select("blocker_id")
    .or(`and(blocker_id.eq.${user.id},blocked_id.eq.${peer}),and(blocker_id.eq.${peer},blocked_id.eq.${user.id})`).limit(1);
  if(blocks.error||blocks.data.length) return fail(403);
  const result=await db.from("direct_messages").update(values).eq("id",id)
    .eq(own?"sender_id":"recipient_id",user.id).is("deleted_at",null).select("id").maybeSingle();
  if(!result.data) return fail(409);
  if(action==="delete"){
    await db.from("direct_messages").update({read_at:now}).eq("id",id).is("read_at",null);
    await db.from("notifications").update({read_at:now}).eq("recipient_id",peer)
      .eq("resource_key",id).eq("event_type","direct_message").is("read_at",null);
    const keys=attachments(m).map((_,i)=>objectKey(id,i));
    if(keys.length){
      const removed=await db.storage.from("dm-private").remove(keys);
      if(removed.error) console.warn("Private message file cleanup failed",id);
    }
  }
  await db.from("message_conversations").update({updated_at:new Date().toISOString()}).eq("id",m.conversation_id);
  signalInboxes(db,user.id,peer);
  return new Response(null,{status:204});
}
