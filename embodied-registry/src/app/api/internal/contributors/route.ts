import {getPublicSupabaseClient,getServiceSupabaseClient} from "@/lib/supabase/server";
import {candidate,generate,respond} from "@/lib/network-ai";
import type {Card} from "@/lib/network";

export const maxDuration=180;
export async function POST(){
 const db=getServiceSupabaseClient(), reader=getPublicSupabaseClient();
 const slot=Math.floor(Date.now()/43200000);
 const fail=(status:string)=>Response.json({slot,status},{status:503});
 if(!db||!reader)return fail("configuration");
 const claim=await db.rpc("claim_network_ai",{p_slot:slot});
 if(claim.error)return fail("claim");
 if(claim.data!=="claimed")return ["existing","paused"].includes(claim.data)?Response.json({slot,status:claim.data}):fail(claim.data);
 const [history,threads]=await Promise.all([
  db.from("network_editions").select("cards").eq("hidden",false).order("slot",{ascending:false}).limit(6),
  db.from("discussion_threads")
   .select("id,title,body,field_note_slug,network_responses(model,hidden),discussion_posts!discussion_posts_thread_id_fkey(id)")
   .eq("status","open").in("kind",["compatibility_question","reproduction_request","evidence_request","discussion"])
   .is("accepted_post_id",null).is("discussion_posts",null)
   .order("created_at",{ascending:false}).limit(100)
 ]);
 if(history.error||threads.error)return fail("read");
 const ids=threads.data.filter(t=>![t.network_responses].flat().some(r=>r?.model||r?.hidden)).map(t=>t.id);
 const visible=ids.length?await reader.from("discussion_threads").select("id,title,body,field_note_slug").in("id",ids).eq("status","open").order("created_at",{ascending:false}):{data:[],error:null};
 if(visible.error)return fail("visibility");
 const targets=visible.data.map(t=>candidate(t,slot)).filter(t=>t!==null).slice(0,5);
 try{
  const [cards,drafts]=await Promise.all([
   generate(slot,history.data.flatMap(h=>h.cards as Card[])),
   Promise.all(targets.map(t=>respond(t)))
  ]);
  const replies=drafts.filter(r=>r!==null);
  const result=await db.rpc("publish_network",{p_slot:slot,p_cards:cards,p_replies:replies});
  if(result.error||result.data==="stale")return fail("publish");
  return Response.json({slot,status:result.data,cards:cards.length,candidates:targets.length,drafts:replies.length});
 }catch(error){
  const reason=error instanceof Error?error.message:"";
  return fail(/^(gateway_\d{3}|invalid_batch_\d|missing_identity)$/.test(reason)?reason:"generation");
 }
}
