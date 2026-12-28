"use client";
import Link from "next/link";
import {useState} from "react";
import {MessageRequestForm} from "./community-forms";
type Shared={handle:string;display_name:string;artifact_id:string;title:string};
export function SharedWork({rows,initial}:{rows:Shared[];initial?:string}){
 const [query,setQuery]=useState(initial||"");
 const matches=rows.filter(r=>[r.handle,r.display_name,r.title].join(" ").toLowerCase().includes(query.trim().replace(/^@/,"").toLowerCase()));
 return <section className="identity-form"><label>Find shared work<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Contributor or artifact"/></label>
 {matches.map(r=><details key={r.handle+r.artifact_id}><summary>@{r.handle} · {r.title}</summary>
 <MessageRequestForm artifactId={r.artifact_id} recipientHandle={r.handle}/></details>)}
 {!matches.length && <p>No eligible shared work found. Both people need activity on the same artifact. <Link href="/discussions">Browse public discussions →</Link></p>}</section>
}
