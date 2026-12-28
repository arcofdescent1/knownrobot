import { watchLink } from "@/lib/repository-watch";
import catalog from "@/data/inspection-catalog.json";
import { troubleshooting } from "@/lib/troubleshooting";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { ArtifactWorkspace, type ArtifactTab } from "@/components/artifact-workspace";
import { readArtifact } from "@/lib/artifact-reader";
import { listArtifactThreads } from "@/lib/community-reader";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const validTabs = new Set<ArtifactTab>(["overview", "evidence", "discussions", "reproductions", "history", "distribution"]);
const basePolicyEvidenceSlugs = new Set([
  "huggingface-lerobot-smolvla-base",
  "huggingface-lerobot-pi0-base",
  "huggingface-lerobot-pi05-base",
]);
const relation = <T,>(value: T | T[] | null): T | null => Array.isArray(value) ? value[0] || null : value;

export async function generateMetadata({ params }: PageProps<"/artifacts/[slug]">) {
  const slug = (await params).slug;
  const result = await readArtifact(slug);
  if (!result) return {};
  return pageMetadata(`/artifacts/${slug}`, `${result.artifact.title} — Known Robot artifact`, `Evidence, discussions, reproductions, history and distribution tools for ${result.artifact.title}.`);
}

export default async function ArtifactPage({ params, searchParams }: PageProps<"/artifacts/[slug]">) {
  const { slug } = await params;
  const [result, session] = await Promise.all([readArtifact(slug), getSessionClient()]);
  if (!result) notFound();
  const query = await searchParams;
  const requestedTab = typeof query.tab === "string" ? query.tab : "overview";
  const tab: ArtifactTab = validTabs.has(requestedTab as ArtifactTab) ? requestedTab as ArtifactTab : "overview";
  const [threads, auth] = await Promise.all([listArtifactThreads(result.artifact.id), session ? session.auth.getUser() : Promise.resolve(null)]);
  const user = auth && "data" in auth ? auth.data.user : null;
  let teams: Array<{ id: string; name: string }> = [];
  let collections: Array<{ id: string; title: string }> = [];
  let publishedEvaluations: Array<{ id: string; name: string; robotFamily: string; trialCount: number; successRate: number }> = [];
  let following = false;
  let canCorrect = false;
  let canManage = result.artifact.imported_by === user?.id;
  if (user) {
    const service = getServiceSupabaseClient();
    if (service) {
      const [memberships, profileCollections, follow, evaluations] = await Promise.all([
        service.from("organization_members").select("organization_id,role,organizations(name)").eq("profile_id", user.id).in("role", ["owner", "admin"]),
        service.from("collections").select("id,title").eq("owner_profile_id", user.id).order("title"),
        service.from("follows").select("id").eq("follower_id", user.id).eq("artifact_id", result.artifact.id).maybeSingle(),
        service.from("evaluations").select("id,trial_count,success_rate,skills(name),hardware_profiles(robot_family)").eq("submitted_by", user.id).not("published_at", "is", null).order("published_at", { ascending: false }).limit(100),
      ]);
      teams = (memberships.data || []).map(row => ({ id: row.organization_id, name: relation(row.organizations)?.name || "Team" }));
      const teamIds = teams.map(team => team.id);
      const teamCollections = teamIds.length ? await service.from("collections").select("id,title").in("owner_organization_id", teamIds).order("title") : { data: [] };
      const collectionMap = new Map<string, { id: string; title: string }>();
      for (const collection of [...(profileCollections.data || []), ...(teamCollections.data || [])]) collectionMap.set(collection.id, collection);
      collections = [...collectionMap.values()];
      following = Boolean(follow.data);
      publishedEvaluations = (evaluations.data || []).map(evaluation => ({ id: evaluation.id, name: relation(evaluation.skills)?.name || "Untitled evidence", robotFamily: relation(evaluation.hardware_profiles)?.robot_family || "Hardware unspecified", trialCount: evaluation.trial_count, successRate: Number(evaluation.success_rate) }));
      const claim = result.claims[0];
      canCorrect = claim?.claimant_profile_id === user.id || Boolean(claim?.claimant_organization_id && teams.some(team => team.id === claim.claimant_organization_id));
      canManage ||= canCorrect;
    }
  }
  const pinned = catalog.find(record=>record.slug===slug);
  const dataset = result.artifact.artifact_type === "dataset" ? result.artifact : null;
  return <><SiteHeader /><main className="artifact-workspace">
    {dataset?.summary && <StructuredData value={{
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: dataset.title,
      description: dataset.summary,
      url: `${siteOrigin}/artifacts/${slug}`,
      identifier: dataset.source_repository,
      sameAs: dataset.source_url,
    }}/>}
    <ArtifactWorkspace artifact={result.artifact} tab={tab} userId={user?.id} following={following} canManage={canManage} canCorrect={canCorrect} teams={teams} collections={collections} publishedEvaluations={publishedEvaluations} claims={result.claims} revisions={result.revisions} contributions={result.contributions} attempts={result.attempts} relations={result.relations} placements={result.placements} threads={threads} />
    {tab==="overview" && result.revisions[0] && <p><Link className="primary-link" href={watchLink(result.artifact.source_url,result.revisions[0].source_revision)}>Watch upstream revisions →</Link></p>}
    {tab==="overview" && pinned && <section className="editorial-section">
      <div><h2>Inspect this revision</h2>
      <p>Editorial source · <a href={pinned.url+"/blob/"+pinned.pin+"/"+pinned.path}>{pinned.path} at {pinned.pin.slice(0,12)} ↗</a></p>
      <p><Link className="primary-link" href={"/validator?mode="+(dataset?"dataset":"policy")+"&example="+slug+"#web-validator-title"}>Open pinned {dataset?"dataset":"policy"} inspector →</Link></p>
      {troubleshooting.filter(n=>n.related?.some(r=>r.href==="/artifacts/"+slug)).map(n=><p key={n.slug}><Link href={"/field-notes/"+n.slug}>{n.title} →</Link></p>)}
      </div>
    </section>}
    {slug === "huggingface-lerobot-pusht-image" && tab === "overview" && <section aria-labelledby="pusht-dataset-next">
      <h2 id="pusht-dataset-next">Use this dataset in a compatibility check</h2>
      <p><Link href="/lerobot-dataset-version-compatibility">Check which LeRobot loader reads this revision</Link> or <Link href="/collections/pusht-policy-and-dataset">compare its metadata with the ACT PushT checkpoint</Link>.</p>
    </section>}
    {basePolicyEvidenceSlugs.has(slug) && tab === "overview" && <section aria-labelledby="base-policy-evidence">
      <h2 id="base-policy-evidence">What evidence does this base policy need?</h2>
      <p><Link href="/collections/base-policies-needing-evidence">Compare base policies that still need task evidence</Link> to see what to document before making a compatibility claim.</p>
    </section>}
  </main></>;
}
