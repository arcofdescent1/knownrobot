import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {z} from "zod";
export function GET(){
 return new Response('<!doctype html><meta name="referrer" content="no-referrer"><title>Known Robot</title><form method="post"><button>Turn off all Known Robot community emails</button></form>',{headers:{"Content-Type":"text/html","Cache-Control":"no-store"}});
}
export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!z.uuid().safeParse(id).success)return new Response(null,{status:400});
 const db=getServiceSupabaseClient();
 if(!db)return new Response(null,{status:503});
 const {error}=await db.from("community_preferences").update({answers:false,replies:false,mentions:false,messages:false,revisions:false}).eq("unsubscribe_id",id);
 return error?new Response(null,{status:503}):new Response("Community emails are turned off for this subscription.");
}
