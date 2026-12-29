import {parseArtifactUrl} from "./artifact-contract";
import type {WebValidationResult} from "./web-validator-contract";
export function readDiagnostic(value:string) {
  const u=new URL(value,"https://knownrobot.com");
  if(u.origin!=="https://knownrobot.com" || u.pathname!=="/validator") throw Error("Invalid rerun");
  const params=u.searchParams;
  const mode=params.get("mode");
  if(!["policy","dataset","compare"].includes(mode||"")) throw Error("Invalid mode");
  const result=new URLSearchParams({mode:mode!});
  for(const name of mode==="compare"?["source","paired"]:["source"]){
    const source=parseArtifactUrl(params.get(name)||"");
    const revision=params.get(name+"Pin")||"";
    if(!/^[a-f0-9]{40}([a-f0-9]{24})?$/i.test(revision)) throw Error("Invalid revision");
    result.set(name,source.url);
    result.set(name+"Pin",revision);
  }
  return result;
}
export function diagnostic(report:WebValidationResult){
  const mode=report.comparison?"compare":report.policy?"policy":"dataset";
  const params=new URLSearchParams({mode,source:report.source.url,sourcePin:report.source.revision});
  if(report.comparison && report.dataset){
    params.set("paired",report.dataset.revisionUrl);
    params.set("pairedPin",report.dataset.revision);
  }
  const clean=readDiagnostic("/validator?"+params);
  const rerun="https://knownrobot.com/validator?"+clean;
  const issues=(report.comparison||[]).filter(r=>r.status!=="match").slice(0,6)
    .map(r=>[r.key.replace(/[^a-z0-9._ ()-]/gi,"").slice(0,64),r.status,r.expected+" → "+r.observed].join(" · "));
  const gaps=report.findings.filter(f=>f.status!=="found").slice(0,6).map(f=>f.code+" · "+f.status);
  const body=[report.schema+" · "+mode+" · metadata only",clean.get("source")+" @ "+clean.get("sourcePin"),
    ...(mode==="compare"?[clean.get("paired")+" @ "+clean.get("pairedPin")]:[]),
    report.summary.found+" of "+report.summary.total+" checks found",
    ...issues,...gaps,rerun].join("\n");
  const issue=["## Review pinned "+mode+" metadata","", "### Expected","[Describe the expected behavior.]","","### Observed",body,"","### Reproduce","Open the pinned inputs above and run the validator. Add the failing command, package versions and a redacted error if relevant.","","No robot trial or performance claim."].join("\n");
  return {issue,rerun,body,title:"How should I interpret this "+mode+" check for "+report.source.repository.slice(0,90)+"?"};
}
