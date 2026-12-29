import {EmailSettings} from "@/components/participation";
import { RepositoryWatches } from "@/components/repository-watches";
import { getSessionClient } from "@/lib/supabase/session";
import { redirect } from "next/navigation";
import {noticeLink} from "@/lib/forum-text";
import Link from "next/link";
import { ActionEmptyState } from "@/components/action-empty-state";
import { SiteHeader } from "@/components/site-header";
import { AccountNav } from "@/components/account-nav";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { markAllNotificationsRead, markNotificationRead } from "@/app/collaboration-actions";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/notifications", "Notifications — Known Robot", "Updates from artifacts, discussions, and collections you follow.", { index: false });
export const dynamic="force-dynamic";
export default async function NotificationsPage({searchParams}:PageProps<"/notifications">) {
  const query=await searchParams;
  const client=await getSessionClient();
  const user=(await client?.auth.getUser())?.data.user;
  if(!user?.email_confirmed_at){
    const params=new URLSearchParams();
    for(const key of ["repository","pin"]) if(typeof query[key]==="string") params.set(key,query[key]);
    redirect("/login?next="+encodeURIComponent("/notifications?"+params));
  }
   const service=getServiceSupabaseClient(); if(!service)throw new Error("Notification service unavailable."); const result=await service.from("notifications").select("id,title,body,href,resource_key,read_at,created_at").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(100); if(result.error)throw result.error; const prefs=await service.from("community_preferences").select("replies,mentions,answers,messages,revisions").eq("account_id",user.id).maybeSingle();
 const profile=await service.from("profiles").select("id").eq("id",user.id).maybeSingle();
 const unread=result.data.filter(item=>!item.read_at).length; return <><SiteHeader/><main className="app-page"><AccountNav/><header className="app-heading"><div><p className="eyebrow">Notification center</p><h1>Updates</h1><p>Evidence, compatibility, discussion, collection, and coordination activity.</p></div>{unread?<form action={markAllNotificationsRead}><button>Mark activity read</button></form>:null}</header>{profile.data?<EmailSettings values={prefs.data||{}}/>:<Link href="/settings/profile?next=%2Fnotifications">Complete your profile for community email</Link>}<RepositoryWatches account={user.id} query={query}/><div className="notification-feed">{result.data.map(item=><article key={item.id} className={item.read_at?"notification-card read":"notification-card unread"}><div><h2><Link href={noticeLink(item.href,item.resource_key)}>{item.title}</Link></h2><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString("en-US")}</small></div>{!item.read_at?<form action={markNotificationRead}><input type="hidden" name="notification_id" value={item.id}/><button>Mark read</button></form>:null}</article>)}</div>{!result.data.length?<ActionEmptyState title="Choose what should keep you informed" description="Follow an artifact or collection and KnownRobot will bring new evidence, corrections, and discussion activity here." actionHref="/discover" actionLabel="Find something to follow"/>:null}</main></>; }
