// Read only the structural fields needed for a local, non-authoritative preview.
export const maxBytes = 16 * 1024 * 1024;
export const verdicts = ["PASS","REVIEW","EXCLUDE","UNVERIFIABLE"] as const;
type Verdict = typeof verdicts[number];
type Target = {repository:string;revision:string;episodes?:number;frames?:number};
export type Declaration = {repository:string;revision:string;scope:string};
const names = new Set(("missing_dropout invalid_values schema_consistency timestamp_validity joint_limit video_frame_integrity video_freeze video_timestamp_alignment video_stream_presence numeric_sanity sensor_synchronization sampling_jitter velocity_acceleration action_discontinuity visual_quality video_stream_span_consistency video_stream_temporal_offset video_stream_temporal_drift idle_ratio distribution coverage temporal_structure pii_scan").split(" "));

function requireField(ok:unknown, message:string):asserts ok {
  if(!ok) throw new Error(message);
}
function obj(value:unknown): Record<string,unknown> {
  requireField(value && typeof value==="object" && !Array.isArray(value),"Missing or invalid report section. Export the complete RDA JSON report.");
  return value as Record<string,unknown>;
}
function count(n:unknown,min=0){
  requireField(typeof n==="number" && Number.isSafeInteger(n) && n>=min,"Invalid episode, frame or check count.");
  return n;
}
function checkList(value:unknown, expected:number[]){
  requireField(Array.isArray(value) && value.length===expected.length,"Episode lists disagree with verdicts.");
  const listed=new Set(value);
  requireField(listed.size===value.length && expected.every(id=>listed.has(id)), "Episode lists disagree with verdicts.");
}

export function parseRda(text:string){
  requireField(text.length<=maxBytes && new TextEncoder().encode(text).length<=maxBytes,"Report exceeds 16 MiB. Export a smaller subset.");
  let raw:unknown;
  try {raw=JSON.parse(text)} catch {throw new Error("Invalid JSON. Choose the original RDA report file.")}
  const r=obj(raw);
  requireField(r.report_schema_version==="1.5","Unsupported report schema. Use RDA report schema 1.5.");
  requireField(typeof r.tool_version==="string" && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(r.tool_version),"Missing or invalid RDA tool version.");
  requireField(typeof r.audit_effective==="boolean","Audit effectiveness is missing.");
  const dataset=obj(r.dataset), summary=obj(r.summary), declared=obj(summary.verdict_counts);
  const episodes=count(dataset.num_episodes,1), frames=count(dataset.total_frames,1);
  const rows=r.episodes;
  requireField(Array.isArray(rows) && rows.length>0 && rows.length<=100000 && rows.length===summary.total_episodes && rows.length<=episodes,"Empty or inconsistent episode coverage.");
  const ids=new Set<number>();
  const groups:Record<Verdict,number[]>={PASS:[],REVIEW:[],EXCLUDE:[],UNVERIFIABLE:[]};
  const metrics=new Map<string,{flagged:number;unavailable:number}>();
  let observed=0, assessed=0, slots=0, errors=0;
  for(const item of rows){
    const row=obj(item), index=count(row.episode_index);
    requireField(index<episodes && !ids.has(index),"Duplicate or out-of-range episode index.");
    ids.add(index);
    observed+=count(row.num_frames);
    requireField(Number.isSafeInteger(observed) && observed<=frames,"Audited frames exceed dataset totals.");
    const v=row.verdict;
    requireField(typeof v==="string" && Object.hasOwn(groups,v),"Unknown episode verdict.");
    groups[v as Verdict].push(index);
    for(const [key,value] of Object.entries(obj(row.metrics))){
      const m=obj(value);
      const status=obj(m.assessment).status;
      requireField(typeof status==="string" && ["pass","review","exclude","skipped","na","unverifiable","error","fail"].includes(status) &&
        (m.availability==="available" || m.availability==="not_available" || m.availability==="error"),"Invalid metric assessment.");
      const name=names.has(key)?key.replaceAll("_"," "):"Other metrics";
      const line=metrics.get(name)??{flagged:0,unavailable:0};
      slots++;
      if(m.availability==="error" || status==="error") errors++;
      if(m.availability!=="available" || ["na","skipped","unverifiable","error"].includes(status)) line.unavailable++;
      else {
        assessed++;
        if(status!=="pass") line.flagged++;
      }
      metrics.set(name,line);
    }
  }
  requireField(rows.length!==episodes || observed===frames,"Full episode list does not match the declared frame total.");
  requireField(Object.keys(declared).every(k=>Object.hasOwn(groups,k)) &&
    verdicts.every(k=>declared[k]===groups[k].length),"Verdict counts disagree with the episodes.");
  requireField(typeof summary.pass_rate==="number" && Math.abs(summary.pass_rate-groups.PASS.length/rows.length)<1e-8,"Pass rate disagrees with the episodes.");
  checkList(summary.review_episodes,groups.REVIEW);
  checkList(summary.exclude_episodes,groups.EXCLUDE);
  checkList(summary.unverifiable_episodes,groups.UNVERIFIABLE);
  if(r.unverifiable_episodes!==undefined)checkList(r.unverifiable_episodes,groups.UNVERIFIABLE);
  const missing=obj(r.skipped_by_missing_dep);
  const skipped=Object.values(missing).reduce<number>((total,n)=>total+count(n),0);
  requireField(Number.isSafeInteger(skipped) && skipped<=slots,"Skipped checks exceed reported metrics.");
  requireField(slots>0 || !r.audit_effective,"Missing episode metrics.");
  return {tool:r.tool_version,errors,effective:r.audit_effective,episodes,frames,observed,audited:rows.length,
    groups,skipped,missingAv:missing.av===undefined?0:count(missing.av),assessed,
    metrics:[...metrics].filter(([,m])=>m.unavailable||m.flagged).map(([name,m])=>({name,...m}))};
}
export type Audit=ReturnType<typeof parseRda>;

export function coverage(a:Audit,t:Target,d:Declaration){
  const repo=d.repository.trim(),rev=d.revision.trim().toLowerCase();
  if(repo && repo!==t.repository || rev && (!/^[a-f0-9]{40}$/.test(rev)||rev!==t.revision.toLowerCase()))
    return "Mismatch - check the dataset repository and full revision.";
  if((t.episodes!==undefined && a.episodes!==t.episodes)||(t.frames!==undefined && a.frames!==t.frames))
    return "Mismatch - report dataset totals differ from the pinned metadata.";
  if(!t.episodes || !t.frames)return "Unverified - missing pinned dataset totals.";
  if(!repo || !rev || !d.scope)return "Unverified - declare the audited source and scope.";
  if(d.scope!=="full")return "Partial - declared subset only.";
  if(a.audited!==t.episodes||a.observed!==t.frames)return "Partial - the report does not cover the whole dataset.";
  return "Declared source and totals match. Content and provenance remain unverified.";
}
