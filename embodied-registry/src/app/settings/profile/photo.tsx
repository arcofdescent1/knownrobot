"use client";
import {Camera,Trash2,Check} from "lucide-react";
import {useRef,useState} from "react";
import {MemberAvatar} from "@/components/member-avatar";
import {updateAvatar} from "./avatar";

export function Photo({url,name}:{url?:string|null,name:string}){
 const input=useRef<HTMLInputElement>(null);
 const [preview,setPreview]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 async function choose(file:File){
  setStatus("");setPreview("");setBusy(true);
  try{
   if(file.size>8000000||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error();
   const image=await createImageBitmap(file);
   const canvas=document.createElement("canvas");
   canvas.width=canvas.height=256;
   const side=Math.min(image.width,image.height);
   canvas.getContext("2d")!.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,384,384);
   image.close();
   setPreview(canvas.toDataURL("image/webp",.92));
  }catch{setStatus("Choose a readable JPEG, PNG or WebP up to 8 MB.")}
  finally{setBusy(false)}
 }
 async function save(remove:boolean){
  setBusy(true);
  try{
   const form=new FormData();
   if(remove)form.set("operation","remove");
   else form.set("photo",await (await fetch(preview)).blob(),"photo.webp");
   const error=await updateAvatar(form);
   if(error)setStatus(error);
   else {setPreview("");setStatus(remove?"Avatar removed.":"Public avatar saved.")}
  }catch{setStatus("Unable to save. Please retry.")}
  finally{setBusy(false)}
 }
 return <section className="profile-photo kr-panel">
 <MemberAvatar src={preview||url} name={name} size={76}/>
 <div><strong>Public avatar</strong><p>JPEG, PNG or WebP up to 8 MB. Centered and cropped to a circle.</p>
 <input hidden ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file);e.target.value=""}}/>
 <button disabled={busy} onClick={()=>input.current?.click()}><Camera size={16}/>{url||preview?"Change photo":"Choose photo"}</button>
 {preview?<><button disabled={busy} onClick={()=>save(false)}><Check size={16}/>Save avatar</button><button disabled={busy} onClick={()=>setPreview("")}>Cancel</button></>:url?<button disabled={busy} onClick={()=>save(true)}><Trash2 size={16}/>Remove</button>:null}
 <div role="status">{busy?"Working…":status}</div></div></section>
}
