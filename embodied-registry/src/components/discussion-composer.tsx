"use client";
import {sendEvent} from "./analytics";
import {Toolbar,ForumPicker} from "./forum-editor";
import {RichText} from "./forum-content";
import {boards,type Board} from "@/lib/forum";
import { useActionState, useEffect, useRef, useState } from "react";
import { createDiscussion } from "@/app/community-actions";
import { initialCommunityState } from "@/lib/community-contract";

type Props = {issue?:string;board?:Board;path:string;kind:string;selected?:string;note?:string;records:{id:string;title:string}[];signedIn:boolean;handle?:string|null};
export function Composer({issue,board,path,kind,selected,note,records,signedIn,handle}:Props){
  const [state,action,pending] = useActionState(createDiscussion,initialCommunityState);
  const form = useRef<HTMLFormElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const [preview,setPreview] = useState<FormData>();
  const key = "kr.question.v1:"+path;
  useEffect(()=>{
    try {
      const item = JSON.parse(localStorage.getItem(key)||"null");
      if(!item) return;
      if(Date.now()-item.time>86400000){localStorage.removeItem(key);return;}
      for(const field of ["board","tags","kind","artifact_id","title","body","desired_outcome"]){
        const input = form.current?.elements.namedItem(field);
        if(input && "value" in input && typeof item.data[field]==="string") input.value=item.data[field];
      }
      if(status.current) status.current.textContent="Draft restored. Review it before publishing.";
    } catch { if(status.current) status.current.textContent="Storage unavailable. Copy your text before leaving."; }
  },[key,state]);
  useEffect(()=>{
    if(state.ok && state.href){
      try {localStorage.removeItem(key);} catch {}
      sendEvent("thread_published");
      window.location.replace(state.href);
    }
  },[state,key]);
  function save(){
    const data = Object.fromEntries([...new FormData(form.current!).entries()].filter(([name])=>["board","tags","kind","body","title","desired_outcome","artifact_id"].includes(name)));
    try {
      localStorage.setItem(key,JSON.stringify({time:Date.now(),data}));
      if(status.current) status.current.textContent="Draft saved on this browser. Restore within 24 hours.";
    } catch {if(status.current) status.current.textContent="Storage unavailable. Copy your text before leaving.";}
  }
  const next = encodeURIComponent(path);
  function previewValid(){
    if(!form.current) return false;
    const formData = new FormData(form.current);
    const outcome = form.current.elements.namedItem("desired_outcome") as HTMLTextAreaElement;
    const needsOutcome = ["reproduction_request","evidence_request"].includes(String(formData.get("kind")));
    if(needsOutcome && outcome.value.trim().length<12){
      outcome.setCustomValidity("Describe the desired outcome in at least 12 characters.");
      outcome.reportValidity();
      outcome.setCustomValidity("");
      return false;
    }
    return true;
  }
  return <form className="identity-form" ref={form} action={action} onInput={()=>setPreview(undefined)} onChange={()=>{setPreview(undefined);save();}}
    onSubmit={event=>{if(!previewValid()){event.preventDefault();return;} if(!preview || !signedIn || !handle){event.preventDefault();save();setPreview(new FormData(event.currentTarget));}}}>
    {note && <input type="hidden" name="field_note_slug" value={note}/>}
    <label>Community board<select name="board" defaultValue={board||"general"}>{Object.entries(boards).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label>Topic<select name="kind" defaultValue={kind}>
      <option value="compatibility_question">Compatibility question</option>
      <option value="discussion">General troubleshooting</option>
      <option value="metadata_correction">Metadata correction</option>
      <option value="reproduction_request">Reproduction request</option>
      <option value="evidence_request">Evidence request</option>
      <option value="disputed_finding">Disputed finding</option>
      <option value="maintainer_announcement">Maintainer announcement</option>
    </select></label>
    <label>Related artifact (optional)<select name="artifact_id" defaultValue={selected||""}>
      <option value="">No registered artifact needed</option>
      {records.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}
    </select></label>
    <p><a target="_blank" rel="noreferrer" href="/people">Find a contributor to mention ↗</a></p>
    <ForumPicker done={state}/>
    <label>Tags (up to five, comma separated)<input name="tags" maxLength={150} placeholder="so-101, lerobot, cameras"/></label>
    <label>Title<input name="title" required minLength={8} maxLength={180} placeholder="Why does my SO-101 wrist camera work but front fails?"/></label>
    <Toolbar/>
    <label>Details (at least 40 characters, use @handle to mention someone)<textarea name="body" defaultValue={issue?"Robot Doctor check: https://knownrobot.com/robot-doctor?issue="+issue+"\n\n":""} required minLength={40} maxLength={5000} rows={6}/></label>
    <label>What would help? (at least 12 characters for reproduction and evidence requests)<textarea name="desired_outcome" maxLength={1000} rows={2}/></label>
    <p ref={status} role="status">Drafts stay on this browser. Discard before leaving a shared device.</p>
    <button type="button" onClick={()=>{form.current?.reset();setPreview(undefined);try{localStorage.removeItem(key);}catch{}if(status.current)status.current.textContent="Draft discarded.";}}>Discard draft</button>
    {preview && <article className="discussion-root" style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>
      <p className="eyebrow">Public preview</p><h2>{String(preview.get("title"))}</h2>
      <RichText body={String(preview.get("body"))}/><p>{String(preview.get("desired_outcome"))}</p></article>}
    {!signedIn ? <p><a className="primary-link" onClick={save} href={"/signup?next="+next}>Create an account to publish</a> or <a onClick={save} href={"/login?next="+next}>Sign in</a></p> :
      !handle ? <a className="primary-link" onClick={save} href={"/settings/profile?next="+next}>Choose a public handle to continue</a> : <p>Posting publicly as @{handle}</p>}
    {(!preview || (signedIn && handle)) && <button disabled={pending||state.ok} type="submit">{pending?"Publishing…":preview?"Publish discussion":"Preview discussion"}</button>}
    {state.message && <p role="status">{state.message}</p>}
  </form>;
}
