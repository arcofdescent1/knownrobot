import {createHash} from "node:crypto";
import {db,expiry,digest,generate,resource,privateHeaders} from "@/lib/mcp-auth";
export async function POST(req:Request){
 const invalid=(error="invalid_request")=>Response.json({error},{status:400,headers:privateHeaders});
 if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||Number(req.headers.get("content-length"))>8192)return invalid();
 const q=new URLSearchParams(await req.text());
 const verifier=q.get("code_verifier")||"",code=q.get("code")||"";
 if([...q.keys()].some(k=>q.getAll(k).length!==1)||q.get("grant_type")!=="authorization_code"||q.get("resource")!==resource||
 !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)||!/^kr_[-_A-Za-z0-9]{43}$/.test(code))return invalid();
 const challenge=createHash("sha256").update(verifier).digest("base64url");
 const token=generate();
 // Atomic single-use exchange. A replay cannot match the replaced digest.
 const {data,error}=await db().from("mcp_grants").update({digest:digest(token),challenge:null,expires:expiry(86400)})
 .eq("digest",digest(code)).eq("challenge",challenge).eq("callback",q.get("redirect_uri")||"").eq("client",q.get("client_id")||"")
 .gt("expires",expiry(0)).select("scopes").maybeSingle();
 if(error||!data)return invalid("invalid_grant");
 return Response.json({access_token:token,scope:data.scopes.join(" "),expires_in:86400,token_type:"Bearer"},{headers:privateHeaders});
}
