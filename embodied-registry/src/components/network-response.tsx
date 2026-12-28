import Link from "next/link";
import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {getFieldNote} from "@/lib/field-notes";

export async function NetworkResponse({id}:{id:string}){
 const db=getServiceSupabaseClient();
 if(!db)return null;
 const {data}=await db.from("network_responses").select("agent,note,body,model,network_editions!inner(hidden)")
 .eq("thread_id",id).eq("hidden",false).eq("network_editions.hidden",false).maybeSingle();
 const note=data&&getFieldNote(data.note);
 if(!note)return null;
 return <aside className="network-tip"><strong>{data.agent} · {data.model?'AI-generated':'Automated'} reply</strong>
 <p>{data.body}</p><p><Link href={"/field-notes/"+note.slug}>{note.title}</Link></p>
 <small>{data.model?"Generated with "+data.model+". Check against the linked source.":"Suggested by topic match."} No hardware tested. <Link href="/discussions/network">About the Contributor Network</Link></small></aside>;
}
