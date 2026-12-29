"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {Pin,PinOff,SmilePlus,Reply,Pencil,Trash2} from "lucide-react";
import {reactions,type Reaction} from "@/lib/dm-actions";

export function MessageActions({id,own,body,mine,theirs,pinned}:{id:string;pinned:boolean;own:boolean;body:string;mine:Reaction|null;theirs:Reaction|null}){
 const router=useRouter();
 const [mode,setMode]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function change(data:object){
  if(busy)return;
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/messages/change",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,...data})});
   if(!r.ok)throw Error();
   setMode("");router.refresh();
  }catch{setError("Could not update this message. Check the conversation and retry.")}
  finally{setBusy(false)}
 }
 const react=(value:Reaction)=>change({action:"react",value:mine===value?null:value});
 return <div className="dm-actions">
 <div>
 {[...new Set([mine,theirs])].map(v=>v&&<button key={v} disabled={busy} aria-pressed={v===mine} title={mine===theirs?"Both":v===mine?"You":"Other participant"} onClick={()=>react(v)}>{reactions[v]} {mine===theirs?2:1}</button>)}
 <button aria-label="React" aria-expanded={mode==="react"} onClick={()=>setMode(mode==="react"?"":"react")}><SmilePlus/></button>
 <button aria-label="Reply" onClick={()=>{setMode("");window.dispatchEvent(new CustomEvent("kr:reply",{detail:id}))}}><Reply/></button>
 <button disabled={busy} aria-label={pinned?"Unpin message":"Pin message"} title={pinned?"Unpin for both":"Pin for both"} aria-pressed={pinned} onClick={()=>change({action:"pin",value:!pinned})}>{pinned?<PinOff/>:<Pin/>}</button>
 {own&&<>
 <button aria-label="Edit message" onClick={()=>setMode("edit")}><Pencil/></button>
 <button aria-label="Delete message" onClick={()=>setMode("delete")}><Trash2/></button>
 </>}
 </div>
 {mode==="react"&&<div>{(Object.keys(reactions) as Reaction[]).map(v=><button key={v} disabled={busy} aria-label={v} aria-pressed={v===mine} onClick={()=>react(v)}>{reactions[v]}</button>)}</div>}
 {mode==="edit"&&<form onSubmit={e=>{e.preventDefault();const body=new FormData(e.currentTarget).get("body");void change({action:"edit",body})}}>
 <textarea aria-label="Edit text" name="body" defaultValue={body} minLength={2} maxLength={2000} required/>
 <button disabled={busy}>Save edit</button><button type="button" onClick={()=>setMode("")}>Cancel</button></form>}
 {mode==="delete"&&<div>Delete for both people, including files?<button disabled={busy} onClick={()=>change({action:"delete"})}>Delete for both</button><button onClick={()=>setMode("")}>Cancel</button></div>}
 {error&&<small role="alert">{error}</small>}
 </div>
}
