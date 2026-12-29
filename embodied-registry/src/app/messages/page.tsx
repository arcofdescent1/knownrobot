import {Lookup,Preferences} from "./organize";
import {MessageActions} from "./actions";
import {attachments} from "@/lib/dm-file";
import "./messages.css";
import {ActivityProvider,ActivityLabel} from "./activity";
import {Photo} from "./media";
import {Download,Check,CheckCheck} from "lucide-react";
import {ArrowLeft,Box,LockKeyhole,MessagesSquare,FileText,ArrowUpRight} from "lucide-react";
import {Sidebar,Popup,Composer,History} from "./inbox";
import {MemberAvatar} from "@/components/member-avatar";
import { SharedWork } from "@/components/shared-work";
import Link from "next/link";
import { ActionEmptyState } from "@/components/action-empty-state";
import { SiteHeader } from "@/components/site-header";
import { AccountNav } from "@/components/account-nav";
import { MessageReadReceipt } from "@/components/message-read-receipt";
import { ConversationResponseForm, ConversationSafetyForm,  } from "@/components/community-forms";
import { requireIdentity } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";
export const metadata=pageMetadata("/messages","Messages — Known Robot","Consent-based private artifact coordination.",{index:false});
export const dynamic="force-dynamic";
const one=<T,>(value:T|T[]|null|undefined)=>Array.isArray(value)?value[0]:value;
export default async function MessagesPage({searchParams}:{searchParams:Promise<{conversation?:string;person?:string;focus?:string}>}){const query=await searchParams;const{user}=await requireIdentity("/messages?"+new URLSearchParams({...(query.person?{person:query.person}:{}),...(query.conversation?{conversation:query.conversation}:{})}));const service=getServiceSupabaseClient();if(!service)throw new Error("Message service unavailable.");const through = new Date().toISOString();
 const conversationFields="id,requester_id,recipient_id,status,updated_at,requester_muted,recipient_muted,requester_pinned,recipient_pinned,requester_reminder,recipient_reminder,requester_archived,recipient_archived,requester:profiles!message_conversations_requester_id_fkey(handle,display_name,avatar_url),recipient:profiles!message_conversations_recipient_id_fkey(handle,display_name,avatar_url),artifacts(slug,title),direct_messages(body,created_at)";
 const [profile,conversations,unread,shared,priority]=await Promise.all([
 service.from("profiles").select("handle").eq("id",user.id).maybeSingle(),
 service.from("message_conversations").select(conversationFields)
 .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`).order("updated_at",{ascending:false}).limit(100)
 .order("created_at",{referencedTable:"direct_messages",ascending:false}).limit(1,{referencedTable:"direct_messages"}),
 service.from("direct_messages").select("conversation_id").eq("recipient_id",user.id).is("read_at",null),
 service.rpc("shared_contributors",{viewer:user.id}),
 service.from("message_conversations").select(conversationFields)
 .or(["requester","recipient"].flatMap(role=>["pinned.eq.true","reminder.not.is.null"].map(flag=>`and(${role}_id.eq.${user.id},${role}_${flag})`)).join(","))
 .order("updated_at",{ascending:false}).order("created_at",{referencedTable:"direct_messages",ascending:false}).limit(1,{referencedTable:"direct_messages"})
 ]);
 if(conversations.error)throw conversations.error;
 for(const chat of priority.data??[])if(!conversations.data.some(c=>c.id===chat.id))conversations.data.push(chat);
 const ids=new Set(unread.data?.map(r=>r.conversation_id));
 const older=query.conversation&&!conversations.data.some(c=>c.id===query.conversation)&&/^[a-f0-9-]{36}$/i.test(query.conversation)?await service.from("message_conversations").select(conversationFields).eq("id",query.conversation).or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at",{referencedTable:"direct_messages",ascending:false}).limit(1,{referencedTable:"direct_messages"}).maybeSingle():null;
 if(older?.data)conversations.data.push(older.data);
 const rows=conversations.data.map(c=>{
  const other=one(c.requester_id===user.id?c.recipient:c.requester);
  const artifact=one(c.artifacts);
  return {id:c.id,pinned:c.requester_id===user.id?c.requester_pinned:c.recipient_pinned,muted:c.requester_id===user.id?c.requester_muted:c.recipient_muted,
   archived:c.requester_id===user.id?c.requester_archived:c.recipient_archived,name:other?.display_name||other?.handle||"Contributor",handle:other?.handle||"",photo:other?.avatar_url,
   title:artifact?.title||"Shared artifact",slug:artifact?.slug,status:c.status,incoming:c.recipient_id===user.id,
   excerpt:c.direct_messages[0]?.body.slice(0,110)||c.status,updated:c.updated_at,request:c.status==="pending",unread:ids.has(c.id)||!!(c.requester_id===user.id?c.requester_reminder:c.recipient_reminder)};
 });
 const selected=rows.find(r=>r.id===query.conversation);
 const messages=selected?await service.from("direct_messages").select("id,sender_id,body,created_at,read_at,pinned_at,reply_to,sender_reaction,recipient_reaction,deleted_at,edited_at,attachment_name,attachment_bytes,attachment_type,extra_files").eq("conversation_id",selected.id).order("created_at",{ascending:false}).limit(500):{data:[],error:null};
 if(messages.error)throw messages.error;
 const history=messages.data.reverse();
 const pins=selected?await service.from("direct_messages").select("id,conversation_id,body").eq("conversation_id",selected.id).not("pinned_at","is",null).is("deleted_at",null).order("pinned_at",{ascending:false}):null;
 if(selected&&query.focus&&/^[a-f0-9-]{36}$/i.test(query.focus)&&!history.some(m=>m.id===query.focus)){
  const {data}=await service.from("direct_messages").select("id,sender_id,body,created_at,read_at,pinned_at,reply_to,sender_reaction,recipient_reaction,deleted_at,edited_at,attachment_name,attachment_bytes,attachment_type,extra_files").eq("conversation_id",selected.id).eq("id",query.focus).maybeSingle();
  if(data)history.unshift(data);
 }
 const snippets:Record<string,string>={};
 const replies:Record<string,string[]>={};
 for(const m of history){
  snippets[m.id]=(m.sender_id===user.id?"You":selected?.name)+": "+m.body.slice(0,85);
  if(m.reply_to)(replies[m.reply_to]??=[]).push(m.id);
 }
 return <><SiteHeader/><main className="app-page dm-app"><AccountNav/>
 <div className="dm-row dm-title"><h1>Messages</h1>
 <Popup initial={!!query.person}>{profile.data?.handle?<SharedWork rows={shared.data||[]} initial={query.person}/>:<p><Link href="/settings/profile?next=%2Fmessages">Complete your profile</Link> to request a conversation.</p>}</Popup></div>
 <ActivityProvider ids={rows.filter(r=>r.status==="accepted").map(r=>r.id).sort().join(",")}>
 <div className={"dm-work"+(selected?" dm-open":"")}>
 <Sidebar rows={rows} key={selected?.id+String(selected?.status)+String(selected?.archived)} selected={selected?.id}/>
 {selected?<section className="dm-thread" key={selected.id}>
 <MessageReadReceipt conversationId={selected.id} through={through}/>
 <div className="dm-head"><Link href="/messages" className="dm-back" aria-label="Back to inbox"><ArrowLeft size={20}/></Link>
 <MemberAvatar name={selected.name} src={selected.photo}/>
 <div><strong>{selected.name}{selected.status==="accepted"&&<ActivityLabel id={selected.id}/>}</strong>{selected.handle&&<small>@{selected.handle}</small>}</div>
 <small><LockKeyhole size={14}/> Private</small>
 <Popup safety>{!selected.request&&<Preferences pinned={selected.pinned} id={selected.id} muted={selected.muted} archived={selected.archived}/>}{!["declined","closed"].includes(selected.status)&&<ConversationSafetyForm conversationId={selected.id}/>}</Popup></div>
 <div className="dm-context"><Box size={17}/>{selected.slug?<Link href={"/artifacts/"+selected.slug}>{selected.title} <ArrowUpRight size={14}/></Link>:selected.title}
 {!!pins?.data?.length&&<Lookup pins={pins.data.map(m=>({...m,excerpt:m.body.slice(0,140)}))}/>}
 <Link href={selected.slug?"/artifacts/"+selected.slug+"/discussions":"/discussions"} aria-label="Public discussions" title="Public discussions"><MessagesSquare size={18}/></Link></div>
 <History focus={query.focus} last={history.at(-1)?.id}>{history.map(m=><article data-focused={query.focus===m.id?"true":undefined} id={"message-"+m.id} key={m.id} className={m.sender_id===user.id?"dm-own":""}>
 {m.reply_to&&(snippets[m.reply_to]?<a className="dm-parent" href={"#message-"+m.reply_to}>↳ {snippets[m.reply_to]}</a>:<small>Earlier message</small>)}
 {(!m.attachment_name||m.body!=="Attachment: "+m.attachment_name)&&<p>{String(m.body).split(/(https:\/\/knownrobot\.com\/reports\?[^\s]+)/g).map((part,i)=>i%2?<a key={i} href={part}><FileText size={15}/> Open diagnostic report</a>:part)}</p>}
 {m.attachment_name&&(selected.status==="accepted"?attachments(m).map((file,index)=><div key={index}>
 {file.type.startsWith("image/")&&<Photo url={"/api/messages/files/"+m.id+"?part="+index} name={file.name}/>}
 <a className="dm-download" download={file.name} href={"/api/messages/files/"+m.id+"?part="+index}>
 <span><Download size={16}/> {file.name} · {Math.ceil(file.bytes/1024)} KiB</span></a></div>):<p>Attachment unavailable</p>)}
 <time dateTime={m.created_at}>{new Date(m.created_at).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"UTC"})} UTC{m.edited_at&&" · Edited"}{!m.deleted_at&&selected.status==="accepted"&&m.sender_id===user.id&&<span className="dm-receipt" title={m.read_at?"Read "+new Date(m.read_at).toUTCString():"Message sent"}>
 {m.read_at?<><CheckCheck size={15}/> Read</>:<><Check size={15}/> Sent</>}</span>}</time>
 {replies[m.id]&&<div className="dm-children">Replies {replies[m.id].map((child,i)=><a key={child} href={"#message-"+child}>{i+1}</a>)}</div>}
 {!m.deleted_at&&selected.status==="accepted"&&<MessageActions pinned={!!m.pinned_at} id={m.id} own={m.sender_id===user.id} body={m.body}
 mine={m.sender_id===user.id?m.sender_reaction:m.recipient_reaction} theirs={m.sender_id===user.id?m.recipient_reaction:m.sender_reaction}/>}
 </article>)}</History>
 {selected.request&&(selected.incoming?<ConversationResponseForm conversationId={selected.id}/>:<p>Waiting for recipient approval.</p>)}
 {selected.status==="accepted"?<Composer viewer={user.id} snippets={snippets} key={user.id+selected.id} id={selected.id}/>:!selected.request&&<p>Conversation {selected.status}.</p>}
 </section>:<div className="dm-empty"><MessagesSquare size={36}/><ActionEmptyState title={rows.length?"Choose a conversation":"Start with shared work"} description={rows.length?"Select a thread or review pending requests.":"Join a public discussion about an artifact. You can request a private conversation with someone working on it too."} actionHref="/discussions" actionLabel="Browse discussions"/></div>}
 </div></ActivityProvider></main></>
}
