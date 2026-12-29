"use client";
import {Lookup} from "./organize";
import {ActivityLabel,useTyping} from "./activity";
import {Photo,upload} from "./media";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {useRef,useState,useEffect,type ReactNode} from "react";
import {Pin,Archive,BellOff,Search,SquarePen,X,Inbox,MailQuestion,Ellipsis,Paperclip,Send,FileText} from "lucide-react";
import {MemberAvatar} from "@/components/member-avatar";
import {draftKey,savedDraft} from "@/lib/dm-actions";
import {extensions,batchProblem} from "@/lib/dm-file";
import {readDiagnostic} from "@/lib/diagnostic";
import {sendDirectMessage} from "@/app/community-actions";
import {initialCommunityState} from "@/lib/community-contract";

type Item={pinned:boolean;archived:boolean;muted:boolean;id:string;status:string;name:string;handle:string;photo?:string|null;title:string;excerpt:string;updated:string;request:boolean;unread:boolean};
export function Sidebar({rows,selected}:{rows:Item[];selected?:string}){
 const [filter,setFilter]=useState("");
 const [requests,setRequests]=useState(!!rows.find(r=>r.id===selected)?.request);
 const [archive,setArchive]=useState(!!rows.find(r=>r.id===selected)?.archived);
 const shown=rows.slice().sort((a,b)=>Number(b.pinned)-Number(a.pinned)).filter(r=>r.archived===archive&&(archive||r.request===requests)&&[r.name,r.handle,r.title].join(" ").toLowerCase().includes(filter.trim().replace(/^@/,"").toLowerCase()));
 return <aside aria-label="Conversations">
 <label className="dm-search"><Search size={17}/><input type="search" aria-label="Search people or artifacts" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search people or artifacts"/></label>
 <Lookup names={Object.fromEntries(rows.map(r=>[r.id,r.name]))}/>
 <div className="dm-tabs">{[false,true].map(flag=>{
 const count=rows.filter(r=>!r.archived&&r.request===flag&&(flag||r.unread)).length;
 return <button key={String(flag)} aria-pressed={!archive&&requests===flag} onClick={()=>{setArchive(false);setRequests(flag)}}>{flag?<MailQuestion size={16}/>:<Inbox size={16}/>}{flag?"Requests":"Inbox"}{count>0&&<span>{count}</span>}</button>
 })}<button aria-pressed={archive} onClick={()=>setArchive(true)}><Archive size={16}/>Archive</button></div>
 {shown.map(r=><Link key={r.id} prefetch={false} href={"/messages?conversation="+r.id} className="dm-person" aria-current={r.id===selected?"page":undefined}>
 <MemberAvatar src={r.photo} name={r.name}/><div><strong>{r.pinned&&<Pin size={14} aria-label="Pinned conversation"/>}{r.muted&&<BellOff size={14} aria-label="Muted"/>}{r.name}{r.status==="accepted"&&<ActivityLabel id={r.id} compact/>}</strong><span>{r.excerpt}</span><small>{r.title}</small></div>
 <div><time dateTime={r.updated} suppressHydrationWarning>{new Date(r.updated).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</time>{r.unread&&<i aria-label="Unread"/>}</div></Link>)}
 {!shown.length&&<p className="dm-none">{filter?"No matches. Try a different name or artifact.":archive?"No archived conversations.":requests?"No pending requests.":"No conversations yet. Start with a contributor who shares your work."}</p>}
 </aside>
}

export function Popup({children,safety=false,initial=false}:{children:ReactNode;safety?:boolean;initial?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(initial)ref.current?.showModal()},[initial]);
 const title=safety?"Conversation options":"New conversation";
 return <><button type="button" className={safety?"dm-more":"dm-primary"} aria-label={title} onClick={()=>ref.current?.showModal()}>{safety?<Ellipsis/>:<><SquarePen size={17}/>New<span> conversation</span></>}</button>
 <dialog className="dm-dialog" ref={ref} aria-label={title}><div className="dm-row"><h2>{title}</h2><button aria-label="Close dialog" onClick={()=>ref.current?.close()}><X size={20}/></button></div>{children}</dialog></>
}

export function History({children,last,focus}:{children:ReactNode;last?:string;focus?:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=ref.current;if(el)el.scrollTop=el.scrollHeight},[last]);
 useEffect(()=>{if(focus)document.getElementById("message-"+focus)?.scrollIntoView({block:"center"})},[focus]);
 return <div ref={ref} className="dm-history" role="log">{children}</div>
}

export function Composer({id,snippets,viewer}:{viewer:string;id:string;snippets:Record<string,string>}){
 const [reply,setReply]=useState("");
 const draft=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
  function select(e:Event){setReply((e as CustomEvent<string>).detail);draft.current?.focus()}
  window.addEventListener("kr:reply",select);
  return ()=>window.removeEventListener("kr:reply",select);
 },[]);
 const [body,setBody]=useState(""),[attach,setAttach]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const key=draftKey(viewer,id);
 const [storage,setStorage]=useState<"loading"|"ready"|"failed">("loading");
 useEffect(()=>{
  queueMicrotask(()=>{
  try{
   const value=localStorage.getItem(key);
   if(value){
    const restored=savedDraft.parse(JSON.parse(value));
    setBody(restored.body);setReply(restored.reply);
   }
   setStorage("ready");
  }catch{setStorage("failed")}
  });
 },[key]);
 useEffect(()=>{
  if(storage!=="ready")return;
  try{
   if(body||reply)localStorage.setItem(key,JSON.stringify({body,reply}));
   else localStorage.removeItem(key);
  }catch{queueMicrotask(()=>setStorage("failed"))}
 },[body,reply,key,storage]);
 const typing=useTyping(id);
 const router=useRouter();
 const [percent,setPercent]=useState(0);
 const [files,setFiles]=useState<File[]>([]);
 const [drag,setDrag]=useState(false);
 const picker=useRef<HTMLInputElement>(null);
 function add(incoming:File[]){
  if(busy||!incoming.length)return;
  const next=[...files,...incoming];
  const problem=batchProblem(next);
  setError(problem||"");
  if(!problem)setFiles(next);
 }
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
 return <form className={drag?"dm-compose dm-drop":"dm-compose"}
 onDragOver={e=>{if(e.dataTransfer.types.includes("Files")){e.preventDefault();setDrag(true)}}}
 onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setDrag(false)}}
 onDrop={e=>{e.preventDefault();setDrag(false);add(Array.from(e.dataTransfer.files))}}
 onPaste={e=>{
   const images=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith("image/"));
   if(images.length){e.preventDefault();add(images.map((f,i)=>new File([f],"paste-"+(files.length+i+1)+"."+f.type.slice(6),{type:f.type})))}
 }}
 onSubmit={async e=>{
  e.preventDefault();if(busy)return;typing(false);
  const form=new FormData(e.currentTarget);for(const file of files)form.append("attachment",file);setBusy(true);setError("");
  setPercent(0);
  try{const result=files.length?await upload(form,setPercent):await sendDirectMessage(initialCommunityState,form);
   if(result.ok&&files.length)router.refresh();
   if(result.ok){try{localStorage.removeItem(key)}catch{setStorage("failed")}setReply("");setBody("");setFiles([])}else setError(result.message);
  }catch{setError("Delivery uncertain. Check the thread before retrying.")}finally{setBusy(false)}
 }}>
 {storage==="failed"?<small>Draft saving unavailable in this browser.</small>:storage==="ready"&&(body||reply)?<small>Draft saved on this browser · Text and reply only</small>:null}
 <input type="hidden" name="conversation_id" value={id}/>
 {reply&&<div className="dm-row dm-reply"><input type="hidden" name="reply_to" value={reply}/><span>Replying to {snippets[reply]||"earlier message"}</span><button type="button" aria-label="Cancel reply" onClick={()=>setReply("")}><X size={16}/></button></div>}
 <textarea ref={draft} name="body" aria-label="Write a message" placeholder="Write a message…" rows={2} minLength={2} maxLength={2000} required={!files.length} disabled={busy} value={body} onBlur={()=>typing(false)} onChange={e=>{setBody(e.target.value);typing(!!e.target.value.trim())}}/>
 {attach&&<div className="dm-row"><input type="url" aria-label="Diagnostic report URL" ref={input} placeholder="Paste public report URL" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();include()}}}/><button type="button" onClick={include}>Insert</button></div>}
 <input hidden multiple ref={picker} type="file" aria-label="Choose attachments" accept={extensions} disabled={busy} onChange={e=>{
  add(Array.from(e.target.files||[]));e.target.value="";
 }}/>
 <div className="dm-queue" aria-live="polite">{files.map((file,i)=><div key={i} className="dm-row dm-picked">
 {/\.(png|jpe?g|webp)$/i.test(file.name)&&<Photo file={file} name={file.name}/>}
 <span>{file.name} · {Math.ceil(file.size/1024)} KiB</span>
 <button type="button" disabled={busy} aria-label={"Remove "+file.name} onClick={()=>{setFiles(files.filter((_,j)=>j!==i));setError("")}}><X size={16}/></button></div>)}</div>
 <small>{drag?"Drop files here":files.length?files.length+"/5 · "+Math.ceil(files.reduce((n,f)=>n+f.size,0)/1024)+" / 3072 KiB · Remove secrets before sending.":"Drop files or paste images · 5 files · 3 MiB total"}</small>
 {busy&&files.length>0&&<label className="dm-progress"><span role="status">{percent===100?"Upload complete · Sending…":"Uploading "+percent+"%"}</span><progress max={100} value={percent}/></label>}
 {error&&<p role="alert">{error}</p>}
 <div className="dm-row dm-tools"><button type="button" disabled={busy} onClick={()=>picker.current?.click()}><Paperclip size={16}/>Attach</button>
 <button type="button" disabled={busy} aria-label="Diagnostic report" aria-expanded={attach} onClick={()=>{setAttach(!attach);setError("")}}><FileText size={16}/>{attach?"Cancel":"Report"}</button>
 <button className="dm-primary" disabled={busy||attach||(!files.length&&!body.trim())||body.trim().length===1}><Send size={16}/>{busy?"Sending…":"Send"}</button></div></form>
}
