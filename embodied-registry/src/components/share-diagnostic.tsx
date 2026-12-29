"use client";
import Link from "next/link";
import {useState} from "react";
import {diagnostic} from "@/lib/diagnostic";
import type {WebValidationResult} from "@/lib/web-validator-contract";
import {IssueDraft} from "./issue-draft";
import {sendEvent} from "./analytics";
export function ShareDiagnostic({result}:{result:WebValidationResult}){
 const [message,setMessage]=useState("");
 let data;
 try {data=diagnostic(result);}catch{return <Link href="/discussions/new">Ask a question</Link>}
 const {body,title,rerun}=data;
 const report=rerun.replace("/validator?","/reports?");
 function ask(){
  try{
   const id=crypto.randomUUID();
   const path="/discussions/new?kind=compatibility_question&check="+id;
   localStorage.setItem("kr.question.v1:"+path,JSON.stringify({time:Date.now(),data:{title,body:body+"\n\nWhat should I check next?"}}));
   sendEvent("diagnostic_question_start");
   window.location.assign(path);
  }catch{setMessage("Copy your summary and open Discussions to ask a question.")}
 }
 return <div style={{minWidth:0,maxWidth:"100%"}}>
 <button type="button" onClick={ask}>Ask about this result</button>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(body);sendEvent("diagnostic_copy");setMessage("Summary and rerun link copied.");}catch{setMessage("Select the summary below to copy it.");}}}>Copy diagnostic report</button>
 <details open={message.startsWith("Select")||undefined}><summary>Review shareable summary</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{body}</pre><a href={rerun}>Open pinned inputs</a></details>
 <p><a href={report}>Public report →</a> · <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(report);sendEvent("diagnostic_copy");setMessage("Public report URL copied.")}catch{setMessage(report)}}}>Copy report URL</button></p>
 <IssueDraft body={data.issue+"\n\n[View pinned report]("+report+")"}/><Link href="/developers/maintainers">Add a repository check or evidence badge →</Link><br/><Link href="/developers/diagnostics">Compare configurations and revisions →</Link><br/><small>Includes public repository names and revisions. Review before sharing.</small><p role="status">{message}</p></div>
}
