import {RdaInspector} from "./rda-inspector";
import type { WebValidationResult } from "@/lib/web-validator-contract";
import type { Policy } from "@/lib/inspectors";

function Features({items}:{items:Policy["features"]}) {
  return <div>{items.map(f=><div className="spec-row" key={f.direction+":"+f.key}>
    <div><strong>{f.key}</strong><small>{f.direction} · {f.dtype || "type unknown"}{f.visual?" · camera":""}</small></div>
    <div><code>{f.shape ? JSON.stringify(f.shape) : "Shape unknown"}</code>{f.axes && <small>{f.axes}</small>}</div>
  </div>)}</div>;
}

function Facts({items}:{items:Record<string,string|number|undefined>}) {
  return <dl>{Object.entries(items).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value || "Unknown"}</dd></div>)}</dl>;
}

export function InspectionDetails({result}:{result:WebValidationResult}) {
  const {policy:p,dataset:d,comparison:rows} = result;
  if (!p && !d) return null;
  return <div className="inspection">
    {rows && <section>
      <h3>Declared compatibility</h3>
      <div className="check-counts">{(["match","review","mismatch","unknown"] as const).map(s=><strong key={s} data-state={s}>{rows.filter(r=>r.status===s).length} {s}</strong>)}</div>
      <p>Read each row as policy → dataset. A match covers only the listed metadata. Confirm preprocessing, normalization, camera views and control semantics with a sample.</p>
      {rows.map((r,i)=><div key={i} className="spec-row">
        <div><strong>{r.key}</strong><small><code>{r.expected} → {r.observed}</code></small></div>
        <div><strong data-state={r.status}>{r.status}</strong><small>{r.reason}</small></div>
      </div>)}
    </section>}
    {d && <RdaInspector key={d.repository+"@"+d.revision} dataset={d}/>}
    {p && <section><h3>Policy inspector</h3>
      {p.path && <a href={result.source.url+"/blob/"+result.source.revision+"/"+p.path}>{p.path} ↗</a>}
      <Facts items={{Architecture:p.architecture,"Chunk size":p.chunk,"Action steps":p.actionSteps,"FPS":p.fps,Normalization:p.normalization.join(" · "), "Dependencies (up to 24)":p.dependencies.join(", ")}}/>
      {p.warnings.map(w=><p key={w}>{w}</p>)}<Features items={p.features}/>
    </section>}
    {d && <section><h3>Dataset inspector</h3>
      <a href={d.revisionUrl}>{d.repository} · {d.revision.slice(0,12)} ↗</a>
      {d.path && <> · <a href={d.revisionUrl.replace("/tree/","/blob/")+"/"+d.path}>{d.path} ↗</a></>}
      <Facts items={{Format:d.version,Robot:d.robot,FPS:d.fps,Episodes:d.episodes,Frames:d.frames,"meta/stats.json":d.stats}}/>
      {d.warnings.map(w=><p key={w}>{w}</p>)}<Features items={d.features}/>
    </section>}
    <h3>{rows?"Policy metadata coverage":"Metadata coverage"}</h3>
  </div>;
}
