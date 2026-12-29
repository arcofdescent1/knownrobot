import {MemberAvatar} from "@/components/member-avatar";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getPublicSupabaseClient } from "@/lib/supabase/server";
import { safeEvidenceUrl } from "@/lib/evidence-contract";
import { pageMetadata } from "@/lib/seo";
import { oneRelation } from "@/lib/identity-reader";
import { ActionEmptyState } from "@/components/action-empty-state";
export const dynamic = "force-dynamic";
const readProfile = cache(async (handle: string) => {
  if (!/^[a-z0-9][a-z0-9-]{2,38}$/.test(handle)) notFound();
  const client = getPublicSupabaseClient();
  if (!client) throw new Error("Profiles are unavailable.");
  const { data: profile, error } = await client
    .from("profiles")
    .select(
      "id,handle,display_name,avatar_url,bio,affiliation,github_url,huggingface_url,created_at",
    )
    .eq("handle", handle)
    .maybeSingle();
  if (error) throw new Error("Profiles are temporarily unavailable.");
  if (!profile) notFound();
  const [evaluations, reviews, teams, artifacts, artifactContributions, collections, placements] = await Promise.all([
    client
      .from("public_registry_records")
      .select("id,record")
      .eq("submitted_by", profile.id)
      .order("published_at", { ascending: false })
      .limit(50),
    client
      .from("verification_reviews")
      .select("id,evaluation_id,new_status,created_at")
      .eq("reviewer_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("organization_members")
      .select("role,organizations(slug,name)")
      .eq("profile_id", profile.id),
    client.from("artifacts").select("id,slug,title,artifact_type").eq("owner_profile_id", profile.id).order("updated_at", { ascending: false }).limit(50),
    client.from("artifact_contributions").select("id,kind,summary,created_at,artifacts(slug,title)").eq("contributor_profile_id", profile.id).order("created_at", { ascending: false }).limit(50),
    client.from("collections").select("id,slug,title,description").eq("owner_profile_id", profile.id).order("updated_at", { ascending: false }).limit(50),
    client.from("artifact_distribution_placements").select("id,placement_type,placement_url,created_at,artifacts(slug,title)").eq("contributor_id",profile.id).order("created_at",{ascending:false}).limit(50),
  ]);
  if ([evaluations, reviews, teams, artifacts, artifactContributions, collections,placements].some((result) => result.error))
    throw new Error("Contribution records are temporarily unavailable.");
  return {
    profile,
    evaluations: evaluations.data || [],
    reviews: reviews.data || [],
    teams: (teams.data || []).map(team=>({...team,organizations:oneRelation(team.organizations)})),
    artifacts: artifacts.data || [],
    artifactContributions: (artifactContributions.data || []).map(item => ({ ...item, artifacts: oneRelation(item.artifacts) })),
    collections: collections.data || [],
    placements:(placements.data||[]).map(item=>({...item,artifacts:oneRelation(item.artifacts)})),
  };
});
export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const handle = (await params).handle;
  const result = await readProfile(handle);
  return pageMetadata(
    `/people/${handle}`,
    `${result.profile.display_name || handle} — Known Robot contributor`,
    "Attributable public evaluations, review decisions and team memberships.",
    { index: result.evaluations.length + result.reviews.length + result.artifacts.length + result.artifactContributions.length + result.placements.length > 0 },
  );
}
export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { profile, evaluations, reviews, teams, artifacts, artifactContributions, collections,placements } = await readProfile(
    (await params).handle,
  );
  return (
    <>
      <SiteHeader />
      <main className="editorial-page identity-page">
        <MemberAvatar size={80} src={profile.avatar_url} name={profile.display_name||profile.handle||"K"}/><h1>{profile.display_name || profile.handle}</h1><Link href={"/messages?person="+profile.handle}>Check shared work and request a conversation →</Link>
        <p>
          @{profile.handle} · Known Robot ID: <code>{profile.id}</code>
        </p>
        <p>{profile.bio}</p>
        {profile.affiliation ? (
          <p>Affiliation (self-declared): {profile.affiliation}</p>
        ) : null}
        <p>
          External links are self-declared, not proof of account ownership or
          institutional affiliation. A profile does not confer verification
          authority.
        </p>
        {[profile.github_url, profile.huggingface_url]
          .filter((value) => safeEvidenceUrl(value))
          .map((value) => (
            <p key={value}>
              <a
                href={safeEvidenceUrl(value)!}
                rel="nofollow noopener noreferrer"
              >
                {value}
              </a>
            </p>
          ))}
        <h2>Teams</h2>
        {teams.map((team, index) => (
          <p key={index}>
            <Link href={`/teams/${team.organizations?.slug}`}>
              {team.organizations?.name}
            </Link>{" "}
            — {team.role}
          </p>
        ))}
        {!teams.length ? <ActionEmptyState compact title="Collaboration starts with shared work" description="Teams make ongoing artifact and evidence work attributable to a lab or project." actionHref="/discussions" actionLabel="Browse open discussions"/> : null}
        <h2>Owned artifacts</h2>
        {artifacts.map(item => <p key={item.id}><Link href={`/artifacts/${item.slug}`}>{item.title}</Link> — {item.artifact_type}</p>)}
        {!artifacts.length ? <ActionEmptyState compact title="Ownership can be verified from the repository" description="A maintainer claim connects upstream stewardship to the canonical record without moving or copying the artifact." actionHref="/artifacts" actionLabel="Browse claimable artifacts"/> : null}
        <h2>Artifact contributions</h2>
        {artifactContributions.map(item => <p key={item.id}>{item.kind}: {item.artifacts?.slug ? <Link href={`/artifacts/${item.artifacts.slug}`}>{item.artifacts.title}</Link> : "artifact"} — {item.summary}</p>)}
        {!artifactContributions.length ? <ActionEmptyState compact title="Make the first contribution count" description="A correction, evidence link, or focused discussion improves a shared artifact record and preserves attribution." actionHref="/discussions" actionLabel="Find a contribution"/> : null}
        <h2>Repository and model-card integrations</h2>
        {placements.map(item=><p key={item.id}>{item.placement_type.replaceAll("_"," ")}: <a href={item.placement_url}>{item.artifacts?.title||"KnownRobot artifact"} ↗</a></p>)}
        {!placements.length?<ActionEmptyState compact title="Carry evidence into the upstream workflow" description="A README badge, model-card link, or API integration makes a KnownRobot record discoverable where practitioners already work." actionHref="/opportunities" actionLabel="Find an artifact to integrate"/>:null}
        <h2>Collections</h2>
        {collections.map(item => <p key={item.id}><Link href={`/collections/${item.slug}`}>{item.title}</Link> — {item.description}</p>)}
        {!collections.length ? <ActionEmptyState compact title="Curate a reusable path" description="Collections help other practitioners discover a coherent set of artifacts around one robotics problem." actionHref="/collections" actionLabel="Explore collections"/> : null}
        <h2>Published evidence</h2>
        {evaluations.map((item) => (
          <p key={item.id}>
            <Link href={`/evaluations/${item.id}`}>
              {item.record?.skill?.name || item.id}
            </Link>
          </p>
        ))}
        {!evaluations.length ? <ActionEmptyState compact title="Publish an observed result" description="Evidence records preserve setup, trials, outcome, and provenance so another practitioner can inspect or reproduce the work." actionHref="/artifacts" actionLabel="Choose an artifact"/> : null}
        <h2>Attributed review decisions</h2>
        {reviews.map((review) => (
          <p key={review.id}>
            <Link href={`/evaluations/${review.evaluation_id}`}>
              {review.new_status} decision — {review.created_at}
            </Link>
          </p>
        ))}
        {!reviews.length ? (
          <ActionEmptyState compact title="Review follows attributable evidence" description="Public decisions stay tied to the exact evidence and reviewer appointment; absence does not imply reviewer status." actionHref="/registry" actionLabel="Inspect published evidence"/>
        ) : null}
        <p>
          Shows up to 50 recent evaluations and 50 public decisions. Credits
          describe recorded contributions, not an expertise score.
        </p>
      </main>
    </>
  );
}
