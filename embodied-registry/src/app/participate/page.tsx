import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = pageMetadata("/participate", "Contribute robotics evidence — Known Robot", "Bring a real SO-100 or SO-101 policy transfer attempt. Share a check, document a blocker or request a reproduction.");

export default function ParticipatePage(){
 return <><SiteHeader/><main className="kr-doctor-page">
 <p className="eyebrow">Community contributions</p><h1>Help verify one detail</h1><Link href="/help">Volunteer for the expert queue or record a reproduction →</Link>
 <p>Start with a public file or a result you can reproduce. A missing setting is worth documenting.</p>
 <div className="kr-panel"><h2>Review an open question</h2><p>Compare a camera key or trace a command rate. Cite the filename and revision you inspected.</p><Link href="/discussions">Find a question →</Link></div>
 <div className="kr-panel"><h2>Document a blocker</h2><p>Share what you expected, what you observed and what you could not check. Separate a blocked attempt from a failed trial.</p><Link href="/discussions/new">Start a discussion →</Link></div>
 <div className="kr-panel"><h2>Submit evaluation evidence</h2><p>Include the public URL, immutable revision, author, license and evaluation conditions.</p><a href="https://github.com/arcofdescent1/knownrobot/issues/new?template=public-evaluation-artifact.yml">Submit on GitHub ↗</a></div>
 <p>Public posts are visible to everyone. Remove credentials, private links and device identifiers.</p>
 </main></>;
}
