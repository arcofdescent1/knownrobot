import {WebStandardStreamableHTTPServerTransport} from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {createRegistryServer} from "@/lib/mcp-server";

export const runtime="nodejs";
export const maxDuration=60;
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
export function GET(req:Request){
 if(req.headers.get("accept")?.includes("text/html")&&!req.headers.get("accept")?.includes("text/event-stream"))
   return Response.redirect(docs,302);
 return new Response(null,{status:405,headers:{...headers,Allow:"POST"}});
}
export async function POST(req:Request){
 const origin=req.headers.get("origin");
 if(origin && origin!=="https://knownrobot.com" && !(process.env.NODE_ENV==="development"&&origin===new URL(req.url).origin))
   return new Response(null,{status:403,headers});
 if(!allowed(req))return new Response(null,{status:429,headers:{...headers,"Retry-After":"60"}});
 if(Number(req.headers.get("content-length"))>16384)return new Response(null,{status:413,headers});
 const server=createRegistryServer();
 const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true,maxRequestBodySize:16384});
 await server.connect(transport);
 try{
   const response=await transport.handleRequest(req);
   for(const [k,v] of Object.entries(headers))response.headers.set(k,v);
   return response;
 }finally{await server.close()}
}
