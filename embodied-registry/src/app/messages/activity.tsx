"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {record,status,type Signal,type StatusMap,type Pulse} from "@/lib/chat-status";

const Activity=createContext<Record<string,string>>({});
export function ActivityProvider({ids,children}:{ids:string;children:ReactNode}){
 const [labels,setLabels]=useState<Record<string,string>>({});
 useEffect(()=>{
  if(!ids)return;
  const threads=new Set(ids.split(","));
  const seen:StatusMap=new Map();
  const tab=crypto.randomUUID();
  let seq=0,lastHello=0,current="";
  function send(kind:Pulse["kind"],thread?:string){
   if(kind!=="away"&&document.hidden)return;
   void fetch("/api/messages/status",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({tab,seq:++seq,kind,thread}),keepalive:kind==="away"}).catch(()=>{});
  }
  function render(){
   const now=Date.now();
   for(const [key,v] of seen)if(v.purge<=now)seen.delete(key);
   const next:Record<string,string>={};
   for(const thread of threads)next[thread]=status(seen,thread,now);
   const key=JSON.stringify(next);
   if(key!==current){current=key;setLabels(next)}
  }
  function receive(event:Event){
   const data=(event as CustomEvent<Signal>).detail;
   if(!threads.has(data.thread)||!record(seen,data,Date.now()))return;
   if(data.kind==="hello")send("online",data.thread);
   render();
  }
  function outgoing(event:Event){
   const {kind,thread}=(event as CustomEvent<Signal>).detail;
   if(threads.has(thread))send(kind,thread);
  }
  function leave(){send("away");lastHello=0}
  function hello(){
   if(document.hidden)return;
   if(Date.now()-lastHello<300)return;
   lastHello=Date.now();
   send("hello");
  }
  function visibility(){if(document.hidden)leave();else hello()}
  const heartbeat=setInterval(()=>send("online"),18000);
  const expire=setInterval(render,500);
  window.addEventListener("kr:activity",receive);
  window.addEventListener("kr:typing",outgoing);
  window.addEventListener("kr:ready",hello);
  window.addEventListener("pagehide",leave);
  window.addEventListener("pageshow",hello);
  document.addEventListener("visibilitychange",visibility);
  const initial=setTimeout(hello,900);
  return ()=>{
   clearTimeout(initial);clearInterval(heartbeat);clearInterval(expire);
   window.removeEventListener("kr:activity",receive);
   window.removeEventListener("kr:typing",outgoing);
   window.removeEventListener("kr:ready",hello);
   window.removeEventListener("pagehide",leave);
   window.removeEventListener("pageshow",hello);
   document.removeEventListener("visibilitychange",visibility);
   leave();
  };
 },[ids]);
 return <Activity.Provider value={labels}>{children}</Activity.Provider>;
}

export function ActivityLabel({id,compact=false}:{id:string;compact?:boolean}){
 const label=useContext(Activity)[id];
 if(!label)return null;
 return <span className="dm-activity" title={label==="Online"?"Online in Messages":"Typing a message"} aria-label={label}>
 <span aria-hidden="true"/>{compact&&label==="Online"?null:label}</span>;
}

export function useTyping(thread:string){
 const last=useRef(0),timer=useRef<number|undefined>(undefined);
 function signal(kind:"typing"|"stopped"){
  window.dispatchEvent(new CustomEvent("kr:typing",{detail:{thread,kind}}));
 }
 function stop(){
  clearTimeout(timer.current);
  if(last.current)signal("stopped");
  last.current=0;
 }
 useEffect(()=>{
  function clear(){
   clearTimeout(timer.current);
   if(last.current)window.dispatchEvent(new CustomEvent("kr:typing",{detail:{thread,kind:"stopped"}}));
   last.current=0;
  }
  document.addEventListener("visibilitychange",clear);
  return ()=>{document.removeEventListener("visibilitychange",clear);clear()};
 },[thread]);
 return (active:boolean)=>{
  if(!active)return stop();
  if(Date.now()-last.current>=1800){last.current=Date.now();signal("typing")}
  clearTimeout(timer.current);
  timer.current=window.setTimeout(stop,2500);
 };
}
