import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
import {Doctor} from "@/components/robot-doctor";
import {checks,type Issue} from "@/lib/doctor";
import {pageMetadata} from "@/lib/seo";
export const metadata=pageMetadata("/robot-doctor","Robot Doctor · Troubleshoot LeRobot errors","Check LeRobot camera keys, action shapes, dataset versions and padding errors locally. Get a practical diagnostic step and a worked example.");
export default async function Page({searchParams}:{searchParams:Promise<{issue?:string}>}){
 const {issue}=await searchParams;
 return <><SiteHeader/><main className="kr-doctor-page"><p className="eyebrow">LeRobot troubleshooting</p>
 <h1>Robot Doctor</h1><p>Paste the last error line or describe what failed. Get a check you can do offline without moving your robot.</p>
 <Doctor initial={typeof issue==="string"&&Object.hasOwn(checks,issue)?issue as Issue:undefined}/><Link href="/developers/diagnostics">Run local diagnostics or compare configurations →</Link></main></>;
}
