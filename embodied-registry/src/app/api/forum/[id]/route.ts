import {z} from "zod";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {objectKey} from "@/lib/dm-file";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const db=getServiceSupabaseClient(),q=new URL(req.url).searchParams;
 const part=q.get("part")||"0";
 const missing=()=>new Response(null,{status:404});
 if(!db||!z.uuid().safeParse(id).success||!(/^[0-4]$/).test(part))return missing();
 const post=q.has("reply");
 const {data}=post?await db.from("discussion_posts").select("files").eq("id",id).neq("body","[Removed by moderation]").maybeSingle():
 await db.from("discussion_threads").select("files").eq("id",id).neq("title","Removed by moderation").maybeSingle();
 const file=data?.files?.[Number(part)];
 if(!file)return missing();
 const result=await db.storage.from("forum-media").download(objectKey(id,Number(part)));
 if(!result.data)return missing();
 const preview=q.has("preview")&&["image/png","image/jpeg","image/webp"].includes(file.type);
 return new Response(result.data,{headers:{
  "Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex",
  "Content-Security-Policy":"default-src 'none'; sandbox",
  "Content-Type":preview?file.type:"application/octet-stream",
  "Content-Disposition":(preview?"inline":"attachment")+'; filename="'+file.name+'"'
 }});
}
