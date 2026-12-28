"use client";

import { sendEvent } from "./analytics";
import { ValidatorReport } from "./validator-report";
import { SaveValidatorCheck, type ValidatorSnapshot } from "./save-validator-check";
import { useRef, useState, type FormEvent } from "react";
import type { WebValidationResult } from "@/lib/web-validator-contract";

type ValidationResponse = WebValidationResult & { snapshot: ValidatorSnapshot | null };

const pushTSource = "https://huggingface.co/aadarshram/act_pusht";
const pushTRevision = "6d403b142934aaef61fc07f5eec1515c4325751f";

export function WebValidator({ prefillPushT = false }: { prefillPushT?: boolean }) {
  const sourceInput = useRef<HTMLInputElement>(null);
  const revisionInput = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ValidationResponse | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function usePushTExample() {
    if (!sourceInput.current || !revisionInput.current) return;
    sourceInput.current.value = pushTSource;
    revisionInput.current.value = pushTRevision;
    sourceInput.current.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError(""); setResult(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/validator", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source_url: form.get("source_url"), revision: form.get("revision") }) });
      const payload = await response.json() as ValidationResponse | { error?: string };
      if (!response.ok || !("findings" in payload)) throw new Error("error" in payload ? payload.error || "Validation failed." : "Validation failed.");
      setResult(payload);
      sendEvent("web_validator_success");
    } catch (cause) { sendEvent("web_validator_failure"); setError(cause instanceof Error ? cause.message : "Validation failed."); }
    finally { setPending(false); }
  }

  return <section className="web-validator" aria-labelledby="web-validator-title">
    <div className="web-validator-copy"><p className="section-number">INTERACTIVE VALIDATOR</p><h2 id="web-validator-title">Paste a repository. See what is reproducible.</h2><p>KnownRobot resolves the revision, inspects an approved metadata allowlist, and explains what was found, what is missing, and what still requires human review. No account required.</p></div>
    <form onSubmit={submit} className="web-validator-form" data-analytics-event="web_validator_start">
      <label>GitHub or Hugging Face URL<input ref={sourceInput} name="source_url" type="url" required inputMode="url" autoComplete="url" defaultValue={prefillPushT ? pushTSource : ""} placeholder="https://huggingface.co/owner/policy" /></label>
      <label>Revision <span>(optional)</span><input ref={revisionInput} name="revision" defaultValue={prefillPushT ? pushTRevision : ""} placeholder="Branch, tag, or commit; defaults to main" /></label>
      <button disabled={pending}>{pending ? "Inspecting approved metadata…" : "Validate repository"}</button>
      <button type="button" className="secondary" onClick={usePushTExample} disabled={pending}>Use pinned ACT PushT example</button>
      <p className="validator-boundary">Public repositories only · Metadata inspection only · No code execution</p>
    </form>
    <div aria-live="polite" aria-atomic="true">{error ? <div className="validator-error" role="alert"><strong>We could not inspect that repository.</strong><p>{error}</p><p>Check that the URL is public and points to a GitHub repository or Hugging Face model, dataset, or Space.</p></div> : null}</div>
    {result && <ValidatorReport result={result}>{result.snapshot && <SaveValidatorCheck key={result.snapshot.id} snapshot={result.snapshot} />}</ValidatorReport>}

  </section>;
}
