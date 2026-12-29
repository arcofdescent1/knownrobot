"use client";
import {useEffect,useState,useRef} from "react";
import Link from "next/link";
import {Toolbar,ReplyPreview} from "./forum-editor";
import {sendEvent} from "./analytics";
export function ReplyDraft({threadId,path,ready,needsHandle,done,parentId}:{threadId:string;parentId?:string;path?:string;ready:boolean;needsHandle?:boolean;done?:{ok:boolean}}){
 const key="kr.reply.v1:"+threadId+(parentId?":"+parentId:"");
 const [text,setText]=useState("");
 const [notice,setNotice]=useState("");
 const edited=useRef(false);
 useEffect(()=>{
  let active=true;
  queueMicrotask(()=>{
  if(!active)return;
  try{
   if(done?.ok){localStorage.removeItem(key);setText("");setNotice("");return}
   if(edited.current)return;
   const draft=JSON.parse(localStorage.getItem(key)||"null");
   if(draft&&Date.now()-draft.time<86400000&&typeof draft.text==="string"){
    setText(draft.text);setNotice("Draft restored. Review before publishing.");
   }else localStorage.removeItem(key);
  }catch{setNotice("Device storage unavailable. Copy your text before leaving.")}
  });
  return ()=>{active=false};
 },[key,done]);
 const next=encodeURIComponent(path+"#reply-to-discussion");
 function save(){
  try{
   localStorage.setItem(key,JSON.stringify({time:Date.now(),text}));
   setNotice("Draft saved on this browser. Return here within 24 hours.");
   sendEvent("finding_draft_saved");
  }catch{setNotice("Could not save. Copy your text before leaving.")}
 }
 return <>
 <Toolbar/>
 <label>Add a public contribution (mention someone with @handle)
 <textarea name="body" required minLength={10} maxLength={5000} rows={6} value={text} onChange={e=>{edited.current=true;const value=e.target.value;setText(value);
 try{if(value)localStorage.setItem(key,JSON.stringify({time:Date.now(),text:value}));else localStorage.removeItem(key);setNotice(value?"Draft saved on this device.":"")}
 catch{setNotice("Could not save draft.")}}}
 placeholder={"Source and commit:\nWhat I compared:\nWhat I observed:\nWhat remains unknown:"}/></label>
 <ReplyPreview text={text}/>
 <p>Remove secrets and personal details. Save only on a trusted device. Saved drafts can be read by anyone using this browser.</p>
 <button type="button" disabled={!text.trim()} onClick={save}>Save draft on this device</button>
 <button type="button" onClick={()=>{try{localStorage.removeItem(key);setText("");setNotice("Draft discarded.")}catch{setNotice("Clear site storage to remove the draft.")}}}>Discard draft</button>
 <p role="status">{notice}</p>
 {!ready&&<p>Save your draft before leaving. {needsHandle?<Link href={"/settings/profile?next="+next}>Choose a public handle to reply</Link>:<><Link href={"/signup?next="+next}>Create an account to reply</Link> or <Link href={"/login?next="+next}>Sign in</Link> to reply.</>}</p>}
 </>
}
