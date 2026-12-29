import "server-only";
import {z} from "zod";
import {webValidatorRequestSchema} from "./web-validator-contract";
import {inspectArtifactForValidation} from "./artifact-importer";
import {impact} from "./revision-impact";

const revision=z.string().trim().min(1).max(160).regex(/^[a-zA-Z0-9_./-]+$/);
export const revisionFields={url:z.string().url().max(500),candidate_url:z.string().url().max(500).optional(),before:revision,after:revision,kind:z.enum(["policy","dataset"]).optional()};
export async function comparePublic(input:unknown){
 const {url,candidate_url,before,after,kind}=z.object(revisionFields).strict().parse(input);
 const parse=(source_url:string)=>webValidatorRequestSchema.parse({source_url}).source_url;
 const a=parse(url),b=parse(candidate_url||url);
 const dataset=kind?kind==="dataset":a.kind==="dataset";
 for(const s of [a,b])if(s.embeddedRevision||!["repository",dataset?"dataset":"model"].includes(s.kind))throw Error("Use same-kind repository roots");
 const [left,right]=await Promise.all([inspectArtifactForValidation(a,before,true),inspectArtifactForValidation(b,after,true)]);
 return impact(left,right,dataset);
}
