import Link from "next/link";
import {requireOperator} from "@/lib/operator-session";
import {SiteHeader} from "@/components/site-header";
export const metadata={robots:{index:false}};
export const dynamic="force-dynamic";
type Row={segment:string;tool:string;calls:number;days:number;errors:number;avg_ms:number};
export default async function Adoption(){
 const {service}=await requireOperator();
 const [report,refs]=await Promise.all([
   service.rpc("mcp_adoption"),
   service.from("traffic_counts").select("channel,event,hits").gte("day",new Date(Date.now()-27*86400000).toISOString().slice(0,10)).neq("channel","qa").in("event",["mcp_setup","mcp_contribute"])
 ]);
 const rows:Row[]=report.data?.tools||[];
 const channels=new Map<string,{setup:number;contribute:number}>();
 for(const r of refs.data||[]){
   const entry=channels.get(r.channel)||{setup:0,contribute:0};
   if(r.event==="mcp_setup")entry.setup+=Number(r.hits);else entry.contribute+=Number(r.hits);
   channels.set(r.channel,entry);
 }
 return <><SiteHeader/><main className="app-page"><Link href="/operator/community">Community health</Link>
 <h1>MCP adoption</h1><p>Last 28 UTC dates including today. Counts tool executions since instrumentation began. Protocol negotiation, rejected arguments and rate limits are excluded. Request labels are self-reported. Unmarked automation may appear in client traffic.</p>
 {report.error||!report.data?<p>Tool counts unavailable.</p>:<>
 <h2>Returning installations</h2><p>{report.data.observed?report.data.repeat+" of "+report.data.observed+" opt-in installations succeeded on multiple dates.":"No successful opt-in installations measured yet."} Anonymous clients are excluded from this measure.</p>
 {["client","demo","qa"].map((segment,i)=>{
   const subset=rows.filter(r=>r.segment===segment);
   const calls=subset.reduce((n,r)=>n+r.calls,0),errors=subset.reduce((n,r)=>n+r.errors,0);
   return <section key={segment}><h2>{["External clients","Web demo","Tagged tests"][i]}</h2>
    <p>{calls} calls · {errors} failures {calls>0&&" · "+((calls-errors)/calls*100).toFixed(1)+"% success"}</p>
    <div className="kpi-grid">{subset.map(r=><article className="kpi-card" key={r.tool}><h3>{r.tool}</h3><strong>{r.calls} calls</strong><p>{r.errors} failed · {r.avg_ms} ms mean · {r.days} active dates</p></article>)}</div>
   </section>
 })}</>}
 <h2>Guide referrals</h2><p>Consented clicks to setup or discussion from the demo by landing channel. Clicks alone cannot confirm an installation or a published contribution.</p>
 {refs.error?"Referrals unavailable.":!channels.size?"No recorded referrals.":Array.from(channels,([name,c])=><p key={name}>{name} · {c.setup} setup · {c.contribute} discussion</p>)}
 </main></>
}
