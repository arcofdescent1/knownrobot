import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";

export type ViewerShell = { id: string; email: string; handle: string | null; displayName: string | null; avatar: string; photo?:string|null; inboxVersion?: string; unreadMessages: number; unreadNotifications: number };
export async function readViewerShell(): Promise<ViewerShell | null> {
  const client = await getSessionClient();
  if (!client) return null;
  const { data: { user } } = await client.auth.getUser();
  if (!user?.email_confirmed_at) return null;
  const service = getServiceSupabaseClient();
  if (!service) return { id: user.id, email: user.email || "", handle: null, displayName: null, avatar: (user.email?.[0] || "K").toUpperCase(), unreadMessages: 0, unreadNotifications: 0 };
  const [watches, profile, messages, notifications, latest, lastRead] = await Promise.all([
    service.from("repository_watches").select("id",{count:"exact",head:true}).eq("account_id",user.id).eq("unread",true),
    service.from("profiles").select("handle,display_name,avatar_url").eq("id", user.id).maybeSingle(),
    service.from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
    service.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null).not("event_type", "in", "(message_request,direct_message)"),
    service.from("message_conversations").select("id,updated_at,status")
      .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`).order("updated_at",{ascending:false}).limit(1).maybeSingle(),
    service.from("direct_messages").select("read_at").eq("sender_id",user.id)
      .not("read_at","is",null).order("read_at",{ascending:false}).limit(1).maybeSingle(),
  ]);
  const name = String(profile.data?.display_name || profile.data?.handle || user.email || "KnownRobot user");
  const initials = name.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase();
  return { id: user.id, email: user.email || "", handle: profile.data?.handle || null, displayName: profile.data?.display_name || null, inboxVersion:latest.data ? [latest.data.id,latest.data.updated_at,latest.data.status,lastRead.data?.read_at].join(":") : "", photo:profile.data?.avatar_url, avatar: initials || "KR", unreadMessages: messages.count || 0, unreadNotifications: (notifications.count || 0)+(watches.count || 0) };
}
