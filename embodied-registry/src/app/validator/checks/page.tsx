import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { ValidatorReport } from "@/components/validator-report";
import { ResumeValidatorCheck } from "@/components/save-validator-check";
import { pageMetadata } from "@/lib/seo";
import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import type { WebValidationResult } from "@/lib/web-validator-contract";

export const metadata = pageMetadata("/validator/checks", "Saved validator checks — Known Robot", "Your private saved validator checks.", { index: false });

export default async function SavedChecksPage({ searchParams }: { searchParams: Promise<{ check?: string | string[] }> }) {
  const { check } = await searchParams;
  if (check !== undefined && (typeof check !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(check))) notFound();
  const next = check ? `/validator/checks?check=${check}` : "/validator/checks";
  const client = await getSessionClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user?.email_confirmed_at) redirect("/login?next=" + encodeURIComponent(next));

  const service = getServiceSupabaseClient();
  const query = service?.from("saved_validator_checks").select("id, report, saved_at").eq("account_id", user.id);
  const result = await (check ? query?.eq("id", check).limit(1) : query?.order("saved_at", { ascending: false }).limit(100));
  const records = result?.data || [];
  return <><SiteHeader /><main className="editorial-page">
    <h1>{check && records.length ? "Saved validator check" : "Saved validator checks"}</h1>
    <p><Link href="/validator#web-validator-title">Run a new check</Link>{check && <>{" · "}<Link href="/validator/checks">All saved checks</Link></>}</p>
    {!result || result.error ? <p role="alert">Saved checks are temporarily unavailable. Reload to try again.</p>
      : check ? records[0] ? <ValidatorReport result={records[0].report as WebValidationResult} />
        : <ResumeValidatorCheck key={check} id={check} />
      : records.length ? <ul>{records.map(record => {
        const report = record.report as WebValidationResult;
        return <li key={record.id}><Link href={`/validator/checks?check=${record.id}`}>{report.source.repository} · {report.source.revision.slice(0, 12)}</Link>{" · "}<time dateTime={record.saved_at}>{record.saved_at.slice(0, 10)}</time></li>;
      })}</ul> : <p>You have no saved checks yet.</p>}
  </main></>;
}
