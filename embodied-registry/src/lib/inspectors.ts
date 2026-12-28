import type { ValidationInput } from "./web-validator-contract";

type Dict = Record<string, unknown>;
function object(value: unknown): Dict | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Dict;
}
function label(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0,128) : undefined;
}
function positive(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}
function metadata(input: ValidationInput, paths: string[]) {
  const warnings: string[] = [];
  for (const path of paths) {
    const file = input.files.find(f => f.path === path);
    if (!file) continue;
    try {
      const data = object(JSON.parse(file.text ?? ""));
      if (data) return {data, path, warnings};
    } catch { /* Report unusable declarations without echoing file content. */ }
    warnings.push(path + ": " + (file.omitted || "invalid JSON object"));
  }
  return {data:{} as Dict, path:undefined, warnings};
}

function features(raw: unknown, direction: "input"|"output"|"dataset") {
  const entries = Object.entries(object(raw) ?? {});
  const items = entries.slice(0,48).map(([key,value]) => {
    const feature = object(value);
    const dims = feature?.shape ?? value;
    const shape = Array.isArray(dims) && dims.length && dims.length <= 8 &&
      dims.every(d => Number.isSafeInteger(d) && d > 0) ? dims as number[] : undefined;
    const dtype = label(feature?.dtype ?? feature?.type);
    const visual = /^(visual|image|video)$/i.test(dtype ?? "") || /^observation\.images?(\.|$)/.test(key);
    const names = feature?.names;
    const labels = Array.isArray(names) ? names : object(names)?.motors;
    const axes = Array.isArray(labels) ? labels.slice(0,12).map(n => label(n)?.slice(0,32)).filter(Boolean).join(", ") : "";
    return {key,direction,dtype,shape,visual,axes};
  });
  return {items, truncated:entries.length > items.length};
}
export function inspectPolicy(input: ValidationInput) {
  const {data,path,warnings} = metadata(input,["policy_config.json","config.json"]);
  const config = object(data.policy) ?? data;
  const inputs = features(config.input_features ?? config.input_shapes,"input");
  const outputs = features(config.output_features ?? config.output_shapes,"output");
  const dependencies: string[] = [];
  for (const file of input.files) {
    if (!file.text || !["requirements.txt","pyproject.toml"].includes(file.path)) continue;
    const block = file.path === "requirements.txt" ? file.text :
      file.text.match(/^\s*dependencies\s*=\s*\[([\s\S]*?)\]\s*$/m)?.[1]?.replace(/["']/g,"").replace(/,\s*(?=[a-z])/gi,"\n") ?? "";
    for (const line of block.split("\n")) {
      const spec = line.trim().split(/[;#]/)[0].trim();
      if (/^[\w][\w.-]*(?:\[[\w,-]+\])?(?:\s*[=<>!~]+\s*[\w.*+-]+(?:,\s*[=<>!~]+\s*[\w.*+-]+)*)?$/.test(spec))
        dependencies.push(spec.slice(0,100));
      if (dependencies.length >= 24) break;
    }
  }
  const normalization = Object.entries(object(config.normalization_mapping) ?? {}).slice(0,10)
    .filter(([,v])=>label(v)).map(([k,v])=>k.slice(0,40)+" "+label(v));
  if (!inputs.items.length || !outputs.items.length) warnings.push("Incomplete input or output schema. Check the policy configuration and processors.");
  if (inputs.truncated || outputs.truncated) warnings.push("Only the first 48 features per direction are inspected.");
  return {path,warnings,architecture:label(config.type ?? config.model_type ?? config.name) ??
    (Array.isArray(config.architectures) ? label(config.architectures[0]) : undefined),
    chunk:positive(config.chunk_size), actionSteps:positive(config.n_action_steps),
    fps:positive(config.fps), normalization, dependencies:dependencies.slice(0,24),
    features:[...inputs.items,...outputs.items]};
}

export function inspectDataset(input: ValidationInput) {
  const {data,path,warnings} = metadata(input,["meta/info.json","dataset_info.json"]);
  const schema = features(data.features,"dataset");
  if (!schema.items.length) warnings.push("No readable feature map. Check meta/info.json at this revision.");
  if (schema.truncated) warnings.push("Only the first 48 dataset features are shown. Other keys remain unknown.");
  const stats = input.files.find(f=>f.path==="meta/stats.json");
  return {repository:input.repository, revision:input.revision, revisionUrl:input.revisionUrl,
    path,warnings,version:label(data.codebase_version),robot:label(data.robot_type),
    fps:positive(data.fps),episodes:positive(data.total_episodes),frames:positive(data.total_frames),
    stats:stats?.text ? "File present" : stats?.omitted ?? "Not observed",
    features:schema.items,truncated:schema.truncated};
}

export type Policy = ReturnType<typeof inspectPolicy>;
export type Dataset = ReturnType<typeof inspectDataset>;
export type Row = {key:string; expected:string; observed:string; status:"match"|"mismatch"|"review"|"unknown"; reason:string};
export function compare(policy:Policy,dataset:Dataset) {
  const rows: Row[] = [];
  for (const p of policy.features) {
    const d = dataset.features.find(f=>f.key===p.key);
    const a = p.shape, b = d?.shape;
    const row = {key:p.key,expected:a ? JSON.stringify(a) : "Unknown",observed:b ? JSON.stringify(b) : d ? "Unknown" : "Not listed"};
    if (!d && dataset.features.length && !dataset.truncated)
      rows.push({...row,status:"mismatch",reason:"Key absent. Check renaming and derived features in the processor."});
    else if (!a || !b) rows.push({...row,status:"unknown",reason:"Both shape declarations are needed."});
    else if (p.visual !== d?.visual) rows.push({...row,status:"review",reason:"Confirm feature types before mapping these keys."});
    else if (a.join() === b.join()) rows.push({...row,status:"match",reason:"Key and dimensions agree. Verify units, order and meaning."});
    else if (p.visual && a.length===3 && [a[1],a[2],a[0]].join()===b.join())
      rows.push({...row,status:"review",reason:"Possible CHW to HWC layout difference. Check the decoded, preprocessed tensor."});
    else rows.push({...row,status:"mismatch",reason:p.visual ? "Dimensions differ. Check resize, crop and channel transforms." : "Dimensions differ. Inspect feature mapping and channel order."});
  }
  for (const direction of ["input","output"]) {
    if (!policy.features.some(f=>f.direction===direction))
      rows.push({key:"Policy "+direction,expected:"Unknown",observed:"—",status:"unknown",reason:"No declared features to compare."});
  }
  rows.push({key:"Rate (Hz)",expected:String(policy.fps ?? "Unknown"),observed:String(dataset.fps ?? "Unknown"),
    status:!policy.fps || !dataset.fps ? "unknown" : policy.fps===dataset.fps ? "match" : "review",
    reason:"Verify playback timing and any resampling. Chunk length is not a frequency."});
  return rows;
}
