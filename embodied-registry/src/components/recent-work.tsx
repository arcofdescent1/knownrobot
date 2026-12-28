import Link from "next/link";
import { fieldNotes } from "@/lib/field-notes";
import { listDiscussionFeed } from "@/lib/community-reader";
import styles from "./recent-work.module.css";

export async function RecentWork(){
  const threads=await listDiscussionFeed({}).catch(()=>[]);
  const items=[
    ...fieldNotes.map(note=>({date:note.datePublished,title:note.title,href:"/field-notes/"+note.slug,label:(note.label||"Field Note")+" · "+(note.byline||"Known Robot")})),
    ...threads.map(t=>{
      const artifact=Array.isArray(t.artifacts)?t.artifacts[0]:t.artifacts;
      return {date:t.updated_at.slice(0,10),title:t.title,label:"Discussion · "+t.status.replaceAll("_"," "),
        href:(artifact?"/artifacts/"+artifact.slug:"")+"/discussions/"+t.id};
    })
  ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
  return <section className="home-section" aria-labelledby="recent-heading">
    <div className="home-section-heading"><div><p className="eyebrow">From the community and editorial team</p>
    <h2 id="recent-heading">Recent activity</h2></div><Link className="primary-link" href="/discussions/new">Ask a question →</Link></div>
    <div className={styles.list}>{items.map(item=><Link key={item.href} href={item.href}>
      <time dateTime={item.date}>{item.date}</time><span><small>{item.label}</small><strong>{item.title}</strong></span><b aria-hidden="true">↗</b></Link>)}</div>
    <Link href="/discussions">Browse discussions →</Link>
  </section>;
}
