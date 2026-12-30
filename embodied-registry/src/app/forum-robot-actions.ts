"use server";
import {requireIdentity} from "@/lib/supabase/session";
import {readRobots} from "@/lib/robot-reader";
import {publicRobot,reportParams} from "@/lib/forum-robot";
import {pinnedReport} from "@/lib/pinned-report";

export async function mySnapshots(){
 const {client,user}=await requireIdentity("/my-robot");
 const data=await readRobots(client,user.id);
 if(!data)throw Error("Workspace unavailable");
 return data.workspace.robots.map(r=>({label:r.name,summary:publicRobot(r)}));
}

export async function checkReport(value:string){
 if(typeof value!=="string"||value.length>2600)return null;
 try{
  const report=await pinnedReport(reportParams(value));
  return {summary:report.summary,rows:(report.comparison||[]).slice(0,30).map(({key,status,expected,observed})=>({key,status,expected,observed}))};
 }catch{return null}
}
