"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseArtifactUrl } from "@/lib/artifact-contract";
import { findHead } from "@/lib/repository-watch";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { requireIdentity } from "@/lib/supabase/session";

export async function changeWatch(form:FormData) {
  const {user}=await requireIdentity();
  const service=getServiceSupabaseClient();
  if (!service) redirect("/notifications?watch=error");
  const action=form.get("operation");
  const pin=String(form.get("pin")||"");
  const id=String(form.get("id")||"");
  let result="error";
  try {
    if(action==="start"){
      const source=parseArtifactUrl(String(form.get("repository")));
      const head=await findHead(source.url);
      const seen=/^[a-f0-9]{40,64}$/.test(pin)?pin:head;
      const {error}=await service.from("repository_watches").upsert({
        account_id:user.id,source_url:source.url,seen,head,changed_at:seen===head?null:new Date().toISOString()
      },{onConflict:"account_id,source_url",ignoreDuplicates:true});
      if(!error) result="started";
    } else if(action==="stop"||action==="read") {
      const watches=service.from("repository_watches");
      const update=action==="stop"?watches.delete():watches.update({seen:pin}).eq("head",pin);
      const {error,data}=await update.eq("account_id",user.id).eq("id",id).select("id");
      if(!error && data?.length) result=action==="stop"?"stopped":"read";
    }
  } catch { result="error"; }
  revalidatePath("/notifications");
  redirect("/notifications?watch="+result);
}
