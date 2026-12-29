import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import {Download} from "lucide-react";
import {forumText} from "@/lib/forum-text";
import type {Attachment} from "@/lib/dm-file";
import "./forum-rich.css";

export function RichText({body}:{body:string}){
 return <div className="kf-rich"><Markdown skipHtml remarkPlugins={[gfm]} rehypePlugins={[[highlight,{detect:false}]]}
 components={{img:()=>null,a:({href,children})=><a href={href||undefined} rel="ugc nofollow noreferrer">{children}</a>,
 h1:({children})=><h3>{children}</h3>,h2:({children})=><h3>{children}</h3>}}>
 {forumText(body).text}</Markdown></div>
}
export function ForumFiles({files,id,reply=false}:{files:Attachment[];id:string;reply?:boolean}){
 if(!files?.length)return null;
 return <div className="kf-files">{files.map((file,i)=>{
  const url="/api/forum/"+id+"?part="+i+(reply?"&reply":"");
  return <div key={url}>
   {file.type.startsWith("image/")&&<a href={url+"&preview"} target="_blank" rel="noopener noreferrer">
   {/* eslint-disable-next-line @next/next/no-img-element -- moderation-aware media route */}
   <img loading="lazy" src={url+"&preview"} alt={file.name}/></a>}
   <a href={url} download={file.name}><Download size={16}/> {file.name} · {Math.ceil(file.bytes/1024)} KiB</a>
  </div>
 })}</div>
}
