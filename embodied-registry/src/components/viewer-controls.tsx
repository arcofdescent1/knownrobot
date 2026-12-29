"use client";
import {Mail,Bell,LayoutDashboard,UserRound,Settings,LogOut} from "lucide-react";
import {LiveInbox} from "./live-inbox";
import {MemberAvatar} from "./member-avatar";
import Link from "next/link";
import { useState } from "react";
import { signOut } from "@/app/auth-actions";
import type { ViewerShell } from "@/lib/viewer-shell";
function Badge({count}:{count:number}){return count?<span className="nav-badge" aria-label={`${count} unread`}>{count>99?"99+":count}</span>:null}
export function ViewerControls({initialViewer}:{initialViewer:ViewerShell|null}){return <AccountLinks key={initialViewer?.id} initialViewer={initialViewer}/>;}
function AccountLinks({initialViewer}:{initialViewer:ViewerShell|null}){
const [viewer,setViewer]=useState<ViewerShell|null>(initialViewer);
const [previous, setPrevious]=useState(initialViewer);
if(previous!==initialViewer){
  setPrevious(initialViewer);
  setViewer(initialViewer);
}
if(!viewer)return <><Link className="login-link" href="/login">Log in</Link><Link className="primary-link" href="/signup">Sign up</Link></>;return <><LiveInbox viewer={viewer} update={setViewer}/><Link title="Messages" className="icon-link" href="/messages" aria-label={`Messages, ${viewer.unreadMessages} unread`}><Mail size={18} aria-hidden="true"/><Badge count={viewer.unreadMessages}/></Link><Link title="Notifications" className="icon-link" href="/notifications" aria-label={`Notifications, ${viewer.unreadNotifications} unread`}><Bell size={18} aria-hidden="true"/><Badge count={viewer.unreadNotifications}/></Link><details className="account-menu"><summary aria-label="Open account menu"><MemberAvatar src={viewer.photo} name={viewer.displayName||viewer.handle||viewer.avatar}/></summary><div className="account-popover"><strong>{viewer.displayName||viewer.handle||viewer.email}</strong><span>{viewer.handle?`@${viewer.handle}`:viewer.email}</span><Link href="/dashboard"><LayoutDashboard size={17} aria-hidden="true"/>Dashboard</Link>{viewer.handle?<Link href={`/people/${viewer.handle}`}><UserRound size={17} aria-hidden="true"/>Public profile</Link>:<Link href="/settings/profile"><UserRound size={17} aria-hidden="true"/>Complete profile</Link>}<Link href="/messages"><Mail size={17} aria-hidden="true"/>Messages <Badge count={viewer.unreadMessages}/></Link><Link href="/notifications"><Bell size={17} aria-hidden="true"/>Notifications <Badge count={viewer.unreadNotifications}/></Link><Link href="/settings/profile"><Settings size={17} aria-hidden="true"/>Settings</Link><form action={signOut}><button type="submit"><LogOut size={17} aria-hidden="true"/>Sign out</button></form></div></details></>}
