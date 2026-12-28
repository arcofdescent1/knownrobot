import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
import {getPublicSupabaseClient} from "@/lib/supabase/server";
import {pageMetadata} from "@/lib/seo";
export const metadata=pageMetadata("/people","Find robotics contributors — Known Robot","Search public contributor profiles and find people to mention in a robotics discussion.",{index:false});
export default async function People({searchParams}:{searchParams:Promise<{q?:string}>}){
 const raw=(await searchParams).q;
 const term=typeof raw==="string"?raw.replace(/[^a-z0-9 -]/gi,"").trim().slice(0,48):"";
 const db=getPublicSupabaseClient();
 if(!db)throw Error("Directory unavailable.");
 let query=db.from("profiles").select("handle,display_name,bio").not("handle","is",null).order("handle").limit(50);
 if(term)query=query.or("handle.ilike.*"+term+"*,display_name.ilike.*"+term+"*");
 const {data,error}=await query;
 return <><SiteHeader/><main className="app-page narrow-app"><Link href="/discussions">← Discussions</Link>
 <h1>Find contributors</h1><p>Use @handle in a discussion to invite a contributor. Private contact requires shared artifact activity and consent.</p>
 <form className="identity-form"><label>Name or handle<input type="search" name="q" defaultValue={term}/></label><button>Search contributors</button></form>
 {data?.map(p=><article key={p.handle} className="discussion-root"><h2><Link href={"/people/"+p.handle}>{p.display_name} · @{p.handle}</Link></h2><p>{p.bio?.slice(0,150)}</p></article>)}
 {error?<p>Directory temporarily unavailable.</p>:!data?.length&&<p>No matching public profiles. <Link href="/discussions/new">Ask a public question →</Link></p>}</main></>
}
