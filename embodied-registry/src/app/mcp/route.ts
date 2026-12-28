import {handleMcp,publicGet} from "@/lib/mcp-http";
export const runtime="nodejs";
export const maxDuration=60;
export const GET=publicGet;
export function POST(req:Request){return handleMcp(req,false)}
