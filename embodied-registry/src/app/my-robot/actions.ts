"use server";
import {requireIdentity} from "@/lib/supabase/session";
import {workspace} from "@/lib/my-robot";
import {revalidatePath} from "next/cache";
import {z} from "zod";

export async function saveWorkspace(value:unknown,previous:string|null,owner:string){
 const {client,user}=await requireIdentity("/my-robot");
 const parsed=workspace.safeParse(value);
 if(user.id!==owner||!z.uuid().nullable().safeParse(previous).success)return {error:"Your account changed. Reload before saving."};
 if(!parsed.success)return {error:parsed.error.issues[0].message};
 const version=crypto.randomUUID();
 const item={owner_id:user.id,version,workspace:parsed.data,updated_at:new Date().toISOString()};
 const table=client.from("robot_workspaces");
 const result=await (previous?table.update(item).eq("owner_id",user.id).eq("version",previous):table.insert(item)).select("version").maybeSingle();
 if(!result.data)return {error:!result.error||result.error.code==="23505"?"A newer version exists. Reload to review it.":"Save failed. Check your connection and try again."};
 revalidatePath("/dashboard");
 revalidatePath("/my-robot");
 return {version};
}
