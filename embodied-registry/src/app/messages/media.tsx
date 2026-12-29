"use client";

import { useEffect, useRef, useState } from "react";
import { X, ZoomIn, ZoomOut, Download } from "lucide-react";
import type { CommunityState } from "@/lib/community-contract";

export function upload(form: FormData, progress: (value:number)=>void) {
  return new Promise<CommunityState>((resolve,reject)=>{
    const xhr = new XMLHttpRequest();
    xhr.open("POST","/api/messages/send");
    xhr.responseType = "json";
    xhr.timeout = 120000;
    xhr.upload.onprogress = e => {
      if(e.lengthComputable && e.total) progress(Math.floor(100*e.loaded/e.total));
    };
    xhr.upload.onload = () => progress(100);
    xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new Error());
    xhr.onload = () => {
      if(xhr.status===200 && typeof xhr.response?.ok==="boolean") resolve(xhr.response);
      else reject(new Error());
    };
    xhr.send(form);
  });
}

export function Photo({file,name,url}:{file?:File;name:string;url?:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const thumb = useRef<HTMLImageElement>(null);
  const [zoom,setZoom] = useState(false);
  const [source,setSource] = useState("");
  const preview = url ? url+"&preview" : undefined;
  useEffect(()=>{
    if(!file || !thumb.current)return;
    const local = URL.createObjectURL(file);
    thumb.current.src = local;
    return ()=>URL.revokeObjectURL(local);
  },[file]);

  return <>
    <button className="dm-photo" type="button" aria-label={"View "+name}
      onClick={()=>{setSource(thumb.current!.src);dialog.current?.showModal()}}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local blobs or authenticated private images */}
      <img ref={thumb} src={preview} alt={name}/>
      <ZoomIn size={17}/>
    </button>
    <dialog className="dm-viewer" ref={dialog} aria-label={name} onClose={()=>{setZoom(false);setSource("")}}>
      <div>
        <strong>{name}</strong>
        {url&&<a download={name} href={url} aria-label="Download image"><Download/></a>}
        <button type="button" aria-label={zoom?"Fit image":"Zoom in"} onClick={()=>setZoom(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}</button>
        <button type="button" aria-label="Close image" onClick={()=>dialog.current?.close()}><X/></button>
      </div>
      <div className={zoom?"dm-enlarged":""}>
        {/* eslint-disable-next-line @next/next/no-img-element -- full resolution private image */}
        {source&&<img src={source} alt={name}/>}
      </div>
    </dialog>
  </>;
}
