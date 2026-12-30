import Link from "next/link";
import {Box,FlaskConical} from "lucide-react";
import {helpData} from "@/lib/help-reader";
import {reviewed,validConfirmation,verified} from "@/lib/help-contract";
import {Attempt,SetupForm,Confirmation,Who} from "@/app/help/forms";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {embeddedReport,solutionVerified} from "@/lib/forum-robot";
import {ReportCard} from "./forum-robot";

export function Embedded({body}:{body:string}){
 const query=embeddedReport(body);
 return query?<ReportCard query={query}/>:null;
}
export function ArtifactCard({item}:{item:{title:string;slug:string;summary:string;artifact_type:string;source_repository:string}}){
 return <details className="kf-robot"><summary><Box size={18}/> {item.title} · {item.artifact_type}</summary>
 <p>{item.summary}</p><p>{item.source_repository}</p>
 <Link href={"/artifacts/"+item.slug}>Inspect artifact</Link> · <Link href={"/artifacts/"+item.slug+"/discussions"}>Related threads</Link> · <Link href={"/discussions/new?artifact="+item.slug}>Ask about this artifact</Link></details>
}
export async function Evidence({id,viewer}:{id:string;viewer?:string}){
 const data=await helpData(id).catch(()=>null);
 if(!data)return <Link href={"/help?thread="+id}>Check solution evidence</Link>;
 const {threads,records,answers,excluded}=data;
 const t=threads[0];
 if(!t)return null;
 const answer=answers.find(a=>a.id===t.accepted_post_id);
 const confirmation=records.find(e=>validConfirmation(t,e));
 const setups=records.filter(e=>e.kind==="setup"&&reviewed(e)&&e.thread===id);
 const proof=answer&&setups.find(s=>solutionVerified(t,answer.author_id,s,records,excluded));
 const mine=viewer?await getServiceSupabaseClient()?.from("help_entries").select("kind,parent,state").eq("member",viewer).eq("thread",id).neq("state","hidden"):null;
 return <section className="kf-robot kf-proof" id="solution-evidence">
 <h2><FlaskConical/> Solution evidence</h2>
 {answer&&<><a href={"#post-"+answer.id}>{proof?"Verified solution · independently reproduced":confirmation?"Author confirmed · awaiting independent verification":"Accepted · awaiting author confirmation"}</a>
 {confirmation?<p>{confirmation.details.result}</p>:viewer===t.author_id&&<Confirmation id={id} post={answer.id}/>}</>}
 <p>Verification requires author confirmation and a reviewed, independent reproduction of the accepted answer’s pinned setup. It does not certify hardware safety.</p>
 {setups.map(s=><article key={s.id}><strong>{verified(s,records,excluded)?"Independently reproduced":"Reviewed setup"} · {s.details.name}</strong> · <Who entry={s}/>
 <p>{s.details.context} · {s.details.hardware} · {s.details.runtime}</p>
 <p>{s.details.protocol}</p><p>{s.details.result}</p>
 <a href={s.details.policy} rel="nofollow ugc">Policy revision</a> · <a href={s.details.evidence} rel="nofollow ugc">Setup evidence</a>
 {records.filter(r=>r.kind==="attempt"&&reviewed(r)&&r.parent===s.id&&r.member!==s.member).map(r=><div key={r.id}><strong>{r.details.outcome}</strong> · <Who entry={r}/>
 <p>{r.details.method}</p><p>{r.details.result}</p><a href={r.details.evidence} rel="nofollow ugc">Attempt evidence</a></div>)}
 {viewer&&viewer!==s.member&&!mine?.data?.some(m=>m.parent===s.id)&&<Attempt setup={s}/>}</article>)}
 {mine?.data?.some(m=>m.state==="pending")&&<p>Your evidence is pending operator review.</p>}
 {viewer?<SetupForm id={id} solution={answer?.author_id===viewer?answer.id:undefined}/>:<Link href={"/login?next="+encodeURIComponent("/help?thread="+id)}>Sign in to contribute evidence</Link>}
 <Link href={"/help?thread="+id+"#setups"}>View records and review status</Link>
 </section>
}
