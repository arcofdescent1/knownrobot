import { EditorialUpdate } from "@/components/editorial-update";
import { getFieldNote } from "@/lib/field-notes";
import Link from "next/link";
import { ActionEmptyState } from "@/components/action-empty-state";
import { SiteHeader } from "@/components/site-header";
import { listDiscussionFeed } from "@/lib/community-reader";
import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/discussions", "Robotics artifact discussions — Known Robot", "Troubleshoot robotics setups, compare evidence and request reproductions with or without a registered artifact.");
const kinds = ["compatibility_question", "metadata_correction", "reproduction_request", "evidence_request", "disputed_finding", "maintainer_announcement", "discussion"];
const one = <T,>(value: T | T[] | null | undefined) => Array.isArray(value) ? value[0] : value;
function DiscussionActions({note}:{note?:string}){
  const ask="/discussions/new"+(note?"?note="+note:"");
  return <nav className="discussion-actions" aria-label="Start contributing">
    <Link href={ask}><span>01</span><strong>Ask a question</strong><small>Ask a compatibility question with or without a registered artifact.</small></Link>
    <Link href={ask+(note?"&":"?")+"kind=reproduction_request"}><span>02</span><strong>Request a reproduction</strong><small>Describe what another person could verify.</small></Link>
    <Link href="/discover?evidence=needs-evidence"><span>03</span><strong>Browse artifacts needing evidence</strong><small>Find a record you can improve.</small></Link>
  </nav>;
}

export default async function DiscussionsPage({ searchParams }: { searchParams: Promise<{ kind?: string; view?: string; note?: string }> }) {
  const params = await searchParams;
  const note = params.note ? getFieldNote(params.note) : undefined;
  const kind = kinds.includes(params.kind || "") ? params.kind : undefined;
  let artifactIds: string[] | undefined;
  let signedIn = false;
  if (params.view === "following") {
    const client = await getSessionClient();
    const user = client ? (await client.auth.getUser()).data.user : null;
    signedIn = Boolean(user);
    if (user) {
      const service = getServiceSupabaseClient();
      const follows = service ? await service.from("follows").select("artifact_id").eq("follower_id", user.id).not("artifact_id", "is", null) : null;
      artifactIds = (follows?.data || []).map(item => item.artifact_id).filter((id): id is string => Boolean(id));
    }
  }
  const threads = await listDiscussionFeed({ kind, artifactIds, note:note?.slug });
  return <><SiteHeader /><main className="editorial-page evidence-page discussions-page"><header className="discussion-hero"><p className="eyebrow">Community evidence work</p><h1>{note?.title || "Robotics questions and answers"}</h1><p>Ask about your setup, troubleshoot a failure or share a reproducible result.</p>{note && <Link href={"/field-notes/"+note.slug}>Read the Field Note →</Link>}</header><DiscussionActions note={note?.slug} /><nav className="filter-tabs" aria-label="Discussion filters"><Link href="/discussions">All</Link><Link href="/discussions?view=following">Following</Link>{kinds.slice(0, 6).map(value => <Link key={value} href={`/discussions?kind=${value}`}>{value.replaceAll("_", " ")}</Link>)}</nav>{params.view === "following" && !signedIn ? <aside className="setup-callout"><p><Link href="/login?next=%2Fdiscussions%3Fview%3Dfollowing">Log in</Link> to view discussions on artifacts you follow.</p></aside> : null}<div className="discussion-feed">{threads.map(thread => { const artifact = one(thread.artifacts); const author = one(thread.profiles); const publisher = one(thread.publisher); const replies = one(thread.discussion_posts)?.count || 0; return <article key={thread.id}><div><span className={`status-chip status-${thread.status}`}>{thread.status.replaceAll("_", " ")}</span><span className="discussion-kind">{thread.kind.replaceAll("_", " ")}</span></div><h2><Link href={artifact ? `/artifacts/${artifact.slug}/discussions/${thread.id}` : "/discussions/"+thread.id}>{thread.title}</Link></h2><p>{thread.body.slice(0, 300)}{thread.body.length > 300 ? "…" : ""}</p><EditorialUpdate id={thread.id}/><footer>{artifact ? <Link href={`/artifacts/${artifact.slug}`}>{artifact.title}</Link> : <span>Community</span>}<span>{replies} {replies === 1 ? "reply" : "replies"}</span><span>{author?.display_name || author?.handle || publisher?.display_name || publisher?.handle || "Contributor"}</span><span>{new Date(thread.updated_at).toLocaleDateString("en-US")}</span></footer></article>; })}</div>{!threads.length ? <ActionEmptyState title="No discussions here yet" description="Describe one issue you want to solve." actionHref={note?"/discussions/new?note="+note.slug:"/discussions/new"} actionLabel="Ask a question"/> : null}</main></>;
}
