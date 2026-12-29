"use client";
import {Bookmark,BookmarkCheck} from "lucide-react";
import {bookmark} from "@/app/forum-actions";
import {useRouter} from "next/navigation";
import {useActionState,useState} from "react";
import {participate,preferences} from "@/app/participation-actions";
export function Actions({thread,post,following,voted,count,accept,report=true}:{thread:string;post?:string;following?:boolean;voted?:boolean;count?:number;accept?:boolean;report?:boolean}){
 const [message,submit,pending]=useActionState(participate,"");
 return <form action={submit} className="identity-form compact-form">
 <input type="hidden" name="thread" value={thread}/>
 {post&&<input type="hidden" name="post" value={post}/>}
 <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:12}}>
 {following!==undefined&&<button disabled={pending} name="op" value={following?"mute":"follow"}>{following?"Following · mute thread":"Follow discussion"}</button>}
 {voted!==undefined&&<button disabled={pending} name="op" value={voted?"unvote":"vote"}>{voted?"Undo helpful":"Helpful"} · {count}</button>}
 {accept&&<button disabled={pending} name="op" value="accept">Accept answer</button>}
 {report&&<details><summary>Report</summary><label>Reason<select name="reason"><option>Spam</option><option>Harassment</option><option>Unsafe advice</option><option>Other</option></select></label><label>Private context for moderators<textarea name="details" maxLength={800}/></label><button disabled={pending} name="op" value="report">Send report</button></details>}
 </div><span role="status">{message}</span></form>
}
export function EmailSettings({values}:{values:Record<string,boolean>}){
 const [message,submit,pending]=useActionState(preferences,"");
 return <section id="email"><h2>Community emails</h2><p>Choose what reaches your inbox. Private message text stays on KnownRobot.</p>
 <form className="identity-form" action={submit}>
 {Object.entries({replies:"Replies to discussions I follow or join",mentions:"Mentions of my handle",answers:"Accepted answers",messages:"Conversation requests and messages",revisions:"New revisions of repositories I watch (checked daily)"}).map(([key,label])=>
 <label key={key} className="checkbox-label"><input type="checkbox" name={key} defaultChecked={!!values[key]}/>{label}</label>)}
 <button disabled={pending}>Save email preferences</button><p role="status">{message}</p></form></section>
}

export function SavePost({thread,post,saved}:{thread:string;post?:string;saved:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const router=useRouter();
 return <><button className="kf-save" type="button" aria-pressed={saved} disabled={busy} onClick={async()=>{
  setBusy(true);setError(false);
  try{await bookmark({thread,post,save:!saved});router.refresh()}
  catch{setError(true)}finally{setBusy(false)}
 }}>{saved?<BookmarkCheck size={16}/>:<Bookmark size={16}/>}{saved?"Unsave":"Save"} {post?"reply":"discussion"}</button>
 {error&&<small role="alert">Unable to update bookmark.</small>}</>
}
