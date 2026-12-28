import {handleMcp} from "@/lib/mcp-http";
export const runtime="nodejs";
export const maxDuration=60;
export function POST(req:Request){return handleMcp(req,true)}
export function GET(){return new Response(null,{status:405,headers:{Allow:"POST"}})}
