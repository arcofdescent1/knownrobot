"use client";

import { sendEvent } from "./analytics";
import { ValidatorReport } from "./validator-report";
import { SaveValidatorCheck, type ValidatorSnapshot } from "./save-validator-check";
import { useState, type FormEvent } from "react";
import type { WebValidationResult } from "@/lib/web-validator-contract";

type ValidationResponse = WebValidationResult & { snapshot: ValidatorSnapshot | null };

const pushTSource = "https://huggingface.co/aadarshram/act_pusht";
const pushTRevision = "6d403b142934aaef61fc07f5eec1515c4325751f";

const datasetSource = "https://huggingface.co/datasets/lerobot/pusht";
const datasetPin = "7628202a2180972f291ba1bc6723834921e72c19";
const modes = {policy:"Policy inspector", dataset:"Dataset inspector", compare:"Compatibility checker"};
type Mode = keyof typeof modes;

export function WebValidator({ preset, prefillPushT = false,initialMode="policy" }: { preset?:{policy?:string;pin?:string;dataset?:string;revision?:string}; prefillPushT?: boolean;initialMode?:Mode }) {
  const [mode,setMode] = useState<Mode>(initialMode);
  const [policy,setPolicy] = useState(preset?.policy ?? (prefillPushT ? pushTSource : ""));
  const [pin,setPin] = useState(preset?.pin ?? (prefillPushT ? pushTRevision : ""));
  const [dataset,setDataset] = useState(preset?.dataset ?? (prefillPushT ? datasetSource : ""));
  const [revision,setRevision] = useState(preset?.revision ?? (prefillPushT ? datasetPin : ""));
  const [result, setResult] = useState<ValidationResponse | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  function clear() { setResult(null); setError(""); }
  function usePushTExample() {
    clear();
    if (mode !== "dataset") { setPolicy(pushTSource); setPin(pushTRevision); }
    if (mode !== "policy") { setDataset(datasetSource); setRevision(datasetPin); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError(""); setResult(null);
    const data = mode === "dataset" ? { mode,source_url:dataset,revision } :
      { mode,source_url:policy,revision:pin,...(mode === "compare" ? {dataset_url:dataset,dataset_revision:revision} : {}) };
    try {
      const response = await fetch("/api/validator", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const payload = await response.json() as ValidationResponse | { error?: string };
      if (!response.ok || !("findings" in payload)) throw new Error("error" in payload ? payload.error || "Validation failed." : "Validation failed.");
      setResult(payload);
      sendEvent("web_validator_success");
    } catch (cause) { sendEvent("web_validator_failure"); setError(cause instanceof Error ? cause.message : "Validation failed."); }
    finally { setPending(false); }
  }

  return <section className="web-validator" aria-labelledby="web-validator-title">
    <div className="web-validator-copy"><p className="section-number">INTERACTIVE VALIDATOR</p><h2 id="web-validator-title">{modes[mode]}</h2><p>{mode === "compare" ? "Compare a policy’s inputs and outputs with a dataset’s feature names, dimensions and timing. Review any required transformations before running a trial." : mode === "dataset" ? "Read LeRobot format, recording rate, episodes, cameras and feature shapes from meta/info.json." : "Inspect architecture, input and action shapes, normalization and declared dependencies."} Use a public GitHub or Hugging Face repository. No account required.</p></div>
    <form onSubmit={submit} className="web-validator-form" data-analytics-event="web_validator_start">
      <div className="inspector-modes" role="group" aria-label="Inspection mode">
        {(Object.keys(modes) as Mode[]).map(m=><button key={m} type="button" disabled={pending} aria-pressed={mode===m} onClick={()=>{clear();setMode(m);}}>{m==="compare"?"Compare":m==="policy"?"Policy":"Dataset"}</button>)}
      </div>
      {mode!=="dataset" && <>
        <label>Policy URL<input name="source_url" type="url" required disabled={pending} autoComplete="off" value={policy} onChange={e=>{clear();setPolicy(e.target.value);setPin("");}} placeholder={pushTSource}/></label>
        <label>Policy revision (optional)<input name="revision" disabled={pending} value={pin} onChange={e=>{clear();setPin(e.target.value);}} placeholder="Branch, tag or commit"/></label>
      </>}
      {mode!=="policy" && <>
        <label>Dataset URL<input name="dataset_url" type="url" required disabled={pending} autoComplete="off" value={dataset} onChange={e=>{clear();setDataset(e.target.value);setRevision("");}} placeholder={datasetSource}/></label>
        <label>Dataset revision (optional)<input name="dataset_revision" disabled={pending} value={revision} onChange={e=>{clear();setRevision(e.target.value);}} placeholder="Branch, tag or commit"/></label>
      </>}
      <button disabled={pending}>{pending ? "Inspecting approved metadata…" : mode==="compare"?"Compare policy and dataset":mode==="dataset"?"Inspect dataset":"Validate repository"}</button>
      <button type="button" className="secondary" onClick={usePushTExample} disabled={pending}>{mode==="policy"?"Use pinned ACT PushT example":mode==="dataset"?"Use pinned PushT dataset":"Use pinned ACT + PushT pair"}</button>
      {mode!=="policy" && <p className="validator-boundary">After inspection, import an optional RDA JSON report locally to review dataset integrity.</p>}
      <p className="validator-boundary">Public repositories only · Metadata inspection only · No code execution</p>
    </form>
    <div aria-live="polite" aria-atomic="true">{error ? <div className="validator-error" role="alert"><strong>We could not inspect that repository.</strong><p>{error}</p><p>Check that the URL is public and points to a GitHub repository or Hugging Face model, dataset, or Space.</p><a href="/robot-doctor">Troubleshoot an error in Robot Doctor →</a></div> : null}</div>
    {result && !result.snapshot && <p role="status">Saving is unavailable for this report.</p>}
    {result && <ValidatorReport result={result}>{result.snapshot && <SaveValidatorCheck key={result.snapshot.id} snapshot={result.snapshot} />}</ValidatorReport>}

  </section>;
}
