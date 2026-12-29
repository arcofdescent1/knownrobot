import "server-only";
import {readDiagnostic} from "./diagnostic";
import {parseArtifactUrl} from "./artifact-contract";
import {inspectArtifactForValidation} from "./artifact-importer";
import {buildWebValidation} from "./web-validator-contract";

export async function pinnedReport(input:URLSearchParams){
 const q=readDiagnostic("/validator?"+input);
 async function inspect(key:string){
  const source=parseArtifactUrl(q.get(key)!);
  const pin=q.get(key+"Pin")!.toLowerCase();
  const dataset=key==="paired"||q.get("mode")==="dataset";
  if(source.kind!=="repository"&&source.kind!==(dataset?"dataset":"model"))throw Error("Unexpected source");
  const record=await inspectArtifactForValidation(source,pin);
  if(record.revision.toLowerCase()!==pin)throw Error("Pin unavailable");
  return record;
 }
 const [a,b]=await Promise.all([inspect("source"),q.get("mode")==="compare"?inspect("paired"):undefined]);
 return buildWebValidation(a,b,q.get("mode")==="dataset");
}
