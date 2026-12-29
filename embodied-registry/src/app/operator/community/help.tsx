import Link from "next/link";
import {requireOperator} from "@/lib/operator-session";
import {activeClaim,open,validConfirmation,verified,reviewed} from "@/lib/help-contract";
import {selection,helpData} from "@/lib/help-reader";
import type {Entry} from "@/lib/help-contract";
import {moderateHelp} from "@/app/help/actions";
export async function HelpReview(){
 const {user,service}=await requireOperator();
 const {data,error}=await service.from("help_entries").select(selection).neq("state","hidden").neq("kind","rsvp").order("state").order("created_at",{ascending:false}).limit(200);
 if(error)return <p>Community review unavailable.</p>;
 const rows=data as unknown as Entry[];
 const {threads,records,excluded,answers,now}=await helpData();
 const members=threads.filter(t=>t.author_id&&!excluded.has(t.author_id));
 const confirmed=members.filter(t=>records.some(r=>validConfirmation(t,r))&&answers.some(a=>a.thread_id===t.id&&a.id===t.accepted_post_id&&a.author_id&&a.author_id!==t.author_id&&!excluded.has(a.author_id)));
 const claims=records.filter(r=>activeClaim(r,now)&&!excluded.has(r.member));
 const independentlyVerified=records.filter(r=>r.kind==="setup"&&verified(r,records,excluded));
 const sessionsWithRecaps=records.filter(r=>r.kind==="recap"&&reviewed(r)&&!excluded.has(r.member));

 const contributors=new Map<string,Set<string>>();
 for(const item of [...members.map(t=>({member:t.author_id,created_at:t.created_at})),...records.filter(r=>r.kind!=="expert"&&r.kind!=="rsvp"&&!excluded.has(r.member))]){
  if(!item.member||Date.parse(item.created_at)<now-28*86400000)continue;
  const dates=contributors.get(item.member)||new Set<string>();
  dates.add(new Date(item.created_at).toISOString().slice(0,10));
  contributors.set(item.member,dates);
 }
 const parents=rows.filter(r=>r.parent).map(r=>r.parent!);
 const originals=parents.length?(await service.from("help_entries").select("id,member,details").in("id",parents)).data||[]:[];

 return <details className="rig-card"><summary>Help queue review · {rows.filter(r=>r.state==="pending").length} pending</summary>
 <h3>Human outcomes</h3>
 <p>Approved reviewers · {new Set(records.filter(r=>r.kind==="expert"&&reviewed(r)&&!excluded.has(r.member)).map(r=>r.member)).size} / 5 · Confirmed solutions · {confirmed.length} / 10</p>
 {members.map(t=><p key={t.id}><Link href={"/help?thread="+t.id}>{t.title}</Link> · {confirmed.includes(t)?"Author confirmed":t.accepted_post_id?"Accepted, check confirmation":claims.some(r=>r.thread===t.id)?"Claimed":"Needs triage"}</p>)}
 <p>Current public records. Excludes automated activity and excluded accounts. Member cases omit editorial requests. Recaps are host reports, not attendance verification.</p>
 <p>Last 28 days · {[...contributors.values()].filter(days=>days.size>=2).length} of {contributors.size} participating accounts contributed on multiple UTC dates. Counts public member questions and published help actions, excluding applications and RSVPs.</p>
 <ul><li>Open member cases: {members.filter(open).length}</li>
 <li>Open member cases with a reviewer: {members.filter(t=>open(t)&&claims.some(r=>r.thread===t.id)).length}</li>
 <li>Author-confirmed member solutions: {confirmed.length}</li>
 <li>Independently reproduced setups: {independentlyVerified.length}</li>
 <li>Published session recaps: {sessionsWithRecaps.length}</li></ul>
 <p>Verify expertise against linked work, confirm hosts and times, inspect original evidence and check independence, matching pins, conditions and denominators. Reject unsupported claims and redact private information by requesting a new submission. A different operator must review your contributions.</p>
 {rows.map(r=><article className="kr-panel" key={r.id}>
 <h3>{r.kind} · {r.state} · @{r.profiles?.handle}</h3>
 {r.thread&&<Link href={"/help?thread="+r.thread}>Inspect case and source record →</Link>}
 {r.parent&&<p>Original · {originals.find(x=>x.id===r.parent)?.details.name||originals.find(x=>x.id===r.parent)?.details.topic||"Unavailable"} · {originals.find(x=>x.id===r.parent)?.details.policy}</p>}
 {Object.entries(r.details).map(([k,v])=><p key={k}>{k} · {["policy","evidence"].includes(k)?<a href={v} rel="noreferrer">{v}</a>:v}</p>)}
 <form action={moderateHelp}><input type="hidden" name="entry" value={r.id}/>
 {r.state==="pending"&&user.id!==r.member&&(!r.parent||originals.some(x=>x.id===r.parent&&x.member!==user.id))&&<><label><input type="checkbox" name="checked" value="yes" required style={{width:"auto"}}/> I checked the evidence, eligibility and disclosure.</label><button name="decision" value="publish">Approve for publication</button></>}
 <button name="decision" value="hide" formNoValidate>Hide or decline</button></form></article>)}</details>
}
