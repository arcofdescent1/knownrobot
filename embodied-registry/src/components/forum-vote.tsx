"use client";
import {ArrowBigUp,ArrowBigDown} from "lucide-react";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {vote} from "@/app/forum-actions";
import type {Score} from "@/lib/forum";
export function Vote({thread,post,initial,own,signed}:{thread:string;post?:string;initial?:Score;own:boolean;signed:boolean}){
 const router=useRouter();
 const [updated,setUpdated]=useState<Score>();
 const {score,mine}=updated??initial??{score:0,mine:0};
 const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 function control(dir:number){
  const name=dir===1?"Upvote":"Downvote";
  return <button type="button" aria-label={name} title={own?"Your contribution":name} aria-pressed={mine===dir} disabled={busy||own} onClick={async()=>{
   if(!signed){router.push("/login?next="+encodeURIComponent(location.pathname+location.search));return}
   setBusy(true);setFailed(false);
   try{setUpdated(await vote({thread,post,value:mine===dir?0:dir}))}catch{setFailed(true)}finally{setBusy(false)}
  }}>{dir===1?<ArrowBigUp/>:<ArrowBigDown/>}</button>
 }
 return <span className="kr-vote">{control(1)}<output>{score}</output>{control(-1)}{failed&&<small role="alert">Vote failed. Try again.</small>}</span>
}
