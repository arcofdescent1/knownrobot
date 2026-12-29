import "server-only";
import {getServiceSupabaseClient} from "./supabase/server";
import {getPublicSupabaseClient} from "./supabase/server";
import type {Entry,Question} from "./help-contract";

export const selection="*,profiles!help_entries_member_fkey(handle,display_name)";
export async function helpData(tid?:string){
 const db=getServiceSupabaseClient(),reader=getPublicSupabaseClient();
 if(!db||!reader)throw Error("Help unavailable");
 const questions=reader.from("discussion_threads").select("id,title,author_id,status,accepted_post_id,kind,tags,created_at,artifacts(slug)").neq("status","closed").order("created_at",{ascending:false}).limit(500);
 const entries=db.from("help_entries").select(selection).eq("state","published").order("created_at",{ascending:false}).limit(1000);
 const [q,e,x]=await Promise.all([tid?questions.eq("id",tid):questions,tid?entries.or("thread.eq."+tid+",kind.eq.expert"):entries,db.rpc("help_excluded")]);
 if(q.error||e.error||x.error)throw Error("Community records unavailable");
 const threads=q.data as unknown as Question[];
 const visible=new Set(threads.map(t=>t.id));
 const all=(e.data as unknown as Entry[]).filter(row=>row.profiles?.handle&&(row.kind==="expert"||visible.has(row.thread||"")));
 const hosts=new Set(all.filter(r=>r.kind==="expert"&&r.reviewed_by&&r.member!==r.reviewed_by).map(r=>r.member));
 const roots=new Set(all.filter(r=>r.kind==="setup"||r.kind==="session"&&hosts.has(r.member)).map(r=>r.id));
 const records=all.filter(r=>(!r.parent||roots.has(r.parent))&&(!["claim","session"].includes(r.kind)||hosts.has(r.member)));
 const ids=threads.map(t=>t.accepted_post_id).filter((v):v is string=>!!v);
 const answers=ids.length?await reader.from("discussion_posts").select("id,thread_id,author_id,profiles!discussion_posts_author_id_fkey(handle)").in("id",ids).neq("body","[Removed by moderation]"):{data:[],error:null};
 if(answers.error)throw Error("Answers unavailable");
 return {threads,records,hosts,now:Date.now(),excluded:new Set<string>(x.data),answers:answers.data as unknown as {id:string;thread_id:string;author_id:string;profiles:{handle:string}|null}[]};
}
