import "server-only";
import {createHash,randomBytes} from "node:crypto";
import {getServiceSupabaseClient} from "./supabase/server";

export const base="https://knownrobot.com";
export const resource=base+"/mcp/account";
export const permissions={
 "checks:read":"Read your saved checks",
 "checks:save":"Save a new pinned comparison",
 "watches:read":"Read watched repositories and revision alerts",
 "watches:write":"Subscribe, acknowledge alerts and unsubscribe",
 "evidence:draft":"Prepare a private contribution from a saved check"
};
export const scopes=Object.keys(permissions);
export type Grant={account_id:string;scopes:string[]};
export const digest=(text:string)=>createHash("sha256").update(text).digest("hex");
export const generate=()=>"kr_"+randomBytes(32).toString("base64url");
export const expiry=(seconds:number)=>new Date(Date.now()+seconds*1000).toISOString();
export const privateHeaders={"Cache-Control":"no-store","Pragma":"no-cache"};
export function db(){
 const client=getServiceSupabaseClient();
 if(!client)throw Error("Account service unavailable");
 return client;
}
export async function authenticate(header:string){
 const match=/^Bearer (kr_[A-Za-z0-9_-]{43})$/i.exec(header);
 if(!match)return null;
 const {data,error}=await db().from("mcp_grants").select("account_id,scopes").eq("digest",digest(match[1])).is("challenge",null).gt("expires",expiry(0)).maybeSingle();
 if(error)throw Error("Account service unavailable");
 return data as Grant|null;
}
export function selected(form:FormData){
 return scopes.filter(s=>form.getAll("permission").includes(s));
}
export const directoryCallback="https://chatgpt.com/connector/oauth/Ng3TUhJo_IF3";
const hosted=new Set([
 "https://chatgpt.com/connector_platform_oauth_redirect",
 directoryCallback,
 "https://claude.ai/api/mcp/auth_callback",
 "https://claude.com/api/mcp/auth_callback",
 ... (process.env.MCP_HOSTED_CALLBACKS||"").split(",").map(x=>x.trim()).filter(x=>/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9_/-]+$/.test(x)&&URL.canParse(x)&&new URL(x).href===x)
]);
export function acceptableCallback(s:string){
 if(hosted.has(s))return true;
 return /^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):[1-9]\d{0,4}\/[a-zA-Z0-9_/-]*$/.test(s)&&URL.canParse(s)&&Number(new URL(s).port)>=1024;
}
export function clientId(callback:string){
 // Public native clients. Bind the callback path and host, allowing ephemeral ports.
 const url=new URL(callback);
 if(hosted.has(callback))return "kr_hosted_"+digest(callback);
 return "kr_local_"+digest(url.hostname+url.pathname);
}
export function authorization(q:URLSearchParams){
 const callback=q.get("redirect_uri")||"",challenge=q.get("code_challenge")||"",state=q.get("state")||"";
 const requested=(q.get("scope")||scopes.join(" ")).split(" ");
 if([...q.keys()].some(k=>q.getAll(k).length>1)||q.get("response_type")!=="code"||!acceptableCallback(callback)||
   q.get("client_id")!==clientId(callback)||q.get("code_challenge_method")!=="S256"||!/^[-_A-Za-z0-9]{43}$/.test(challenge)||
   !state||state.length>(callback===directoryCallback?4096:512)||!matchesResource(q)||requested.some(s=>!scopes.includes(s)))return null;
 return {callback,challenge,state,requested};
}

// The directory scanner omits resource. Its registered callback and client
// are bound to this single account endpoint. Reject explicit mismatches.
export function matchesResource(q:URLSearchParams){
 return q.get("resource")===resource||(!q.has("resource")&&
  q.get("redirect_uri")===directoryCallback&&q.get("client_id")===clientId(directoryCallback));
}
