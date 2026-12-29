import {NextChecks} from "./robot-doctor";
import { watchLink } from "@/lib/repository-watch";
import { InspectionDetails } from "./inspection-details";
import Link from "next/link";
import type { ReactNode } from "react";
import type { WebValidationResult } from "@/lib/web-validator-contract";

import {ShareDiagnostic} from "./share-diagnostic";
export function ValidatorReport({ result, children }: { result: WebValidationResult; children?: ReactNode }) {
  return <div className="validator-result" aria-labelledby="validator-result-title">
      <header><div><p className="eyebrow">Pinned metadata result</p><h3 id="validator-result-title">{result.artifact.title}</h3><p><a href={result.source.revision_url} rel="noopener noreferrer">{result.source.repository} · {result.source.revision.slice(0, 12)} ↗</a></p></div><div className="validator-score"><strong>{result.summary.score}</strong><span>/ 100 {result.comparison ? "policy " : ""}metadata coverage</span></div></header>
      {result.comparison&&<NextChecks rows={result.comparison}/>}
      <ShareDiagnostic result={result}/><div className="validator-result-actions">{children}</div>
      <div id="comparison-rows"><InspectionDetails result={result} /></div>
      <div className="validator-summary"><strong>{result.summary.label}</strong><span>{result.summary.found} found</span><span>{result.summary.missing} missing</span><span>{result.summary.review} review</span></div>
      <ol className="validator-findings">{result.findings.map(finding => <li key={finding.code} className={`finding-${finding.status}`}><span className="finding-icon" aria-hidden="true">{finding.status === "found" ? "✓" : finding.status === "missing" ? "!" : "?"}</span><div><p><span>{finding.group}</span> · {finding.status}</p><h4>{finding.title}</h4><p>{finding.detail}</p>{finding.recommendation ? <p className="finding-recommendation"><strong>Next:</strong> {finding.recommendation}</p> : null}</div></li>)}</ol>
      <details><summary>{result.inspected_files.length} approved metadata file{result.inspected_files.length === 1 ? "" : "s"} inspected</summary><ul>{result.inspected_files.map(file => <li key={file.path}><code>{file.path}</code>{file.omitted ? ` — ${file.omitted}` : ""}</li>)}</ul></details>
      <p className="validator-result-boundary">{result.boundary}</p>
      <div className="validator-result-actions">{result.policy&&<Link href={"/my-robot?"+new URLSearchParams({source:result.source.url,sourcePin:result.source.revision})}>Compare with My Robot →</Link>}<Link href={watchLink(result.source.url,result.source.revision)}>Watch repository</Link>{result.comparison && result.dataset && <Link href={watchLink(result.dataset.revisionUrl.split("/tree/")[0],result.dataset.revision)}>Watch dataset</Link>}<Link className="primary-link" href={`/artifacts/import?source_url=${encodeURIComponent(result.source.url)}&revision=${encodeURIComponent(result.source.revision)}`}>Import this pinned artifact →</Link><a href="https://github.com/arcofdescent1/knownrobot/blob/main/docs/validator.md">Run deeper CLI checks ↗</a></div>
  </div>;
}
