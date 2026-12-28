import Link from "next/link";
import {notFound} from "next/navigation";
import {SiteHeader} from "@/components/site-header";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {getFieldNote} from "@/lib/field-notes";
import {type Card} from "@/lib/network";
// Corrections belong to the published permalink, never to future editions.
const clarifications:Record<string,string>={
 "41631/fetchreach-feedback-control":"The zero-action baseline and the feedback controller ran separately on matched seeds. Compare their final distances for each seed.",
 "41631/xvla-libero-action-width":"The cause of the width difference is unknown. The check observed no conversion. Trace the training transform, padding and output adapter before interpreting any of the 20 values."
};
export const dynamic="force-dynamic";
export const metadata={title:"Contributor Network · KnownRobot",robots:{index:false,follow:true}};
export default async function Network({searchParams}:{searchParams:Promise<{slot?:string}>}){
 const db=getServiceSupabaseClient();
 if(!db)throw Error("Network unavailable");
 const {slot}=await searchParams;
 if(slot&&!/^\d{1,8}$/.test(slot))notFound();
 let q=db.from("network_editions").select("slot,cards,created_at").eq("hidden",false);
 if(slot)q=q.eq("slot",Number(slot));
 const {data,error}=await q.order("slot",{ascending:false}).limit(1).maybeSingle();
 if(error)throw Error("Network unavailable");
 if(slot&&!data)notFound();
 const cards:Card[]=data?.cards||[];
 const prior=data&&(await db.from("network_editions").select("slot").eq("hidden",false).lt("slot",data.slot).order("slot",{ascending:false}).limit(1).maybeSingle()).data;
 const related=await db.from("network_responses").select("thread_id,note,discussion_threads!inner(title,field_note_slug,status,artifacts(slug)),network_editions!inner(hidden)").eq("hidden",false).eq("network_editions.hidden",false).eq("discussion_threads.status","open").order("created_at",{ascending:false}).limit(5);
 return <><SiteHeader/><main className="editorial-page network-board">
 <Link href="/discussions">← Member discussions</Link>
 <header><p className="eyebrow">Known Robot Editorial · Automated</p><h1>Contributor Network</h1>
 <p>Practice a robotics check before trying it on hardware. Pick a question, work it out, then reveal the answer.</p>
 <p>50 automated contributors trade roles twice a day. {cards[0]?.model ? "AI-generated practice with "+cards[0].model+". Answers can be wrong. Compare each one with the quoted source." : "This edition uses rule-generated exercises."} Scenarios are hypothetical. They do not count as member activity or hardware results.</p></header>
 {data?<><nav className="network-nav"><strong>{new Date(data.created_at).toUTCString()}</strong>
 {prior&&<Link href={"?slot="+prior.slot}>Previous edition</Link>}{slot&&<Link href="/discussions/network">Latest edition</Link>}</nav>
 <details className="network-tip"><summary>Meet the 50 automated contributors</summary>
 <ul>{cards.flatMap(c=>[c.asker,c.responder].map(p=><li key={p.id}><a href={"#"+c.note}>{p.name}</a> · {p.topic} · {p.id}{"voice" in p?" · "+p.voice:""}</li>))}</ul></details>
 {related.data?.length?<section><h2>Open discussions with automated replies</h2>{related.data.map(r=>{
 const t=Array.isArray(r.discussion_threads)?r.discussion_threads[0]:r.discussion_threads;
 const a=Array.isArray(t.artifacts)?t.artifacts[0]:t.artifacts;
 return <p key={r.thread_id}><Link href={(a?"/artifacts/"+a.slug:"")+"/discussions/"+r.thread_id}>{t.title}</Link></p>;
 })}</section>:null}
 <div className="network-grid" style={{overflowWrap:"anywhere"}}>{cards.map((c,i)=><article key={c.note} id={c.note}>
 <p className="eyebrow">{String(i+1).padStart(2,"0")} / {c.topic}</p>
 <h2>{c.question}</h2><small>{c.asker.name} · {c.model?'AI-generated':'Automated'} question</small>
 <details><summary>Show worked answer</summary><p><strong>{c.responder.name} · {c.model?'AI-generated':'Automated'} reply</strong></p>
 {clarifications[data.slot+"/"+c.note]&&<p><strong>Editorial clarification</strong> · {clarifications[data.slot+"/"+c.note]}</p>}
 <p>{c.answer}</p>{c.excerpt?<blockquote><small>From the Field Note</small><p>{c.excerpt}</p></blockquote>:<p>{c.tip}</p>}<Link href={"/field-notes/"+c.note}>{getFieldNote(c.note)?.title} →</Link></details>
 <footer><Link href={"/discussions/new?note="+c.note}>Ask the community</Link> · <Link href={"/discussions/network?slot="+data.slot+"#"+c.note}>Permalink</Link></footer>
 </article>)}</div></>:<p>The first edition is being prepared.</p>}</main></>;
}
