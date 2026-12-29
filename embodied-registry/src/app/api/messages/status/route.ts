import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { inboxChannel } from "@/lib/inbox-live";
import { pulse } from "@/lib/chat-status";

const empty=(status:number)=>new Response(null,{status});
export async function POST(req:Request){
  if(req.headers.get("sec-fetch-site")!=="same-origin" ||
     req.headers.get("content-type")!=="application/json")return empty(403);
  if(Number(req.headers.get("content-length"))>512)return empty(413);
  const parsed=pulse.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return empty(400);
  const session=await getSessionClient();
  const user=(await session?.auth.getUser())?.data.user;
  if(!user?.email_confirmed_at)return empty(401);
  const db=getServiceSupabaseClient();
  if(!db)return empty(503);
  const {thread,tab,seq,kind}=parsed.data;
  const query=db.from("message_conversations").select("id,requester_id,recipient_id")
    .eq("status","accepted").or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("updated_at",{ascending:false}).limit(100);
  const [threads,blocks]=await Promise.all([
    thread?query.eq("id",thread):query,
    db.from("account_blocks").select("blocker_id,blocked_id")
      .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`)
  ]);
  if(threads.error||blocks.error)return empty(503);
  const blocked=new Set(blocks.data.map(b=>b.blocker_id===user.id?b.blocked_id:b.blocker_id));
  await db.realtime.setAuth();
  const results=await Promise.all(threads.data.map(async row=>{
    const peer=row.requester_id===user.id?row.recipient_id:row.requester_id;
    if(blocked.has(peer))return true;
    const result=await inboxChannel(db,peer).httpSend("activity",{thread:row.id,tab,seq,kind},{timeout:2500});
    return result.success;
  }));
  return empty(results.every(Boolean)?204:503);
}
