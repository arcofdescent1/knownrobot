import {RobotSummary} from "@/components/robot-summary";
import {readRobots} from "@/lib/robot-reader";
import Link from "next/link";
import { ActionEmptyState } from "@/components/action-empty-state";
import { SiteHeader } from "@/components/site-header";
import { AccountNav } from "@/components/account-nav";
import { ActivationChecklist } from "@/components/activation-checklist";
import { readActivationJourney } from "@/lib/activation-reader";
import { requireIdentity } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/dashboard", "Dashboard — Known Robot", "Your KnownRobot contributor dashboard.", { index: false });
export const dynamic = "force-dynamic";
export default async function DashboardPage() {
  const { user, client } = await requireIdentity(); const service = getServiceSupabaseClient(); if (!service) throw new Error("Account service unavailable.");
  await client.rpc("record_account_workspace_activity");
  const [profile, artifacts, contributions, collections, notifications, pending, unread, activation, robots] = await Promise.all([
    service.from("profiles").select("handle,display_name").eq("id", user.id).maybeSingle(),
    service.from("artifacts").select("id,slug,title,artifact_type,updated_at").or(`owner_profile_id.eq.${user.id},imported_by.eq.${user.id}`).order("updated_at", { ascending: false }).limit(5),
    service.from("artifact_contributions").select("id,kind,summary,created_at,artifacts(slug,title)").eq("contributor_profile_id", user.id).order("created_at", { ascending: false }).limit(5),
    service.from("collections").select("id,slug,title,updated_at").or(`owner_profile_id.eq.${user.id},created_by.eq.${user.id}`).order("updated_at", { ascending: false }).limit(5),
    service.from("notifications").select("id,title,body,href,created_at").eq("recipient_id", user.id).is("read_at", null).order("created_at", { ascending: false }).limit(5),
    service.from("message_conversations").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).eq("status", "pending"),
    service.from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
    readActivationJourney(service, user.id),readRobots(client,user.id),
  ]);
  const attention = (notifications.data?.length || 0) + (pending.count || 0) + (unread.count || 0);
  return <><SiteHeader/><main className="app-page"><AccountNav/><header className="app-heading"><div><p className="eyebrow">Contributor dashboard</p><h1>Welcome back{profile.data?.display_name ? `, ${profile.data.display_name}` : ""}.</h1><p>Continue useful work across the robotics artifacts and evidence you care about.</p></div><Link className="primary-link" href="/artifacts/import">Import an artifact</Link></header>
    <RobotSummary workspace={robots?.workspace}/>
    <section className="kr-panel"><h2>Technical digest</h2>
 <p>Save an active robot for a weekly in-app summary and alerts when the curated catalog adds a pin for its family and environment. The first scan sets your baseline.</p>
 <p>Watch either repository in a saved policy and dataset comparison. Daily scans check each watched head against the other saved pin across your 20 latest checks. Alerts flag matches that become mismatches. Missing data and failed scans cannot establish compatibility.</p>
 <Link href="/notifications">Read updates and manage watches →</Link> · <Link href="/help">Review open questions →</Link></section>
 <p><Link href="/validator/checks">Saved validator checks</Link></p>
    <ActivationChecklist journey={activation}/>
    <section className="metric-grid"><Link href="/messages"><strong>{unread.count || 0}</strong><span>Unread messages</span></Link><Link href="/messages"><strong>{pending.count || 0}</strong><span>Pending requests</span></Link><Link href="/notifications"><strong>{notifications.data?.length || 0}</strong><span>Unread updates</span></Link><div><strong>{attention}</strong><span>Items needing attention</span></div></section>
    <div className="dashboard-grid"><section><div className="section-heading"><h2>Needs your attention</h2><Link href="/notifications">View all</Link></div>{notifications.data?.map(item=><article className="compact-card" key={item.id}><h3><Link href={item.href}>{item.title}</Link></h3><p>{item.body}</p><small>{new Date(item.created_at).toLocaleString("en-US")}</small></article>)}{!notifications.data?.length ? <ActionEmptyState compact title="You are caught up" description="Follow useful artifacts to make future evidence and corrections appear here." actionHref="/discover" actionLabel="Find an artifact"/> : null}</section>
    <section><div className="section-heading"><h2>Your artifacts</h2><Link href="/artifacts">Browse</Link></div>{artifacts.data?.map(item=><article className="compact-card" key={item.id}><h3><Link href={`/artifacts/${item.slug}`}>{item.title}</Link></h3><p>{item.artifact_type}</p></article>)}{!artifacts.data?.length ? <ActionEmptyState compact title="Start your artifact workspace" description="Import or claim one artifact to keep its provenance, evidence, and discussion close at hand." actionHref="/artifacts/import" actionLabel="Import an artifact"/> : null}</section>
    <section><div className="section-heading"><h2>Recent contributions</h2><Link href="/discussions">Join a discussion</Link></div>{contributions.data?.map(item=>{const artifact=Array.isArray(item.artifacts)?item.artifacts[0]:item.artifacts;return <article className="compact-card" key={item.id}><h3>{item.kind.replaceAll("_"," ")}</h3><p>{artifact?.slug?<Link href={`/artifacts/${artifact.slug}`}>{artifact.title}</Link>:"Artifact"} — {item.summary}</p></article>})}{!contributions.data?.length ? <ActionEmptyState compact title="Make your first contribution visible" description="Answer a focused evidence question or add a correction so other practitioners can reuse what you know." actionHref="/discussions" actionLabel="Join a discussion"/> : null}</section>
    <section><div className="section-heading"><h2>Your collections</h2><Link href="/collections/new">Create</Link></div>{collections.data?.map(item=><article className="compact-card" key={item.id}><h3><Link href={`/collections/${item.slug}`}>{item.title}</Link></h3></article>)}{!collections.data?.length ? <ActionEmptyState compact title="Create a reusable research path" description="Collect related artifacts around a question you or your team expect to revisit." actionHref="/collections/new" actionLabel="Create a collection"/> : null}</section></div></main></>;
}
