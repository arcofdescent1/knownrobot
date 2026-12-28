import {getServiceSupabaseClient} from "@/lib/supabase/server";
import {edition,suggest} from "@/lib/network";
import {getFieldNote} from "@/lib/field-notes";

// No caller-controlled inputs. The database locks and limits publication to one UTC half-day.
export async function POST(){
 const db=getServiceSupabaseClient();
 const fail=()=>new Response(null,{status:503});
 if(!db)return fail();
 const slot=Math.floor(Date.now()/43200000);
 const existing=await db.from("network_editions").select("slot").eq("slot",slot).maybeSingle();
 if(existing.error)return fail();
 if(existing.data)return Response.json({slot,status:"existing"});
 const cards=edition(slot);
 if(cards.some(c=>!getFieldNote(c.note)))return fail();
 const threads=await db.from("discussion_threads")
 .select("id,title,body,field_note_slug,network_responses(thread_id),discussion_posts!discussion_posts_thread_id_fkey(id)")
 .eq("status","open").in("kind",["compatibility_question","reproduction_request","evidence_request","discussion"])
 .is("accepted_post_id",null).is("network_responses",null).is("discussion_posts",null)
 .order("created_at",{ascending:false}).limit(100);
 if(threads.error)return fail();
 const replies=threads.data.flatMap(t=>{
  const hit=suggest(t.title+" "+t.body.slice(0,1200),t.field_note_slug,slot);
  return hit?[{id:t.id,...hit}]:[];
 }).slice(0,5);
 const result=await db.rpc("publish_network",{p_slot:slot,p_cards:cards,p_replies:replies});
 if(result.error||result.data==="stale")return fail();
 return Response.json({slot,status:result.data});
}
