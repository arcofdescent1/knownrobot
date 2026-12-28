import {authenticate} from "./mcp-auth";
import {WebStandardStreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {after} from "next/server";
import {createHash} from "node:crypto";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {createRegistryServer} from "@/lib/mcp-server";



const docs="https://knownrobot.com/developers/mcp";
const buckets=new Map<string,number>();
let minute=0;
function allowed(req:Request){
 const now=Math.floor(Date.now()/60000);
 if(now!==minute){minute=now;buckets.clear()}
 const key=process.env.VERCEL?req.headers.get("x-vercel-forwarded-for")?.split(",")[0]||"shared":"local";
 if(!buckets.has(key)&&buckets.size>=5000)return false;
 const n=(buckets.get(key)||0)+1;
 buckets.set(key,n);
 return n<=60;
}
const headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex","Link":'<'+docs+'>; rel="help"'};
export function publicGet(req:Request){
 if(req.headers.get("accept")?.includes("text/html")&&!req.headers.get("accept")?.includes("text/event-stream"))
   return Response.redirect(docs,302);
 return new Response(null,{status:405,headers:{...headers,Allow:"POST"}});
}
export async function handleMcp(req:Request,privateOnly:boolean){
 const origin=req.headers.get("origin");
 if(origin && origin!=="https://knownrobot.com" && !(process.env.NODE_ENV==="development"&&origin===new URL(req.url).origin))
   return new Response(null,{status:403,headers});
 if(!allowed(req))return new Response(null,{status:429,headers:{...headers,"Retry-After":"60"}});
 if(Number(req.headers.get("content-length"))>16384)return new Response(null,{status:413,headers});
 const auth=req.headers.get("authorization");
 let grant;
 if(privateOnly||auth){
   try{grant=await authenticate(auth||"")}catch{return new Response(null,{status:503,headers})}
   if(!grant)return new Response(null,{status:401,headers:{...headers,"WWW-Authenticate":'Bearer resource_metadata="https://knownrobot.com/.well-known/oauth-protected-resource/mcp/account"'}});
 }
 const tag=req.headers.get("x-knownrobot-source");
 const segment=tag==="qa"?"qa":tag==="demo"||origin==="https://knownrobot.com"?"demo":"client";
 const id=req.headers.get("x-knownrobot-installation")||"";
 const token=segment==="client"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
   ?createHash("sha256").update(id.toLowerCase()).digest("hex"):null;
 const server=createRegistryServer((t,passed,ms)=>{
   after(async()=>{
     try{
       const db=getServiceSupabaseClient();
       if(!db||(await db.rpc("mcp_count",{t,s:segment,passed,ms,token})).error)console.warn("MCP counter unavailable");
     }catch{console.warn("MCP counter unavailable")}
   });
 },grant);
 const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true,maxRequestBodySize:16384});
 await server.connect(transport);
 try{
   const response=await transport.handleRequest(req);
   for(const [k,v] of Object.entries(headers))response.headers.set(k,v);
   return response;
 }finally{await server.close()}
}
