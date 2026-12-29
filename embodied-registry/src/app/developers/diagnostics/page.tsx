import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
import {pageMetadata} from "@/lib/seo";
import {migration} from "@/lib/revision-impact";
import {Local,Revisions} from "./tools";
export const metadata=pageMetadata("/developers/diagnostics","LeRobot configuration diagnostics and revision impact","Compare local LeRobot configurations privately, preview JSON patches and inspect pinned public revisions.");
export default async function Tools({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const {url,before,after}=await searchParams;
 const preset=typeof url==="string"&&typeof before==="string"&&typeof after==="string"?{url,before,after}:migration;
 return <><SiteHeader/><main className="kr-doctor-page" style={{overflowWrap:"anywhere"}}>
 <p className="eyebrow">Developer tools</p><h1>Configuration diagnostics</h1>
 <p>Keep private files local. Use the public inspector for upstream changes.</p>
 <section className="rig-card"><h2>Run offline</h2>
 <a download="knownrobot-doctor.py" href="/knownrobot-doctor.py">Download the Python utility</a>
 <p>Python 3.10 or newer. Review the script first. It reads JSON and installed package versions without network requests, model loading or file changes.</p>
 <pre style={{whiteSpace:"pre-wrap"}}>{`python knownrobot-doctor.py config.json
python knownrobot-doctor.py config.json --reference trusted.json --format patch
python knownrobot-doctor.py config.json --reference trusted.json --format issue
python knownrobot-doctor.py meta/info.json --strict --format json`}</pre>
 <p>Use the same arguments with <code>robot-skill doctor</code> from the current source checkout. Strict mode returns 2 for warnings or differences, 1 for invalid input and 0 otherwise. Review output for sensitive feature names before sharing.</p></section>
 <Local/><Revisions key={JSON.stringify(preset)} preset={preset}/>
 <Link href="/developers/mcp">Use these tools with MCP →</Link></main></>
}
