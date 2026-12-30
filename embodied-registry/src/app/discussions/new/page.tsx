import {checks,type Issue} from "@/lib/doctor";
import {boardKey} from "@/lib/forum";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Composer } from "@/components/discussion-composer";
import { listArtifacts } from "@/lib/artifact-reader";
import { getFieldNote } from "@/lib/field-notes";
import { getSessionClient } from "@/lib/supabase/session";
import { notFound } from "next/navigation";

export const metadata = { title:"Ask a robotics question — Known Robot", robots:{index:false} };
export default async function Ask({searchParams}:{searchParams:Promise<{issue?:string;board?:string;check?:string;note?:string;artifact?:string;kind?:string}>}) {
  const q = await searchParams;
  const note = q.note ? getFieldNote(q.note) : undefined;
  if(q.note && !note) notFound();
  const [client, records] = await Promise.all([getSessionClient(),listArtifacts()]);
  const user = (await client?.auth.getUser())?.data.user;
  const profile = user && client ? (await client.from("profiles").select("handle").eq("id",user.id).maybeSingle()).data : null;
  const artifact = records.find(r=>r.slug===q.artifact);
  if(q.artifact && !artifact) notFound();
  const kind = q.kind === "reproduction_request" ? q.kind : "compatibility_question";
  const query = new URLSearchParams({kind});
  const board=boardKey(q.board);
  const issue=typeof q.issue==="string"&&Object.hasOwn(checks,q.issue)?q.issue as Issue:undefined;
  if(issue)query.set("issue",issue);
  if(board)query.set("board",board);
  if(note) query.set("note",note.slug);
  if(artifact) query.set("artifact",artifact.slug);
  if(typeof q.check==="string" && /^[a-f0-9-]{36}$/.test(q.check))query.set("check",q.check);
  const path = "/discussions/new?"+query;
  return <><SiteHeader/><main className="app-page narrow-app">
    <Link href="/discussions">← Discussions</Link>
    <header className="app-heading"><div><p className="eyebrow">Community help</p>
    <h1>{kind==="reproduction_request"?"Request a reproduction":"Ask a question"}</h1>
    {note && <p>About <Link href={"/field-notes/"+note.slug}>{note.title}</Link></p>}
    <p>Include your setup, what you expected and what happened. Remove credentials, device IDs and private links.</p></div></header>
    <Composer issue={issue} board={board} key={path} path={path} note={note?.slug} kind={kind} selected={artifact?.id}
      records={records.map(({id,title})=>({id,title}))}
      signedIn={!!user?.email_confirmed_at} handle={profile?.handle}/>
  </main></>;
}
