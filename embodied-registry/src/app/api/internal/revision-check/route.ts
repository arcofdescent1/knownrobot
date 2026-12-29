import {retention} from "@/lib/retention-job";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { findHead } from "@/lib/repository-watch";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// A database lease limits this fixed, input-free job even without a cron secret.
// Never return watched URLs, user identifiers or upstream errors to callers.
export async function GET(request:Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== "Bearer "+secret)
    return new Response(null,{status:401});
  const service = getServiceSupabaseClient();
  if (!service) return new Response(null,{status:503});
  const claim = await service.rpc("claim_watch_poll");
  if (claim.error || !claim.data) return new Response(null,{status:claim.error?503:204});
  const urls = new Set<string>();
  for(let offset=0;;offset+=500){
    const batch=await service.from("repository_watches").select("source_url").order("source_url").order("id").range(offset,offset+499);
    if(batch.error) return new Response(null,{status:503});
    for(const row of batch.data) urls.add(row.source_url);
    if(batch.data.length<500) break;
  }
  const queue=Array.from(urls);
  let failed=false;
  await Promise.all(Array.from({length:6},async()=>{
    while(queue.length) {
      const source=queue.shift()!;
      try {
        const observed=new Date().toISOString();
        const revision=await findHead(source);
        const {error}=await service.rpc("apply_watch_head",{source,revision,observed});
        if(error) failed=true;
      } catch { failed=true; }
    }
  }));
  try{await retention(service);}catch{failed=true;}
  return new Response(null,{status:failed?502:204});
}
