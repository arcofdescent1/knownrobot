import type {Row} from "./inspectors";

export const checks = {
 padding: ["Inspect the padding mask","Print the keys of one raw sample and the batch after collation. Look for action_is_pad or pad.time.action. Compare the mask length and meaning with the action window before changing the key.","lerobot-action-is-pad"],
 camera: ["Check camera names and viewpoints","Compare the policy’s observation.images keys with a single labeled frame from each input. If wrist and overhead views differ, a rename alone cannot fix the mismatch.","so101-camera-key-mismatch"],
 layout: ["Check one decoded frame","Compare the processed tensor with the expected shape. For HWC → CHW, verify that frame[y, x, c] maps to tensor[c, y, x] before normalization. Reshaping alone can scramble pixels.","lerobot-chw-hwc"],
 timing: ["Find the control rate","Read the command frequency in the runner configuration. Compare it with recorded FPS and check resampling. Chunk size counts actions and cannot establish a frequency.","act-chunk-size-vs-fps"],
 version: ["Compare reader and dataset versions","Read codebase_version in meta/info.json at the resolved dataset revision. In the failing environment run python -m pip show lerobot. Check the version pair before migrating data.",""],
 index: ["Locate the failing lookup","Find the final failing line and compare the requested index with the available rows. For a dataset lookup, check the resolved revision, split and episode boundaries. This exception alone does not identify a cause.","aloha-episode-length"],
 processor: ["Check the checkpoint bundle","Inspect the pinned repository for processor configuration and the loader’s expected filenames. Compare with the training revision before replacing any files.","diffusion-pusht-missing-policy-preprocessor"],
 action: ["Trace the action vector","Compare the stored action shape with the processed target and the output adapter. Record names, order, units and padding. Do not trim values just to make dimensions agree.","xvla-libero-action-width"],
 missing: ["Trace the missing feature","Compare a raw sample’s keys with the keys after preprocessing. Identify where the expected feature is added, renamed or lost. Compare a single batch before changing mappings.","pusht-keypoints-missing-environment-state"],
 unknown: ["Narrow down the failure","Find the last exception and the first line in your own code that triggered it. Record the library version, expected input and actual shape. For loading errors, compare the two pinned repositories below.",""]
} as const;
export type Issue=keyof typeof checks;
export function diagnose(raw:string):Issue{
 const s=raw.slice(-12000).toLowerCase();
 if(/action_is_pad|pad\.time\.action|padding mask/.test(s))return "padding";
 if(/policy_preprocessor|policy_postprocessor/.test(s))return "processor";
 if(/chw|hwc|channel[s -]?(?:first|last)/.test(s))return "layout";
 if(/camera|image features? name|observation\.images\./.test(s))return "camera";
 if(/indexerror|out.of.bounds|index out of range/.test(s))return "index";
 if(/codebase_version|dataset.*(?:version|v[23]\.)|lerobot.*version/.test(s))return "version";
 if(/action.*(?:width|shape|size|dimension)|(?:shape|width).*action/.test(s))return "action";
 if(/\bfps\b|control (rate|frequency)|chunk_size/.test(s))return "timing";
 if(/keyerror|missing feature/.test(s))return "missing";
 return "unknown";
}
export function guide(issue:Issue){
 return issue==="version"?"/lerobot-dataset-version-compatibility":issue==="unknown"?"/field-notes":"/field-notes/"+checks[issue][2];
}
export function privateQuery(s:string){
 if(/^[\w.-]+\/[\w.-]+$/.test(s)&&!s.includes("hf_"))return false;
 return /traceback|(?:error|exception)\s*:|[\r\n@]|file ["']|[\\/]|(?:bearer|password|token|secret|api.key)\b|hf_[a-z0-9]{12,}/i.test(s)||s.length>100;
}
export function priorities(rows:Row[]){
 const order={mismatch:0,review:1,unknown:2,match:3};
 return rows.filter(r=>r.status!=="match").sort((a,b)=>order[a.status]-order[b.status]).map(row=>{
  const issue:Issue=row.key==="Rate (Hz)"?"timing":/CHW|HWC/.test(row.reason)?"layout":/image|camera/i.test(row.key)?"camera":row.key==="action"?"action":"missing";
  return {row,issue};
 });
}
