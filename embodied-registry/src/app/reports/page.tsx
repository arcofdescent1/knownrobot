import {SiteHeader} from "@/components/site-header";
import {ValidatorReport} from "@/components/validator-report";
import {pinnedReport} from "@/lib/pinned-report";
import Link from "next/link";
export const metadata={title:"Pinned diagnostic report",robots:{index:false}};
export default async function Report({searchParams}:{searchParams:Promise<Record<string,string|string[]>>}){
 const params=new URLSearchParams();
 for(const [key,value] of Object.entries(await searchParams))if(typeof value==="string")params.set(key,value);
 const report=await pinnedReport(params).catch(()=>null);
 return <><SiteHeader/><main className="app-page" style={{overflowWrap:"anywhere"}}>
 <p className="eyebrow">Public metadata · read only</p><h1>Pinned diagnostic report</h1>
 {report?<><p>Recomputed with the current validator from the linked revisions. This does not establish runtime or hardware performance.</p><ValidatorReport result={report}/></>:<p>Could not verify the pinned inputs. Check both public URLs and full revision hashes or retry later.</p>}
 <Link href="/validator">Start another check →</Link></main></>
}
