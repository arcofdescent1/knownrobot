import Link from "next/link";
import {recommend,type Workspace} from "@/lib/my-robot";
export function RobotSummary({workspace:w}:{workspace?:Workspace}){
 const robot=w?.robots.find(r=>r.id===w.active);
 const env=w?.environments.find(x=>x.id===robot?.environment);
 const top=robot?recommend(robot,env)[0]:undefined;
 return <section className="kr-panel"><p className="eyebrow">My Robot · Private</p>
 {robot?<><h2>{robot.name}</h2><p>{robot.family} · {robot.context} · {robot.cameras.length} camera {robot.cameras.length===1?"input":"inputs"} · {env?.name||"No saved runtime selected"}</p>
 {top?<p>Closest curated candidate · <strong>{top.p.title}</strong> · {top.differences} {top.differences===1?"difference":"differences"} · {top.reviews} to review. Metadata only.</p>:<p>Check a public policy against this setup.</p>}</>:<p>{w?"Save your hardware and runtime to find relevant policies on every visit.":"Robot profiles unavailable."}</p>}
 <Link href="/my-robot">{robot?"Review policies and edit setup →":"Open My Robot →"}</Link></section>
}
