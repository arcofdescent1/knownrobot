import {z} from "zod";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {helpData} from "@/lib/help-reader";
import {reviewed,threadPath} from "@/lib/help-contract";
export async function GET(req:Request){
 const id=z.uuid().safeParse(new URL(req.url).searchParams.get("id")).data;
 const missing=()=>new Response(null,{status:404});
 if(!id)return missing();
 const row=await getServiceSupabaseClient()?.from("help_entries").select("thread").eq("id",id).eq("kind","session").eq("state","published").maybeSingle();
 if(!row?.data?.thread)return missing();
 const {threads,records}=await helpData(row.data.thread);
 const session=records.find(e=>e.id===id&&reviewed(e));
 if(!session||!threads.length)return missing();
 const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
 const start=Date.parse(session.details.start);
 const url="https://knownrobot.com"+threadPath(threads[0]);
 const body=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//KnownRobot//Help//EN","BEGIN:VEVENT","UID:"+id+"@knownrobot.com","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(start),"DTEND:"+stamp(start+3600000),"SUMMARY:KnownRobot troubleshooting session","URL:"+url,"DESCRIPTION:Join the public discussion at "+url,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
 return new Response(body,{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":"attachment; filename=knownrobot-session.ics","Cache-Control":"no-store"}});
}
