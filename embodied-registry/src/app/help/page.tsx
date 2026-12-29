import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {SiteHeader} from "@/components/site-header";
import {getSessionClient} from "@/lib/supabase/session";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {helpData} from "@/lib/help-reader";
import {open,activeClaim,verified,reviewed,sessionTime,validConfirmation,threadPath,type Question,type Entry} from "@/lib/help-contract";
import {pageMetadata} from "@/lib/seo";
import {Form,Who,Attempt,Volunteer,SetupForm,Offer,Recap,Confirmation} from "./forms";

export const dynamic="force-dynamic";
export const metadata=pageMetadata("/help","Robotics help queue and reproduced setups","Find open robotics questions, reviewed configurations, independent reproduction attempts and human-led troubleshooting sessions.");
const messages=new Map(Object.entries({profile:"Set a public handle first.",pending:"Sent privately for operator review.",saved:"Saved.",withdrawn:"Withdrawn.",invalid:"Could not save. Check access, evidence links and required fields.",duplicate:"Already recorded or claimed. Refresh to check the current status.",independent:"Only an independent contributor can record a separate attempt. Supply a distinct evidence link.",date:"Choose a future UTC time within 90 days."}));
const href=(id:string)=>"/help?thread="+id;
function Case({t}:{t:Question}){return <Link href={href(t.id)}>{t.title}</Link>}
function Text({entry}:{entry:Entry}){
 return <><p style={{whiteSpace:"pre-wrap"}}>{entry.details.result}</p>{entry.details.evidence&&<a href={entry.details.evidence} rel="nofollow ugc noreferrer">Inspect evidence ↗</a>}</>;
}
export default async function Help({searchParams}:{searchParams:Promise<{thread?:string;notice?:string;q?:string}>}){
 const {thread,notice,q}=await searchParams;
 if(thread!==undefined&&!z.uuid().safeParse(thread).success)notFound();
 const client=await getSessionClient();
 const user=client?(await client.auth.getUser()).data.user:null;
 const db=getServiceSupabaseClient();
 const [{threads,records,hosts,excluded,answers,now},mine]=await Promise.all([helpData(thread),user&&db?db.from("help_entries").select("id,kind,state,thread,parent").eq("member",user.id).neq("state","hidden").order("created_at",{ascending:false}).limit(150):{data:[]}]);
 const me=user?.id,own=mine.data||[];
 const current=thread?threads[0]:null;
 if(thread&&!current)notFound();
 const queue=threads.filter(open).filter(t=>!q||[t.title,t.kind,...t.tags||[]].join(" ").toLowerCase().includes(String(q).toLowerCase())).sort((a,b)=>Number(!a.author_id)-Number(!b.author_id)||a.created_at.localeCompare(b.created_at));
 const experts=records.filter(r=>r.kind==="expert"&&reviewed(r)&&!excluded.has(r.member));
 const events=records.filter(r=>r.kind==="session"&&reviewed(r)).sort((a,b)=>a.details.start.localeCompare(b.details.start));
 const setups=records.filter(r=>r.kind==="setup"&&reviewed(r));
 const claims=records.filter(r=>activeClaim(r,now));
 const accepted=threads.flatMap(t=>{
  const reply=answers.find(a=>a.id===t.accepted_post_id&&a.thread_id===t.id&&a.author_id!==t.author_id);
  if(!reply?.profiles?.handle)return [];
  return [{t,reply,handle:reply.profiles.handle,confirmation:records.find(r=>validConfirmation(t,r))}];
 });
 const credits=accepted.filter(a=>a.confirmation&&a.t.author_id&&!excluded.has(a.t.author_id)&&!excluded.has(a.reply.author_id));
 const reproductions=records.filter(r=>r.kind==="attempt"&&reviewed(r)&&!excluded.has(r.member)&&setups.some(s=>s.id===r.parent&&!excluded.has(s.member)&&s.member!==r.member));
 const focus=accepted.find(a=>a.t.id===thread);
 const login="/login?next="+encodeURIComponent(thread?href(thread):"/help");
 return <><SiteHeader/><main className="kr-doctor-page help-desk">
 <p className="eyebrow">Community · Human review</p>
 <h1>{current?current.title:"Expert help queue"}</h1>
 <p>{current?<><Link href="/help">← All questions</Link> · <Link href={threadPath(current)}>Read the discussion and reply →</Link></>:<>Bring a problem or help someone check one detail. A volunteer is assigned only when they take a case. <Link href="/discussions/new">Ask a question →</Link></>}</p>
 {!current&&<section className="rig-card"><p className="eyebrow">Founding reviewer call</p>
 <h2>Can you debug one LeRobot failure?</h2><p>We’re looking for five practitioners across checkpoint loading, dataset versions, camera mapping, control timing and reproducibility. Share a public example of your work and the area you can review. Take one case at a time and explain what you tested.</p>
 <p>{new Set(experts.map(e=>e.member)).size} / 5 reviewers approved · {credits.length} / 10 member fixes confirmed by the asker</p>
 <p><Link href={user?"#volunteer":login}>{user?"Volunteer to review":"Sign in to volunteer"} →</Link> · <Link href="/validator">Bring a failure →</Link></p>
 <p>Run a public check and choose “Ask about this result”. Include your version, expected behavior and one redacted error. Return to confirm which reply fixed it.</p></section>}
 <nav className="kr-actions"><a href="#setups">Configurations</a><a href="#sessions">Sessions</a><a href="#recognition">Contributors</a></nav>
 {notice&&<p className="kr-panel" role="status">{messages.get(notice)} {notice==="profile"&&<Link href="/settings/profile">Edit profile</Link>}</p>}
 {!user?<p><Link href={login}>Sign in to participate →</Link></p>:<section className="rig-card">
 <p>Contributions are public after publication. Keep credentials and private setup details out. Attendance is shown as a count.</p>
 {own.length>0&&<details><summary>Your submissions and commitments</summary>{own.filter(r=>!thread||!r.thread||r.thread===thread).map(r=><div key={r.id}><p>{r.kind} · {r.state} {r.thread&&<Link href={href(r.thread)}>View case</Link>}</p><Form kind="withdraw" label={"Withdraw "+r.kind} parent={r.id} thread={thread}/></div>)}</details>}
 {!own.some(r=>r.kind==="expert")&&<div id="volunteer"><Volunteer/></div>}
 </section>}
 {current?<section className="rig-card"><h2>Case status · {current.status}</h2><p>{current.author_id?"Member question":"Editorial request · a contributor is invited to check this question."}</p>
 {claims.filter(c=>c.thread===current.id&&open(current)).map(c=><p key={c.id}>Reviewer · <Who entry={c}/> until {new Date(Date.parse(c.created_at)+86400000).toUTCString()}</p>)}
 {me&&hosts.has(me)&&open(current)&&<>
 {!claims.some(c=>c.thread===thread)&&me!==current.author_id&&<Form kind="claim" thread={thread} label="Take this case for 24 hours"/>}<Offer id={current.id}/></>}
 {focus&&<><a href={threadPath(current)+"#post-"+focus.reply.id}>Accepted reply by @{focus.handle} →</a>
 {focus.confirmation?<><h3>Confirmed by the question author</h3><Text entry={focus.confirmation}/></>:me===current.author_id?<Confirmation post={focus.reply.id} id={current.id}/>:<p>Awaiting author confirmation.</p>}</>}
 {me&&<SetupForm id={current.id}/>}
 </section>:<>
 <section className="rig-card"><h2>Open cases · {queue.length}</h2><p>Member questions first, then editorial requests. Oldest first within each group.</p>
 <form action="/help"><label>Filter by topic or tag<input name="q" defaultValue={q} maxLength={80} placeholder="Camera, PushT, ACT…"/></label><button>Filter</button> <Link href="/help">Reset</Link></form>
 {queue.map(t=>{const c=claims.find(e=>e.thread===t.id);return <article key={t.id} className="kr-panel"><p>{t.author_id?"Member question":"Editorial request"} · {t.kind.replaceAll("_"," ")} · {t.created_at.slice(0,10)}</p><h3><Case t={t}/></h3>
 <p>{c?<>Reviewer · <Who entry={c}/></>:"Awaiting a volunteer"}</p><Link href={threadPath(t)}>Read and reply →</Link></article>})}
 {!queue.length&&<p>No open questions match.</p>}
 <h3>Approved reviewers</h3>{experts.map(e=><p key={e.id}><Who entry={e}/> · {e.details.topic} · <a href={e.details.evidence} rel="nofollow ugc">Public work ↗</a></p>)}
 {!experts.length&&<p>No reviewers approved yet. Members can still answer public questions.</p>}</section>
 <section className="rig-card"><h2>Accepted replies</h2>{accepted.map(a=><p key={a.t.id}><Case t={a.t}/> · {a.confirmation?"Author confirmed":"Awaiting confirmation"}</p>)}{!accepted.length&&<p>No accepted replies yet.</p>}</section></>}
 <section className="rig-card" id="setups"><h2>Working configurations</h2>
 <p>Verified here means an operator reviewed a separate contributor’s successful attempt on the same pin and protocol. This is not a safety certification.</p>
 {!setups.length&&<p>No published setups here yet. Open a case to submit a documented result.</p>}
 {setups.map(s=><article key={s.id} className="kr-panel"><p className="eyebrow">{verified(s,records,excluded)?"Verified · independently reproduced":"Reported · no verified reproduction"}</p>
 <h3>{s.details.name}</h3><Who entry={s}/> · <Link href={href(s.thread!)}>View case</Link>
 <p>{s.details.context} · {s.details.hardware} · {s.details.runtime}</p>
 <a href={s.details.policy} rel="nofollow ugc">Pinned policy ↗</a><p>{s.details.protocol}</p><Text entry={s}/>
 {records.filter(r=>r.kind==="attempt"&&r.parent===s.id&&reviewed(r)).map(r=><div key={r.id}><h3>{r.details.outcome} · <Who entry={r}/></h3><p>{r.details.method}</p><Text entry={r}/></div>)}
 <details><summary>Embed evidence badge</summary><code style={{overflowWrap:"anywhere"}}>{"[![KnownRobot evidence](https://knownrobot.com/api/badge?setup="+s.id+")](https://knownrobot.com"+href(s.thread!)+"#setups)"}</code></details>
 {me&&s.member!==me&&!own.some(r=>r.parent===s.id)&&<Attempt setup={s}/>}</article>)}</section>
 <section className="rig-card" id="sessions"><h2>Human-led troubleshooting</h2><p>One hour of public text discussion. Open the thread and refresh for replies. Only approved volunteers can host.</p>
 {!events.length&&<p>No approved sessions yet.</p>}
 {events.map(s=>{
 const t=threads.find(t=>t.id===s.thread)!;
 const phase=sessionTime(s,now);
 const recap=records.find(r=>r.kind==="recap"&&r.parent===s.id&&reviewed(r));
 return <article className="kr-panel" key={s.id}><h3>{s.details.topic}</h3><p>{phase} · {new Date(s.details.start).toUTCString()}</p>
 Host · <Who entry={s}/><p>{s.details.plan}</p>
 <Link href={threadPath(t)}>Open session thread →</Link>
 <p>{records.filter(e=>e.kind==="rsvp"&&e.parent===s.id).length} registered</p>
 {phase!=="Ended"&&<><a href={"/help/calendar?id="+s.id}>Add to calendar</a>
 {me&&me!==s.member&&(own.some(e=>e.parent===s.id)?<p>You’re registered.</p>:<Form kind="rsvp" thread={t.id} parent={s.id} label="Register for this session"/>)}</>}
 {recap?<Text entry={recap}/>:phase==="Ended"&&me===s.member&&<Recap event={s}/>}</article>})}</section>
 <section className="rig-card" id="recognition"><h2>Contributor recognition</h2>
 <p>Credit follows author-confirmed solutions and independently reviewed attempts, including documented failures. Automated activity and excluded accounts do not qualify.</p>
 {credits.map(a=><p key={a.reply.id}><Link href={"/people/"+a.handle}>@{a.handle}</Link> · Confirmed solution · <Case t={a.t}/></p>)}
 {reproductions.map(r=><p key={r.id}><Who entry={r}/> · {r.details.outcome} · <Link href={href(r.thread!)+"#setups"}>Review record →</Link></p>)}
 {!credits.length&&!reproductions.length&&<p>No qualifying contributions yet.</p>}</section>
 </main></>
}
