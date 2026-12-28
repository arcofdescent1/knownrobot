import Link from "next/link";
import {requireIdentity} from "@/lib/supabase/session";
import {db,permissions,expiry} from "@/lib/mcp-auth";
import {AccountNav} from "@/components/account-nav";
import {SiteHeader} from "@/components/site-header";
import {Create} from "./create";
import {manage} from "./actions";
export const metadata={robots:{index:false},referrer:"no-referrer" as const};
export default async function Access({searchParams}:{searchParams:Promise<{draft?:string;result?:string}>}){
 const q=await searchParams;
 const {user}=await requireIdentity("/settings/mcp"+(q.draft?"?draft="+encodeURIComponent(q.draft):""));
 const service=db();
 const [keys,drafts,profile]=await Promise.all([
  service.from("mcp_grants").select("id,label,scopes,expires,renew_until").eq("account_id",user.id).or("expires.gt."+expiry(0)+",renew_until.gt."+expiry(0)).order("created_at",{ascending:false}),
  service.from("mcp_drafts").select("id,title,body").eq("account_id",user.id).order("created_at",{ascending:false}),
  service.from("profiles").select("handle").eq("id",user.id).maybeSingle()
 ]);
 if(keys.error||drafts.error||profile.error)throw Error("Unable to load MCP settings");
 return <><SiteHeader/><main className="app-page" style={{overflowWrap:"anywhere"}}><AccountNav/>
 <h1>MCP access</h1><p><Link href="/developers/mcp#account">Setup guide</Link> · <Link href="/validator/checks">Saved checks</Link> · <Link href="/notifications">Repository alerts</Link></p>
 {q.result&&<p role="status">{q.result==="revoke"?"Access revoked.":q.result==="discard"?"Draft discarded.":"Could not complete the action. Review your profile, draft and hourly posting limit."}</p>}
 <h2>Review evidence</h2>
 {q.draft&&!drafts.data.some(r=>r.id===q.draft)&&<p>This draft is unavailable.</p>}
 {!drafts.data.length&&<p>No private drafts waiting for review.</p>}
 {drafts.data.map(r=><details key={r.id} open={q.draft===r.id}><summary>{r.title}</summary>
 <h3>{r.title}</h3><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontFamily:"inherit"}}>{r.body}</pre>
 {profile.data?.handle?<form className="identity-form" action={manage}>
 <input type="hidden" name="id" value={r.id}/>
 <label><input type="checkbox" name="reviewed" value="yes" required/>I reviewed this exact text, confirmed it contains no private information and approve posting it publicly as @{profile.data.handle}.</label>
 <button name="decision" value="approve">Approve and publish discussion</button></form>:<Link href="/settings/profile?next=%2Fsettings%2Fmcp">Choose a public handle to publish</Link>}
 <form className="identity-form" action={manage}><input type="hidden" name="id" value={r.id}/><button name="decision" value="discard">Discard private draft</button></form>
 </details>)}
 <h2>Active connections</h2>
 {!keys.data.length&&<p>No active access grants.</p>}
 {keys.data.map(k=><form key={k.id} className="identity-form" action={manage}><strong>{k.label}</strong>
 <p>{k.scopes.join(" · ")} · {k.renew_until?"Renewable until":"Expires"} {(k.renew_until||k.expires).slice(0,16).replace("T"," ")} UTC</p>
 <input type="hidden" name="id" value={k.id}/><button name="decision" value="revoke">Revoke access</button></form>)}
 <h2>Personal access token</h2>
 <p>Grant only what your client needs. Revoking access leaves your checks, watches and drafts in your account.</p>
 <Create permissions={permissions}/></main></>
}
