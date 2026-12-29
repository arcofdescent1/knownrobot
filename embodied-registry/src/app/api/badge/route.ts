import {z} from "zod";
import {helpData} from "@/lib/help-reader";
import {reviewed,verified} from "@/lib/help-contract";
import {policies} from "@/lib/my-robot";
export async function GET(req:Request){
 const q=new URL(req.url).searchParams;
 const setup=q.get("setup"),pin=q.get("policy");
 let label="unavailable",color="#595d65",status=404;
 if(!setup&&policies.some(p=>p.pin===pin)){label="metadata only";color="#285489";status=200;}
 else if(!pin&&z.uuid().safeParse(setup).success){
  try{
   const {records,excluded}=await helpData();
   const s=records.find(r=>r.id===setup&&r.kind==="setup"&&reviewed(r)&&!excluded.has(r.member));
   if(s){
    const ok=verified(s,records,excluded);
    label=ok?"reproduced":"reported only";color=ok?"#00604f":"#895614";status=200;
   }
  }catch{status=503;}
 }
 return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="196" height="24" role="img" aria-label="KnownRobot: ${label}"><rect width="196" height="24" rx="4" fill="${color}"/><path fill="#222d39" d="M0 0h94v24H0z"/><g fill="white" font-family="Verdana,sans-serif" font-size="12" text-anchor="middle"><text x="47" y="16">KnownRobot</text><text x="145" y="16">${label}</text></g></svg>`,{status,headers:{"Content-Type":"image/svg+xml","Content-Security-Policy":"default-src 'none'","X-Content-Type-Options":"nosniff","Cache-Control":status===200?"public, max-age=300":"no-store"}});
}
