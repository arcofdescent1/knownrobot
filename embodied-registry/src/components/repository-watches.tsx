import Link from "next/link";
import { changeWatch } from "@/app/watch-actions";
import { getServiceSupabaseClient } from "@/lib/supabase/server";

export async function RepositoryWatches({account,query}:{account:string;query:Record<string,string|string[]|undefined>}) {
  const response=await getServiceSupabaseClient()?.from("repository_watches")
    .select("id,source_url,head,seen,unread,checked_at").eq("account_id",account)
    .order("unread",{ascending:false}).order("checked_at",{ascending:false});
  const messages=new Map([["started","Repository is on your watchlist."],["stopped","Watch stopped."],
    ["read","Revision acknowledged."],["error","Could not update this watch. Check the public URL or refresh and try again."]]);
  const repo=typeof query.repository==="string"?query.repository:"";
  const pin=typeof query.pin==="string" && /^[a-f0-9]{40,64}$/.test(query.pin)?query.pin:"";
  return <section className="watch-panel"><h2>Repository watches</h2>
    <p>Check a public GitHub default branch or Hugging Face main revision daily. Changes appear here and in your notification count. Your saved reports keep their original pins.</p>
    {messages.has(String(query.watch)) && <p role="status">{messages.get(String(query.watch))}</p>}
    <form action={changeWatch} className="web-validator-form" key={repo}>
      <label>Repository URL<input type="url" name="repository" required defaultValue={repo} placeholder="https://huggingface.co/lerobot/diffusion_pusht" readOnly={!!repo && !!pin}/></label>
      {repo && pin && <><input type="hidden" name="pin" value={pin}/><p>Compare against {pin.slice(0,12)}. <a href="/notifications">Choose another source</a></p></>}
      <button name="operation" value="start">Watch repository</button>
    </form>
    {!response || response.error ? <p role="alert">Watchlist unavailable.</p> : response.data.map(w=><article key={w.id}>
      <h3><a href={w.source_url}>{w.source_url.split("://")[1]}</a></h3>
      <p>{w.unread ? "Revision changed" : "Watching"} · Checked {new Date(w.checked_at).toISOString().slice(0,16).replace("T"," ")} UTC</p>
      <p>{w.unread && <><a href={w.source_url+"/tree/"+w.seen}>{w.seen.slice(0,12)}</a> → </>}<a href={w.source_url+"/tree/"+w.head}>{w.head.slice(0,12)} ↗</a></p>
      {w.unread && <p><Link href={"/developers/diagnostics?"+new URLSearchParams({url:w.source_url,before:w.seen,after:w.head})}>Compare revision impact →</Link> Review the changed files before updating your pin. A new commit alone does not establish a compatibility change.</p>}
      <form action={changeWatch}><input type="hidden" name="id" value={w.id}/><input type="hidden" name="pin" value={w.head}/>
        {w.unread && <button name="operation" value="read">Mark revision read</button>}
        <button name="operation" value="stop">Stop watching</button>
      </form>
    </article>)}
  </section>;
}
