"use client";
import {useEffect,useState,useRef} from "react";
import {PinOff,Mail,Archive,ArchiveRestore,Bell,BellOff,Pin,Search,X} from "lucide-react";
import Link from "next/link";
import {findMessages,setConversationPreference} from "@/app/community-actions";

export function Preferences({id,muted,archived,pinned}:{id:string;pinned:boolean;muted:boolean;archived:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 async function update(field:"muted"|"archived"|"pinned"|"reminder",value:boolean){
  setBusy(true);setError(false);
  try{setError(!await setConversationPreference({id,field,value}))}
  catch{setError(true)}finally{setBusy(false)}
 }
 return <div className="dm-prefs">
  <button disabled={busy} onClick={()=>update("pinned",!pinned)}>{pinned?<PinOff/>:<Pin/>}{pinned?"Unpin conversation":"Pin conversation"}</button>
  <button disabled={busy} onClick={()=>update("reminder",true)}><Mail/>Mark as unread</button>
  <button disabled={busy} onClick={()=>update("muted",!muted)}>{muted?<Bell/>:<BellOff/>}{muted?"Unmute":"Mute"}</button>
  <button disabled={busy} onClick={()=>update("archived",!archived)}>{archived?<ArchiveRestore/>:<Archive/>}{archived?"Restore to inbox":"Archive"}</button>
  <small>Only for you. Muting stops new alerts and emails. Archived chats stay in Archive until restored.</small>
  {error&&<p role="alert">Could not update this chat. Try again.</p>}
 </div>
}

type Result={id:string;conversation_id:string;excerpt:string};
export function Lookup({names,pins}:{names?:Record<string,string>;pins?:Result[]}){
 const ref=useRef<HTMLDialogElement>(null);
 const [term,setTerm]=useState(""),[results,setResults]=useState<Result[]>([]);
 const [status,setStatus]=useState("");
 const title=pins?"Pinned messages":"Search messages";
 useEffect(()=>{
  if(pins||term.trim().length<2)return;
  let active=true;
  const timer=setTimeout(async()=>{
   try{
    const found=await findMessages(term);
    if(active){setResults(found);setStatus(found.length?"":"No matching messages.")}
   }catch{if(active)setStatus("Search unavailable. Try again.")}
  },300);
  return ()=>{active=false;clearTimeout(timer)};
 },[term,pins]);
 return <>
 <button className="dm-lookup" aria-label={title} onClick={()=>ref.current?.showModal()}>{pins?<><Pin size={15}/>{pins.length}</>:<><Search size={16}/>{title}</>}</button>
 <dialog ref={ref} className="dm-dialog dm-results" aria-label={title} onClose={()=>{setTerm("");setResults([])}}>
 <div className="dm-row"><h2>{title}</h2><button aria-label="Close dialog" onClick={()=>ref.current?.close()}><X/></button></div>
 {pins?<small>Visible to both participants.</small>:<>
 <input autoFocus type="search" maxLength={100} aria-label="Message text" placeholder="Search all conversations" value={term} onChange={e=>{setTerm(e.target.value);setResults([]);setStatus("Searching…")}}/>
 <small role="status">{term.trim().length<2?"Enter at least two characters. Includes archived chats.":status||"Most recent matches · up to 50"}</small></>}
 {(pins??results).map(r=><Link key={r.id} prefetch={false} href={"/messages?conversation="+r.conversation_id+"&focus="+r.id+"#message-"+r.id} onClick={()=>{ref.current?.close();document.getElementById("message-"+r.id)?.scrollIntoView({block:"center"})}}>
 <strong>{names?.[r.conversation_id]||"Message"}</strong>{r.excerpt}</Link>)}
 </dialog></>
}
