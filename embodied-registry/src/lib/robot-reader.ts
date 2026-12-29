import "server-only";
import type {SupabaseClient} from "@supabase/supabase-js";
import {empty,workspace} from "./my-robot";

export async function readRobots(client:SupabaseClient,id:string){
 const {data,error}=await client.from("robot_workspaces").select("version,workspace").eq("owner_id",id).maybeSingle();
 if(error)return null;
 if(!data)return {version:null,workspace:empty};
 const result=workspace.safeParse(data.workspace);
 return result.success?{version:data.version as string,workspace:result.data}:null;
}
