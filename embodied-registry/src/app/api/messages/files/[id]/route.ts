import { attachments, objectKey } from "@/lib/dm-file";
import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";

export async function GET(request: Request, { params }: {params: Promise<{id:string}>}) {
  const { id } = await params;
  const missing = () => new Response(null,{status:404,headers:{"Cache-Control":"private, no-store"}});
  if (!z.uuid().safeParse(id).success || request.headers.get("sec-fetch-site")==="cross-site") return missing();
  const session = await getSessionClient();
  const user = (await session?.auth.getUser())?.data.user;
  const db = getServiceSupabaseClient();
  if (!user?.email_confirmed_at || !db) return missing();
  const {data:m} = await db.from("direct_messages")
    .select("sender_id,recipient_id,attachment_name,attachment_type,attachment_bytes,extra_files,message_conversations!inner(status)")
    .eq("id",id).eq("message_conversations.status","accepted")
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).maybeSingle();
  if (!m?.attachment_name) return missing();
  const part = new URL(request.url).searchParams.get("part") ?? "0";
  if (!/^[0-4]$/.test(part)) return missing();
  const file = attachments(m)[Number(part)];
  if (!file) return missing();
  const peer = m.sender_id === user.id ? m.recipient_id : m.sender_id;
  const blocks = await db.from("account_blocks").select("blocker_id")
    .or(`and(blocker_id.eq.${user.id},blocked_id.eq.${peer}),and(blocker_id.eq.${peer},blocked_id.eq.${user.id})`).limit(1);
  if (blocks.error || blocks.data.length) return missing();
  const {data} = await db.storage.from("dm-private").download(objectKey(id,Number(part)));
  if (!data) return missing();
  const preview = new URL(request.url).searchParams.has("preview") &&
    ["image/png","image/jpeg","image/webp"].includes(file.type);
  return new Response(data,{headers:{
    "Content-Type":preview ? file.type : "application/octet-stream",
    "Content-Disposition":`${preview?"inline":"attachment"}; filename="${file.name}"`,
    "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
    "Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":"default-src 'none'; sandbox"
  }});
}
