import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ImportArtifactForm } from "@/components/artifact-forms";
import { pageMetadata } from "@/lib/seo";
import { getSessionClient } from "@/lib/supabase/session";
export const metadata = pageMetadata("/artifacts/import", "Import an upstream robot artifact — Known Robot", "Create a canonical, attributed KnownRobot record from approved GitHub or Hugging Face metadata.", { index: false });
export default async function ImportPage({ searchParams }: PageProps<"/artifacts/import">) {
  const query = await searchParams;
  const source = typeof query.source_url === "string" ? query.source_url : "";
  const revision = typeof query.revision === "string" ? query.revision : "";
  const client = await getSessionClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  const params = new URLSearchParams();
  if (source) params.set("source_url", source);
  if (revision) params.set("revision", revision);
  const next = encodeURIComponent(params.size ? `/artifacts/import?${params}` : "/artifacts/import");
  return <><SiteHeader /><main className="editorial-page identity-page">
    <p className="eyebrow">Metadata-only import</p><h1>Import from GitHub or Hugging Face</h1>
    <p>KnownRobot resolves your revision to an immutable commit and downloads only approved metadata files. It never executes policy code, downloads weights, or treats model-card claims as measured results.</p>
    {user?.email_confirmed_at ? <ImportArtifactForm defaultSource={source} defaultRevision={revision} /> :
      <section aria-labelledby="import-account-title">
        <h2 id="import-account-title">Sign in to import a public artifact record</h2>
        {source && <p>Your repository and revision will be ready when you return.</p>}
        <p><Link className="primary-link" href={`/signup?next=${next}`}>Create an account</Link>{" · "}<Link href={`/login?next=${next}`}>Log in</Link></p>
      </section>}
  </main></>;
}
