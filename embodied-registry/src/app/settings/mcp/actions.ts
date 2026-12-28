"use server";
import {requireIdentity} from "@/lib/supabase/session";
import {db,digest,expiry,generate,selected} from "@/lib/mcp-auth";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
const page="/settings/mcp";
export async function issue(_: {token:string;error:string},form:FormData){
 const {user}=await requireIdentity(page);
 const label=String(form.get("label")||"").trim();
 const scopes=selected(form);
 const fail=(error:string)=>({token:"",error});
 if(!label||label.length>70||!scopes.length)return fail("Choose a name and at least one permission.");
 if(scopes.includes("evidence:draft")&&!scopes.includes("checks:read"))return fail("Drafts also need permission to read saved checks.");
 const token=generate();
 const {error}=await db().from("mcp_grants").insert({account_id:user.id,label,scopes,digest:digest(token),expires:expiry(30*86400)});
 if(error)return fail("Could not create access.");
 revalidatePath(page);
 return {token,error:""};
}
export async function manage(form:FormData){
 const {user}=await requireIdentity(page);
 const id=z.uuid().parse(form.get("id"));
 const action=form.get("decision");
 if(action==="approve"&&form.get("reviewed")==="yes"){
   const {data,error}=await db().rpc("publish_mcp_draft",{owner_id:user.id,draft_id:id});
   if(!error&&data){
    revalidatePath("/discussions");revalidatePath(page);
    redirect("/discussions/"+data);
   }
 }else if(action==="revoke"||action==="discard"){
   const {data,error}=await db().from(action==="revoke"?"mcp_grants":"mcp_drafts").delete().eq("account_id",user.id).eq("id",id).select("id").maybeSingle();
   if(!error&&data){revalidatePath(page);redirect(page+"?result="+action)}
 }
 redirect(page+"?result=error");
}
