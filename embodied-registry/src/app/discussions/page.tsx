import {SavePost} from "@/components/participation";
import {ForumFiles} from "@/components/forum-content";
import "./forum.css";
import {ArtifactCard} from "@/components/forum-evidence";
import {Vote} from "@/components/forum-vote";
import {scores} from "@/lib/forum-reader";
import {boardKey,boards,rank} from "@/lib/forum";
import {Flame,Clock,ChartNoAxesColumn,MessageCircleQuestion,MessagesSquare,Search,SquarePen,Radio,Settings2,Bot,Camera,Wrench,Layers} from "lucide-react";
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
export default async function DiscussionsPage({ searchParams }: { searchParams: Promise<{ board?:string;sort?:string;page?:string;kind?: string; view?: string; note?: string; q?:string;tag?:string;status?:string }> }) {
  const params = await searchParams;
  const note = params.note ? getFieldNote(params.note) : undefined;
  const kind = kinds.includes(params.kind || "") ? params.kind : undefined;
  let artifactIds: string[] | undefined;
  const search=typeof params.q==="string"?params.q.trim().slice(0,100):"";
  const tag=typeof params.tag==="string" && /^[a-z0-9][a-z0-9.-]{0,23}$/.test(params.tag)?params.tag:undefined;
  const status=params.status==="resolved"||params.status==="open"?params.status:undefined;
  let subscribed:string[]|undefined;
  const client=await getSessionClient();
  const user=client?(await client.auth.getUser()).data.user:null;
  const db=getServiceSupabaseClient();
  const bookmarks=user?await db?.from("forum_bookmarks").select("target,thread_id,post_id").eq("account_id",user.id).order("created_at",{ascending:false}):null;
  const saved=bookmarks?.data||[];
  if(params.view==="saved")subscribed=[...new Set(saved.map(r=>r.thread_id))];
  if(params.view==="subscriptions"){
    const subs=user?await db?.from("thread_preferences").select("thread_id").eq("account_id",user.id).eq("following",true):null;
    subscribed=(subs?.data||[]).map(r=>r.thread_id);
  }
  if(params.view==="following"){
    const follows=user?await db?.from("follows").select("artifact_id").eq("follower_id",user.id).not("artifact_id","is",null):null;
    artifactIds=(follows?.data||[]).map(r=>r.artifact_id);
  }
  const board=boardKey(params.board);
  const sort=["top","new"].includes(params.sort||"")?params.sort!:"hot";
  const view=params.view;
  const feed=await listDiscussionFeed({board,kind,artifactIds,note:note?.slug,search,tag,status,subscribed});
  const votes=await scores(feed.map(t=>t.id),user?.id);
  const now=new Date().getTime();
  function weight(t:typeof feed[number]){return rank(sort,votes[t.id]?.score||0,one(t.discussion_posts)?.count||0,t.created_at,now)}
  const threads=feed.filter(t=>view!=="unanswered"||(t.status==="open"&&!one(t.discussion_posts)?.count))
    .sort((a,b)=>weight(b)-weight(a)||b.created_at.localeCompare(a.created_at)||a.id.localeCompare(b.id));
  const page=Math.max(1,Math.min(Number.parseInt(params.page||"1")||1,Math.ceil(threads.length/20)));
  const filters={board,sort,view,kind,status,tag,q:search,note:note?.slug};
  function href(overrides:Record<string,string>){
    const q=new URLSearchParams();
    for(const [key,value] of Object.entries({...filters,...overrides}))if(value)q.set(key,value);
    return "/discussions?"+q;
  }
  const ask="/discussions/new?"+new URLSearchParams({...(board?{board}:{}),...(note?{note:note.slug}:{})});
  const icons=[Radio,Bot,Settings2,Wrench,Camera];
  return <><SiteHeader/><main className="kr-forum">
   <header><div><small>KNOWNROBOT / COMMUNITY</small><h1>{note?.title||(board?boards[board][0]:"Robotics community")}</h1>
   <p>{board?boards[board][1]:"Ask a question, compare setups or share what worked."}</p></div>
   <Link className="kf-ask" href={ask}><SquarePen/> New discussion</Link></header>
   <div className="kf-layout">
   <nav aria-label="Community boards"><strong>Boards</strong>
   <Link aria-current={!board?"page":undefined} href="/discussions"><Layers/>All discussions</Link>
   {Object.entries(boards).map(([k,[label]],i)=>{const Icon=icons[i];return <Link key={k} aria-current={board===k?"page":undefined} href={"/discussions?board="+k}><Icon/>{label}</Link>})}
   <strong>Your activity</strong>
   <Link href="/discussions?view=saved">Saved posts</Link>
   <Link href={href({view:"subscriptions"})}>My subscriptions</Link>
   <Link href={href({view:"following"})}>Followed artifacts</Link>
   <Link href="/contributions">My contributions</Link>
   </nav>
   <section aria-label="Discussion feed">
   <form action="/discussions" className="kf-search">
    {Object.entries({board,sort,view,note:note?.slug}).map(([name,value])=>value&&<input key={name} type="hidden" name={name} value={value}/>)}
    <div><input aria-label="Search discussions" type="search" name="q" maxLength={100} defaultValue={search} placeholder="Search questions and replies"/><button aria-label="Search"><Search/></button></div>
    <details open={!!(tag||kind||status)}><summary>Filter by topic, tag or status</summary>
    <select aria-label="Topic" name="kind" defaultValue={kind}><option value="">All topics</option>{kinds.map(k=><option key={k} value={k}>{k.replaceAll("_"," ")}</option>)}</select>
    <input aria-label="Tag" name="tag" defaultValue={tag} placeholder="Tag, e.g. so-101" maxLength={24}/>
    <select aria-label="Status" name="status" defaultValue={status}><option value="">All statuses</option><option value="open">Open</option><option value="resolved">Resolved</option></select><button>Apply</button></details>
   </form>
   <div className="kf-sort">{([["hot","Hot",Flame],["new","New",Clock],["top","Top",ChartNoAxesColumn],["unanswered","Unanswered",MessageCircleQuestion]] as const).map(([k,label,Icon])=><Link key={k} aria-current={(view==="unanswered"?view:sort)===k?"page":undefined} href={href(k==="unanswered"?{view:k}:{sort:k,view:view==="unanswered"?"":view||""})}><Icon/>{label}</Link>)}</div>
   {(search||tag||status||kind||view||note)&&<p>{view?.replaceAll("_"," ")} {search&&"“"+search+"”"} <Link href={board?"/discussions?board="+board:"/discussions"}>Clear filters</Link></p>}
   {note&&<Link href={"/field-notes/"+note.slug}>Read the Field Note</Link>}
   {threads.slice((page-1)*20,page*20).map(t=>{
    const artifact=one(t.artifacts),author=one(t.profiles),publisher=one(t.publisher);
    const url=(artifact?"/artifacts/"+artifact.slug:"")+"/discussions/"+t.id;
    const count=one(t.discussion_posts)?.count||0;
    return <article key={t.id} className="kf-card">
     <div><Link href={"/discussions?board="+t.board}>{boards[boardKey(t.board)||"general"][0]}</Link> · {author?.display_name||author?.handle||publisher?.display_name||publisher?.handle||"Contributor"} · {new Date(t.created_at).toLocaleDateString("en-US")}</div>
     <h2><Link href={url}>{t.title}</Link></h2>
     <small>{t.kind.replaceAll("_"," ")} · {t.status.replaceAll("_"," ")} {t.accepted_post_id&&" · Accepted answer"}</small>
     <p>{t.body.slice(0,260)}{t.body.length>260?"…":""}</p>
     {t.tags?.map((v:string)=><Link key={v} href={href({tag:v})}>#{v} </Link>)}
     {artifact&&<ArtifactCard item={artifact}/>}
     <ForumFiles id={t.id} files={t.files?.slice(0,1)}/>
     {view==="saved"&&saved.filter(s=>s.thread_id===t.id&&s.post_id).map((s,i)=><Link key={s.target} href={url+"#post-"+s.target}>Saved reply {i+1} ↗ </Link>)}
     <EditorialUpdate id={t.id}/>
     <footer>{user&&<SavePost thread={t.id} saved={saved.some(s=>s.target===t.id)}/>}<Vote thread={t.id} initial={votes[t.id]} own={!!user&&user.id===t.author_id} signed={!!user}/><Link href={url}><MessagesSquare/>{count} {count===1?"reply":"replies"}</Link>{artifact&&<Link href={"/artifacts/"+artifact.slug}>{artifact.title}</Link>}</footer>
    </article>
   })}
   {!user&&(view==="saved"||view==="subscriptions"||view==="following")?<Link href={"/login?next="+encodeURIComponent(href({}))}>Log in to see your feed</Link>:!threads.length&&<ActionEmptyState title="No discussions found" description="Clear the filters or start a discussion." actionHref={ask} actionLabel="Ask a question"/>}
   <div className="kf-sort">{page>1&&<Link href={href({page:String(page-1)})}>Previous</Link>}{page*20<threads.length&&<Link href={href({page:String(page+1)})}>Next</Link>}</div>
   </section>
   <aside><strong>Get a useful answer</strong><p>Include your robot, software versions, expected behavior and the exact error. Remove secrets from logs.</p>
   <Link href={ask}>Ask a compatibility question</Link>
   <Link href="/help">Expert help and sessions</Link>
   <Link href={ask+"&kind=reproduction_request"}>Request a reproduction</Link>
   <Link href="/discover?evidence=needs-evidence">Browse artifacts needing evidence</Link>
   <Link href="/people">Find contributors</Link>
   <strong>Community rules</strong><p>Be specific and respectful. Cite sources, label simulations and report unsafe or misleading advice.</p>
   <Link href="/discussions/network">Automated practice questions</Link></aside>
   </div></main></>;
}
