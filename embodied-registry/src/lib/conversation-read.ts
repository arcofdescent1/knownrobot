import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

const receipt = z.object({ id: z.uuid(), through: z.iso.datetime() });

export async function readConversation(db: SupabaseClient, recipient: string, input: unknown, onRead?: (peer:string)=>void) {
  const parsed = receipt.safeParse(input);
  if (!parsed.success) return false;
  const { id, through } = parsed.data;
  const { data, error } = await db.from("message_conversations")
    .select("requester_id,recipient_id,status").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data || ![data.requester_id, data.recipient_id].includes(recipient)) return false;

  // A message arriving after the page snapshot belongs to the next read.
  const read_at = new Date().toISOString();
  const cutoff = through < read_at ? through : read_at;
  const messages = await db.from("direct_messages").update({ read_at })
    .eq("conversation_id", id).eq("recipient_id", recipient)
    .is("read_at", null).lte("created_at", cutoff).select("id");
  if (messages.error) throw messages.error;
  if (messages.data.length && data.status === "accepted")
    onRead?.(data.requester_id === recipient ? data.recipient_id : data.requester_id);

  // Accept/decline notices can exist even when there is no unread message.
  const notices = await db.from("notifications").update({ read_at })
    .eq("recipient_id", recipient).eq("href", "/messages/" + id)
    .in("event_type", ["message_request", "direct_message"])
    .is("read_at", null).lte("created_at", cutoff).select("id");
  if (notices.error) throw notices.error;
  return Boolean(messages.data.length || notices.data.length);
}
