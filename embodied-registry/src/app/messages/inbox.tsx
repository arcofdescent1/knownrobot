"use client";
import {ActivityLabel,useTyping} from "./activity";
import Link from "next/link";
import {useRef,useState,useEffect,type ReactNode} from "react";
import {Search,SquarePen,X,Inbox,MailQuestion,Ellipsis,Paperclip,Send,FileText} from "lucide-react";
import {MemberAvatar} from "@/components/member-avatar";
import {extensions,fileProblem} from "@/lib/dm-file";
import {readDiagnostic} from "@/lib/diagnostic";
import {sendDirectMessage} from "@/app/community-actions";
import {initialCommunityState} from "@/lib/community-contract";

type Item={id:string;status:string;name:string;handle:string;photo?:string|null;title:string;excerpt:string;updated:string;request:boolean;unread:boolean};
export function Sidebar({rows,selected}:{rows:Item[];selected?:string}){
 const [filter,setFilter]=useState("");
 const [requests,setRequests]=useState(!!rows.find(r=>r.id===selected)?.request);
 const shown=rows.filter(r=>r.request===requests&&[r.name,r.handle,r.title].join(" ").toLowerCase().includes(filter.trim().replace(/^@/,"").toLowerCase()));
 return <aside aria-label="Conversations">
 <label className="dm-search"><Search size={17}/><input type="search" aria-label="Search people or artifacts" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search people or artifacts"/></label>
 <div className="dm-tabs">{[false,true].map(flag=>{
 const count=rows.filter(r=>r.request===flag&&(flag||r.unread)).length;
 return <button key={String(flag)} aria-pressed={requests===flag} onClick={()=>setRequests(flag)}>{flag?<MailQuestion size={16}/>:<Inbox size={16}/>}{flag?"Requests":"Inbox"}{count>0&&<span>{count}</span>}</button>
 })}</div>
 {shown.map(r=><Link key={r.id} prefetch={false} href={"/messages?conversation="+r.id} className="dm-person" aria-current={r.id===selected?"page":undefined}>
 <MemberAvatar src={r.photo} name={r.name}/><div><strong>{r.name}{r.status==="accepted"&&<ActivityLabel id={r.id} compact/>}</strong><span>{r.excerpt}</span><small>{r.title}</small></div>
 <div><time dateTime={r.updated} suppressHydrationWarning>{new Date(r.updated).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</time>{r.unread&&<i aria-label="Unread"/>}</div></Link>)}
 {!shown.length&&<p className="dm-none">{filter?"No matches. Try a different name or artifact.":requests?"No pending requests.":"No conversations yet. Start with a contributor who shares your work."}</p>}
 </aside>
}

export function Popup({children,safety=false,initial=false}:{children:ReactNode;safety?:boolean;initial?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(initial)ref.current?.showModal()},[initial]);
 const title=safety?"Conversation options":"New conversation";
 return <><button type="button" className={safety?"dm-more":"dm-primary"} aria-label={title} onClick={()=>ref.current?.showModal()}>{safety?<Ellipsis/>:<><SquarePen size={17}/>New<span> conversation</span></>}</button>
 <dialog className="dm-dialog" ref={ref} aria-label={title}><div className="dm-row"><h2>{title}</h2><button aria-label="Close dialog" onClick={()=>ref.current?.close()}><X size={20}/></button></div>{children}</dialog></>
}

export function History({children,last}:{children:ReactNode;last?:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=ref.current;if(el)el.scrollTop=el.scrollHeight},[last]);
 return <div ref={ref} className="dm-history" role="log">{children}</div>
}

export function Composer({id}:{id:string}){
 const [body,setBody]=useState(""),[attach,setAttach]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const typing=useTyping(id);
 const [file,setFile]=useState<File|null>(null);
 const picker=useRef<HTMLInputElement>(null);
 function clearFile(){setFile(null);if(picker.current)picker.current.value=""}
 const input=useRef<HTMLInputElement>(null);
 function include(){
  try{
   const link=new URL(input.current!.value);
   if(link.origin!=="https://knownrobot.com"||link.pathname!=="/reports")throw Error();
   const next=body.trimEnd()+"\nhttps://knownrobot.com/reports?"+readDiagnostic("/validator"+link.search);
   if(next.length>2000){setError("Shorten your message to fit the report.");return}
   setBody(next.trim());setAttach(false);setError("");
  }catch{setError("Paste a pinned KnownRobot report URL from the validator.")}
 }
 return <form className="dm-compose" onSubmit={async e=>{
  e.preventDefault();if(busy)return;typing(false);
  const form=new FormData(e.currentTarget);if(file)form.set("attachment",file);setBusy(true);setError("");
  try{const result=await sendDirectMessage(initialCommunityState,form);
   if(result.ok){setBody("");clearFile()}else setError(result.message);
  }catch{setError("Delivery uncertain. Check the thread before retrying.")}finally{setBusy(false)}
 }}>
 <input type="hidden" name="conversation_id" value={id}/>
 <textarea name="body" aria-label="Write a message" placeholder="Write a message…" rows={2} minLength={2} maxLength={2000} required={!file} disabled={busy} value={body} onBlur={()=>typing(false)} onChange={e=>{setBody(e.target.value);typing(!!e.target.value.trim())}}/>
 {attach&&<div className="dm-row"><input type="url" aria-label="Diagnostic report URL" ref={input} placeholder="Paste public report URL" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();include()}}}/><button type="button" onClick={include}>Insert</button></div>}
 <input hidden ref={picker} type="file" aria-label="Choose attachment" accept={extensions} disabled={busy} onChange={e=>{
  const f=e.target.files?.[0];if(!f)return;
  const problem=fileProblem(f);setError(problem||"");
  if(problem)clearFile();else setFile(f);
 }}/>
 {file&&<div className="dm-row dm-picked"><span>{file.name} · {Math.ceil(file.size/1024)} KiB</span><button type="button" disabled={busy} aria-label="Remove attachment" onClick={clearFile}><X size={16}/></button></div>}
 <small>{file?"Remove secrets and personal data before sending.":"Images, logs or configs · 3 MiB max"}</small>
 {error&&<p role="alert">{error}</p>}
 <div className="dm-row dm-tools"><button type="button" disabled={busy} onClick={()=>picker.current?.click()}><Paperclip size={16}/>Attach</button>
 <button type="button" disabled={busy} aria-label="Diagnostic report" aria-expanded={attach} onClick={()=>{setAttach(!attach);setError("")}}><FileText size={16}/>{attach?"Cancel":"Report"}</button>
 <button className="dm-primary" disabled={busy||attach||(!file&&!body.trim())||body.trim().length===1}><Send size={16}/>{busy?"Sending…":"Send"}</button></div></form>
}
