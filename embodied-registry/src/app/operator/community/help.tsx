import Link from "next/link";
import {requireOperator} from "@/lib/operator-session";
import {selection} from "@/lib/help-reader";
import type {Entry} from "@/lib/help-contract";
import {moderateHelp} from "@/app/help/actions";
export async function HelpReview(){
 const {user,service}=await requireOperator();
 const {data,error}=await service.from("help_entries").select(selection).neq("state","hidden").neq("kind","rsvp").order("state").order("created_at",{ascending:false}).limit(200);
 if(error)return <p>Community review unavailable.</p>;
 const rows=data as unknown as Entry[];
 const parents=rows.filter(r=>r.parent).map(r=>r.parent!);
 const originals=parents.length?(await service.from("help_entries").select("id,member,details").in("id",parents)).data||[]:[];

 return <details className="rig-card"><summary>Help queue review · {rows.filter(r=>r.state==="pending").length} pending</summary>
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
