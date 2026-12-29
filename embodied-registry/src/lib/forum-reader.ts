import {getServiceSupabaseClient} from "@/lib/supabase/server";
import type {Score} from "./forum";
export async function scores(ids:string[],viewer?:string){
 const db=getServiceSupabaseClient();
 const out:Record<string,Score>={};
 if(!db||!ids.length)return out;
 const {data,error}=await db.rpc("forum_scores",{ids,viewer:viewer??null});
 if(error)throw Error("Forum scores unavailable");
 for(const row of data)out[row.target]={score:Number(row.score),mine:row.mine||0};
 return out;
}
