"use client";
import {RobotTools} from "./forum-robot";
import {useEffect,useState,useRef} from "react";
import {Bold,Italic,Code,Link2,Quote,List,AtSign,Paperclip,X} from "lucide-react";
import {extensions,batchProblem} from "@/lib/dm-file";
import dynamic from "next/dynamic";
import "./forum-rich.css";
const Preview=dynamic(()=>import("./forum-content").then(m=>m.RichText));
const formats=[
 ["Bold",Bold,"**","text","**"],["Italic",Italic,"*","text","*"],
 ["Code block",Code,"\n```python\n","code","\n```\n"],["Link",Link2,"[","label","](https://)"],
 ["Quote",Quote,"\n> ","quote",""],["List",List,"\n- ","item",""],["Mention",AtSign," @","handle",""]
] as const;
export function Toolbar(){
 return <><RobotTools/><div className="kf-tools" role="group" aria-label="Markdown formatting">{formats.map(([label,Icon,prefix,placeholder,suffix])=>
 <button type="button" key={label} title={label} aria-label={label} onClick={e=>{
  const field=e.currentTarget.form?.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
  if(!field)return;
  const start=field.selectionStart,end=field.selectionEnd;
  const text=field.value.slice(start,end)||placeholder;
  if(field.value.length+prefix.length+text.length+suffix.length-end+start>field.maxLength)return;
  field.setRangeText(prefix+text+suffix,start,end);
  field.focus();field.setSelectionRange(start+prefix.length,start+prefix.length+text.length);
  field.dispatchEvent(new Event("input",{bubbles:true}));
 }}><Icon size={17}/></button>)}</div></>
}
function Thumbnail({file}:{file:File}){
 const ref=useRef<HTMLImageElement>(null);
 useEffect(()=>{const url=URL.createObjectURL(file);if(ref.current)ref.current.src=url;return ()=>URL.revokeObjectURL(url)},[file]);
 // eslint-disable-next-line @next/next/no-img-element -- local image
 return <img ref={ref} alt={file.name}/>
}
export function ForumPicker({done}:{done?:object}){
 const ref=useRef<HTMLInputElement>(null);
 const [files,set]=useState<File[]>([]);
 const [error,fail]=useState("");
 function update(next:File[]){
  const problem=batchProblem(next);
  fail(problem||"");
  const transfer=new DataTransfer();
  for(const file of problem?files:next)transfer.items.add(file);
  ref.current!.files=transfer.files;
  if(!problem)set(next);
  ref.current!.dispatchEvent(new Event("input",{bubbles:true}));
 }
 useEffect(()=>{
  const parent=ref.current?.form;
  const reset=()=>{set([]);fail("")};
  parent?.addEventListener("reset",reset);
  return ()=>parent?.removeEventListener("reset",reset);
 },[]);
 useEffect(()=>{if(done)queueMicrotask(()=>{set([]);fail("")})},[done]);
 return <div className="kf-uploads">
 <input hidden type="file" name="media" multiple accept={extensions} ref={ref} aria-label="Public attachments" onChange={e=>{if(e.currentTarget.files?.length)update([...files,...Array.from(e.currentTarget.files)])}}/>
 <button type="button" onClick={()=>ref.current?.click()}><Paperclip size={16}/> Attach files</button>
 <small>Public images, logs or configs · 5 files · 3 MiB total. Remove secrets. Reattach files after restoring a draft.</small>
 {files.map((f,i)=><div key={i}>{/\.(png|jpe?g|webp)$/i.test(f.name)&&<Thumbnail file={f}/>}{f.name}
 <button type="button" aria-label={"Remove "+f.name} onClick={()=>update(files.filter((_,j)=>i!==j))}><X size={16}/></button></div>)}
 {error&&<p role="alert">{error}</p>}</div>
}
export function ReplyPreview({text}:{text:string}){
 const [show,set]=useState(false);
 return <><button type="button" disabled={!text.trim()} onClick={()=>set(!show)}>{show?"Hide preview":"Preview reply"}</button>
 {show&&text&&<Preview body={text}/>}</>
}
