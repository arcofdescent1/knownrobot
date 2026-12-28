import {createHash} from "node:crypto";
import {db,expiry,digest,generate,resource,matchesResource,privateHeaders} from "@/lib/mcp-auth";
export async function POST(req:Request){
 const invalid=(error="invalid_request")=>Response.json({error},{status:400,headers:privateHeaders});
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||Number(req.headers.get("content-length"))>8192)return invalid();
 const q=new URLSearchParams(await req.text());
 const grant=q.get("grant_type"),client=q.get("client_id")||"";
 if([...q.keys()].some(k=>q.getAll(k).length!==1)||!client||
    (q.has("resource")&&q.get("resource")!==resource))return invalid();
 const token=generate(),refresh="rr_"+generate().slice(3);
 const issued=(scopes:string[],seconds:number)=>Response.json({
   access_token:token,refresh_token:refresh,scope:scopes.join(" "),expires_in:seconds,token_type:"Bearer"
 },{headers:privateHeaders});
 if(grant==="refresh_token"){
   const previous=q.get("refresh_token")||"";
   if(!/^rr_[-_A-Za-z0-9]{43}$/.test(previous))return invalid("invalid_grant");
   const {data,error}=await db().rpc("rotate_mcp",{
     p_old:digest(previous),p_client:client,p_next:digest(refresh),p_access:digest(token),
     p_scope:q.has("scope")?q.get("scope")!.split(" "):null
   });
   if(error||!data)return invalid("invalid_grant");
   return issued(data,3600);
 }
 const verifier=q.get("code_verifier")||"",code=q.get("code")||"";
 if(grant!=="authorization_code"||!matchesResource(q)||
 !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)||!/^kr_[-_A-Za-z0-9]{43}$/.test(code))return invalid();
 const challenge=createHash("sha256").update(verifier).digest("base64url");

 // Atomic single-use exchange. A replay cannot match the replaced digest.
 const {data,error}=await db().from("mcp_grants").update({digest:digest(token),challenge:null,expires:expiry(300),refresh_hash:digest(refresh),renew_until:expiry(30*86400)})
 .eq("digest",digest(code)).eq("challenge",challenge).eq("callback",q.get("redirect_uri")||"").eq("client",q.get("client_id")||"")
 .gt("expires",expiry(0)).select("scopes").maybeSingle();
 if(error||!data)return invalid("invalid_grant");
 return issued(data.scopes,300);
}
