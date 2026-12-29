import {comparePublic} from "@/lib/compare-public";
export const maxDuration=60;
export async function POST(req:Request){
 if(Number(req.headers.get("content-length")??9999)>4096)return new Response(null,{status:413});
 try{return Response.json(await comparePublic(await req.json()),{headers:{"Cache-Control":"no-store"}})}
 catch{return Response.json({error:"Check both public repository roots, artifact type and revisions. Metadata may be unavailable."},{status:422})}
}
