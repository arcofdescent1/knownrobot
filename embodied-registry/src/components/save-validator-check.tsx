"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sendEvent } from "./analytics";

export type ValidatorSnapshot = { id: string; expires: number; token: string };
const draftKey = (id: string) => "knownrobot.validator-check." + id;
const savedUrl = (id: string) => "/validator/checks?check=" + id;

async function save(token: string) {
  const res = await fetch("/api/validator/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  const result = await res.json() as { id?: string; firstSaved?: boolean; error?: string };
  if (res.status === 401) return null;
  if (!res.ok || !result.id) throw new Error(result.error || "Could not save your check.");
  if (result.firstSaved) sendEvent("validator_first_saved");
  return savedUrl(result.id);
}

export function SaveValidatorCheck({ snapshot }: { snapshot: ValidatorSnapshot }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [signIn, setSignIn] = useState(false);
  const next = encodeURIComponent(savedUrl(snapshot.id));

  async function submit() {
    setPending(true);
    setError("");
    try {
      const url = await save(snapshot.token);
      if (url) return router.push(url);
      localStorage.setItem(draftKey(snapshot.id), JSON.stringify(snapshot));
      setSignIn(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this check.");
    } finally {
      setPending(false);
    }
  }

  return <div>
    {signIn ? <><Link className="primary-link" href={`/signup?next=${next}`}>Create an account to save this check</Link>{" · "}<Link href={`/login?next=${next}`}>Log in</Link><p>Open the verification email in this browser to return to your check.</p></>
      : <button type="button" className="primary-link" onClick={submit} disabled={pending}>{pending ? "Saving…" : "Save this check"}</button>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function ResumeValidatorCheck({ id }: { id: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function resume() {
      try {
        const snapshot = JSON.parse(localStorage.getItem(draftKey(id)) || "null") as ValidatorSnapshot | null;
        if (!snapshot || snapshot.expires <= Date.now()) {
          if (snapshot) localStorage.removeItem(draftKey(id));
          setError("This check is unavailable in this browser. Open it in the browser where you ran it, or run a new check.");
          return;
        }
        const url = await save(snapshot.token);
        if (!url) {
          router.replace("/login?next=" + encodeURIComponent(savedUrl(id)));
          return;
        }
        localStorage.removeItem(draftKey(id));
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save this check.");
      }
    }
    void resume();
  }, [id, retry, router]);

  return error ? <><p role="alert">{error}</p><button type="button" onClick={() => {
    started.current = false;
    setError("");
    setRetry(value => value + 1);
  }}>Try saving again</button></> : <p role="status">Saving your validator check…</p>;
}
