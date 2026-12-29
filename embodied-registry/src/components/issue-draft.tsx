"use client";
import {useState} from "react";
export function IssueDraft({body}:{body:string}){
 const [message,set]=useState("");
 return <details><summary>Review GitHub issue draft</summary>
 <p>Replace placeholders and remove private details. Nothing is posted automatically.</p>
 <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:330,overflow:"auto"}}>{body}</pre>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(body);set("Markdown copied.")}catch{set("Select the preview to copy manually.")}}}>Copy GitHub Markdown</button>
 <p role="status">{message}</p></details>;
}
