"use server";
import {z} from "zod";
import {requireIdentity} from "@/lib/supabase/session";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {scores} from "@/lib/forum-reader";

export async function vote(raw:unknown){
 const {thread,post,value}=z.object({thread:z.uuid(),post:z.uuid().optional(),value:z.union([z.literal(1),z.literal(0),z.literal(-1)])}).parse(raw);
 const {user}=await requireIdentity();
 const db=getServiceSupabaseClient();
 if(!db||!user.email_confirmed_at)throw Error();
 const query=post?db.from("discussion_posts").select("author_id,body").eq("id",post).eq("thread_id",thread):
 db.from("discussion_threads").select("author_id,body").eq("id",thread);
 const {data}=await query.maybeSingle();
 if(!data||data.author_id===user.id||data.body==="[Removed by moderation]")throw Error();
 const target=post??thread;
 const result=value?await db.from("forum_votes").upsert({account_id:user.id,thread_id:thread,post_id:post??null,value},{onConflict:"account_id,target"}):
 await db.from("forum_votes").delete().eq("account_id",user.id).eq("target",target);
 if(result.error)throw Error();
 return (await scores([thread],user.id))[target]??{score:0,mine:0};
}

export async function bookmark(input:unknown){
 const {thread,post,save}=z.object({thread:z.uuid(),post:z.uuid().optional(),save:z.boolean()}).parse(input);
 const {user}=await requireIdentity();
 const db=getServiceSupabaseClient();
 if(!db||!user.email_confirmed_at)throw Error();
 if(post&&save){
  const target=await db.from("discussion_posts").select("id").eq("id",post).eq("thread_id",thread).neq("body","[Removed by moderation]").maybeSingle();
  if(!target.data)throw Error();
 }
 const result=save?await db.from("forum_bookmarks").insert({account_id:user.id,thread_id:thread,post_id:post??null}):
 await db.from("forum_bookmarks").delete().eq("account_id",user.id).eq("target",post||thread);
 if(result.error&&result.error.code!=="23505")throw Error();
 return save;
}
