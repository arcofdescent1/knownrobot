import {redirect} from "next/navigation";
import {requireIdentity} from "@/lib/supabase/session";
import {authorization,base,clientId,db,digest,expiry,generate,permissions,selected} from "@/lib/mcp-auth";
export const metadata={robots:{index:false},referrer:"no-referrer" as const};
async function decide(query:string,form:FormData){
 "use server";
 const parsed=authorization(new URLSearchParams(query));
 if(!parsed)throw Error("Invalid request");
 const {user}=await requireIdentity();
 const destination=new URL(parsed.callback);
 destination.searchParams.set("state",parsed.state);
 destination.searchParams.set("iss",base);
 const scopes=selected(form).filter(s=>parsed.requested.includes(s));
 if(form.get("decision")==="allow"&&scopes.length){
   if(scopes.includes("evidence:draft")&&!scopes.includes("checks:read"))scopes.splice(scopes.indexOf("evidence:draft"),1);
   if(!scopes.length){destination.searchParams.set("error","access_denied");redirect(destination.href)}
   const code=generate();
   const {error}=await db().from("mcp_grants").insert({account_id:user.id,scopes,label:(destination.protocol==="https:"?"Hosted OAuth · ":"Local OAuth · ")+destination.host,digest:digest(code),challenge:parsed.challenge,client:clientId(parsed.callback),callback:parsed.callback,expires:expiry(180)});
   if(error)throw Error("Unable to authorize client.");
   destination.searchParams.set("code",code);
 }else destination.searchParams.set("error","access_denied");
 redirect(destination.href);
}
export default async function Authorize({searchParams}:{searchParams:Promise<Record<string,string|string[]>>}){
 const q=new URLSearchParams();
 for(const [k,v] of Object.entries(await searchParams))for(const item of Array.isArray(v)?v:[v])q.append(k,item);
 const request=authorization(q);
 if(!request)return <main className="app-page"><h1>Invalid authorization request</h1><p>Restart sign-in from a supported MCP client.</p></main>;
 const {user}=await requireIdentity("/oauth/authorize?"+q);
 return <main className="app-page"><h1>Connect an MCP client</h1>
 <p>Signed in as {user.email}. Only continue if you started this connection. Check the destination below before sharing access.</p>
 <p>Callback <code>{request.callback}</code></p>
 <form className="identity-form" action={decide.bind(null,q.toString())}>
 <p>Choose permissions. This client can renew them automatically for up to 30 days. Revoke access anytime in MCP settings. Publishing always requires a separate browser review. Drafts also require reading saved checks. Choosing nothing denies access.</p>
 {request.requested.map(s=><label key={s}><input type="checkbox" name="permission" value={s}/>{permissions[s as keyof typeof permissions]}</label>)}
 <button name="decision" value="deny">Deny</button><button name="decision" value="allow">Allow selected access</button></form></main>
}
