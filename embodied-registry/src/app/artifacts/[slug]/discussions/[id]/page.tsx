import {RichText,ForumFiles} from "@/components/forum-content";
import {SavePost} from "@/components/participation";
import "@/app/discussions/forum.css";
import {Vote} from "@/components/forum-vote";
import {branches,boards,boardKey} from "@/lib/forum";
import {scores} from "@/lib/forum-reader";
import type {ReactNode} from "react";
import {NetworkResponse} from "@/components/network-response";
import {ReplyDraft} from "@/components/reply-draft";
import { getFieldNote } from "@/lib/field-notes";
import { EditorialUpdate } from "@/components/editorial-update";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {Actions} from "@/components/participation";
import {ArtifactCard,Embedded,Evidence} from "@/components/forum-evidence";
import {DoctorCard} from "@/components/forum-robot";
import {issueFor} from "@/lib/forum-robot";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { DiscussionReplyForm, DiscussionStatusForm, MessageRequestForm } from "@/components/community-forms";
import { readDiscussionThread } from "@/lib/community-reader";
import { getSessionClient } from "@/lib/supabase/session";
import { pageMetadata } from "@/lib/seo";
import { ActionEmptyState } from "@/components/action-empty-state";

export const dynamic = "force-dynamic";
const one = <T,>(value: T | T[] | null): T | null => Array.isArray(value) ? value[0] || null : value;
export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params; const result = await readDiscussionThread(id); if (!result) return {};
  return pageMetadata(`/artifacts/${slug}/discussions/${id}`, `${result.thread.title} — Known Robot discussion`, result.thread.body.slice(0, 155));
}
export default async function ThreadPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  return <ThreadContent {...await params}/>;
}
async function ThreadContent({slug,id}:{slug:string;id:string}) { const result = (await readDiscussionThread(id)) ?? notFound();
  const artifact = one(result.thread.artifacts as { summary:string;artifact_type:string;source_repository:string; slug: string; title: string } | null); if (artifact ? artifact.slug !== slug : !!slug) notFound();
  const note = result.thread.field_note_slug ? getFieldNote(result.thread.field_note_slug) : undefined;
  const path = (slug ? "/artifacts/"+slug : "")+"/discussions/"+id;
  const login = "/login?next="+encodeURIComponent(path+"#reply-to-discussion");
  const author = one(result.thread.profiles as { handle: string; display_name: string } | Array<{ handle: string; display_name: string }> | null);
  const publisher = one(result.thread.publisher as { handle: string; display_name: string } | Array<{ handle: string; display_name: string }> | null);
  const session = await getSessionClient(); const user = session ? (await session.auth.getUser()).data.user : null;
  const needsHandle=user && !(await session?.from("profiles").select("handle").eq("id",user.id).maybeSingle())?.data?.handle;
  const db=getServiceSupabaseClient();
  const posts=result.posts;
  const [sub,votes]=await Promise.all([
    user?db?.from("thread_preferences").select("following").eq("account_id",user.id).eq("thread_id",id).maybeSingle():null,
    posts.length?db?.from("helpful_votes").select("post_id,account_id").in("post_id",posts.map(p=>p.id)):null
  ]);
  const joined=user&&(user.id===result.thread.author_id||posts.some(post=>post.author_id===user.id));
  const following=sub?.data?.following??!!joined;
  const accepted=posts.find(p=>p.id===result.thread.accepted_post_id);
  const saved=user?await db?.from("forum_bookmarks").select("target").eq("account_id",user.id).eq("thread_id",id):null;
  const bookmarks=new Set(saved?.data?.map(s=>s.target));
  const ratings=await scores([id],user?.id);
  const tree=branches(posts);
  function renderReplies(parent:string,depth=0):ReactNode{
   return (tree.get(parent)||[]).map(post=>{
      const person = one(post.profiles as { handle: string; display_name: string } | Array<{ handle: string; display_name: string }> | null);
      const helpful=(votes?.data||[]).filter(v=>v.post_id===post.id);
      return <li key={post.id} id={`post-${post.id}`} className={depth>4?"kf-deep":undefined}>
        <details open><summary>{person?.display_name||person?.handle||"Contributor"} · {new Date(post.created_at).toLocaleDateString("en-US")} {tree.has(post.id)&&" · "+tree.get(post.id)?.length+" replies"}</summary>
        {post.body!=="[Removed by moderation]"&&<Vote thread={id} post={post.id} signed={!!user} own={user?.id===post.author_id} initial={ratings[post.id]}/>}
        {post.parent_id ? <p className="reply-context">Replying to <a href={`#post-${post.parent_id}`}>an earlier contribution</a></p> : null}
        {accepted?.id===post.id&&<strong>✓ Accepted answer</strong>}
        <RichText body={post.body}/><Embedded body={post.body}/><ForumFiles files={post.files} id={post.id} reply/>
        {user&&<SavePost thread={id} post={post.id} saved={bookmarks.has(post.id)}/>}<p>— {person?.handle ? <Link href={`/people/${person.handle}`}>{person.display_name || person.handle}</Link> : "contributor"}, {new Date(post.created_at).toLocaleString("en-US")}</p>
        {user&&!needsHandle&&post.author_id!==user.id&&post.body!=="[Removed by moderation]"?<><Actions thread={id} post={post.id} voted={helpful.some(v=>v.account_id===user.id)} count={helpful.length} accept={user.id===result.thread.author_id && accepted?.id!==post.id && result.thread.status!=="closed"}/>
        {person?.handle && artifact && <Link href={"/messages?person="+person.handle}>Check shared work with @{person.handle}</Link>}</>:<small>{helpful.length} helpful votes</small>}
        {user && !needsHandle && result.thread.status !== "closed" ? <details><summary>Reply to this contribution</summary><DiscussionReplyForm threadId={id} parentId={post.id} /></details> : null}
        {tree.has(post.id)&&<ol className="kf-nested">{renderReplies(post.id,depth+1)}</ol>}</details>
      </li>;
       });
  }
  const board=boardKey(result.thread.board)||"general";
  return <><SiteHeader /><main className="editorial-page evidence-page kf-thread">
    <Link href={"/discussions?board="+board}>{boards[board][0]}</Link>
    <Vote thread={id} initial={ratings[id]} signed={!!user} own={!!user&&user.id===result.thread.author_id}/>
    <p className="eyebrow">{result.thread.kind.replaceAll("_", " ")} · {result.thread.status.replace("_", " ")}</p>
    <h1>{result.thread.title}</h1><p>{artifact ? <Link href={`/artifacts/${slug}?tab=discussions`}>← All {artifact.title} discussions</Link> : <Link href="/discussions">← All discussions</Link>}{note && <> · <Link href={"/field-notes/"+note.slug}>{note.title}</Link></>}</p>
    <article className="discussion-root"><RichText body={result.thread.body}/><ForumFiles files={result.thread.files} id={id}/>
    {user&&<SavePost thread={id} saved={bookmarks.has(id)}/>}{result.thread.desired_outcome ? <aside className="boundary-note"><strong>Desired outcome:</strong> {result.thread.desired_outcome}</aside> : null}<p>Started by {author?.handle ? <Link href={`/people/${author.handle}`}>{author.display_name || author.handle}</Link> : publisher?.display_name || publisher?.handle || "contributor"} on {new Date(result.thread.created_at).toLocaleString("en-US")}</p></article>
    {artifact&&<ArtifactCard item={artifact}/>}
    <Embedded body={result.thread.body}/>
    {result.thread.status!=="closed"&&<DoctorCard issue={issueFor(result.thread.title+" "+result.thread.body)}/>}
    <p>{result.thread.tags?.map((tag:string)=><Link key={tag} href={"/discussions?tag="+encodeURIComponent(tag)}>#{tag} </Link>)}</p>
    {user&&!needsHandle?<><Actions thread={id} following={following} report={user.id!==result.thread.author_id}/><Link href="/notifications#email">Choose email alerts</Link></>:<Link href={needsHandle?"/settings/profile?next="+encodeURIComponent(path):"/login?next="+encodeURIComponent(path)}>{needsHandle?"Complete profile":"Sign in"} to follow or report</Link>}
    {accepted&&<section className="boundary-note"><strong>Accepted by the question author</strong><RichText body={accepted.body}/><a href={"#post-"+accepted.id}>See original reply</a><p>Acceptance is a community recommendation. Hardware results require separate evidence.</p></section>}
    {result.thread.status!=="closed"&&<section className="kr-panel"><h2>Get a second pair of eyes</h2><Link href={"/help?thread="+id}>{accepted?"View or confirm the accepted solution":"Expert help and troubleshooting sessions"} →</Link> · <Link href={"/help?thread="+id+"#setups"}>Reproduction records</Link></section>}
    {result.thread.status!=="closed"&&<Evidence id={id} viewer={user?.id}/>}
    <EditorialUpdate id={id}/>{result.thread.status==="open"&&!accepted&&<NetworkResponse id={id}/>}<section><h2>Public contributions</h2><ol className="discussion-posts">{renderReplies("")}</ol>{!result.posts.length ? <ActionEmptyState compact title="Add the first useful response" description="Share a source, clarify the setup, or turn this question into a concrete next step for the artifact." actionHref={user && result.thread.status !== "closed" ? "#reply-to-discussion" : login} actionLabel={user && result.thread.status !== "closed" ? "Write a response" : "Sign in to respond"}/> : null}<div id="reply-to-discussion"> {result.thread.status==="closed"?<p>This discussion is closed.</p>:user&&!needsHandle?<DiscussionReplyForm threadId={id}/>:<section className="identity-form compact-form"><ReplyDraft threadId={id} path={path} ready={false} needsHandle={!!needsHandle}/></section>}</div></section>
    {user ? <section id="request-status"><h2>Request status</h2><p>The requester or a verified artifact maintainer can update this lifecycle. History remains public.</p><DiscussionStatusForm threadId={id} current={result.thread.status} />{artifact && author?.handle && result.thread.author_id !== user.id ? <><h3>Coordinate privately</h3><p>Private coordination requires this contributor to accept. Conclusions and evidence should return to the public thread.</p><MessageRequestForm artifactId={result.thread.artifact_id} recipientHandle={author.handle} /></> : null}</section> : null}
    <section><h2>Status history</h2>{result.history.map(item => { const person = one(item.profiles as { handle: string; display_name: string } | Array<{ handle: string; display_name: string }> | null); return <p key={item.id}><strong>{item.from_status || "created"} → {item.to_status}</strong> by {person?.display_name || person?.handle || "contributor"}{item.note ? ` — ${item.note}` : ""}</p>; })}{!result.history.length ? <ActionEmptyState compact title="Keep the request moving" description="The first status update records whether this request is being investigated, answered, or resolved." actionHref={user ? "#request-status" : login} actionLabel={user ? "Update request status" : "Sign in to participate"}/> : null}</section>
  </main></>;
}

