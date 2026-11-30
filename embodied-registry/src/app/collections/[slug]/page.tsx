import Link from"next/link";import{notFound}from"next/navigation";import{ActionEmptyState}from"@/components/action-empty-state";import{SiteHeader}from"@/components/site-header";import{AddCollectionItemForm,FollowForm}from"@/components/collaboration-forms";import{readCollection}from"@/lib/collection-reader";import{getSessionClient}from"@/lib/supabase/session";import{getServiceSupabaseClient}from"@/lib/supabase/server";import{pageMetadata,siteOrigin}from"@/lib/seo";
import { StructuredData } from "@/components/structured-data";
export const dynamic="force-dynamic";const one=<T,>(v:T|T[]|null):T|null=>Array.isArray(v)?v[0]||null:v;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await readCollection(slug);
  if (!result) return {};
  if (slug === "pusht-policy-and-dataset") {
    return pageMetadata("/collections/pusht-policy-and-dataset", "LeRobot PushT Dataset and ACT Policy — Known Robot", "Compare a pinned ACT PushT checkpoint with the LeRobot PushT image dataset. Check feature names, dataset format, and the unresolved training revision.");
  }
  return pageMetadata(`/collections/${slug}`, `${result.collection.title} — Known Robot collection`, result.collection.description);
}

function PushTExample() {
  return <section aria-labelledby="pusht-example">
    <h2 id="pusht-example">Compare the pinned ACT policy with the PushT image dataset</h2>
    <ol>
      <li><strong>Read the checkpoint contract.</strong> The assessed <code>aadarshram/act_pusht</code> checkpoint at <code>6d403b1</code> declares an image input of <code>[3, 96, 96]</code>, a two-value state, and a two-value action. Its manifest names <code>lerobot/pusht</code> and leaves the training dataset revision unset. <Link href="/assessments/aadarshram-act-pusht-6d403b1">Read the pinned assessment →</Link></li>
      <li><strong>Inspect the candidate dataset.</strong> The related <code>lerobot/pusht_image</code> record pins <code>1b84c48</code>. Its <a href="https://huggingface.co/datasets/lerobot/pusht_image/blob/1b84c4882e2ab57ccfa3135e4becec6448a32f22/meta/info.json">pinned metadata</a> declares format <code>v3.0</code>, 10 FPS, and <code>observation.image</code>, <code>observation.state</code>, and <code>action</code> keys. <Link href="/artifacts/huggingface-lerobot-pusht-image">Open the dataset record →</Link></li>
      <li><strong>Record the open checks.</strong> The shared keys make this a candidate for comparison. Check the image layout after preprocessing, state and action units, normalization, and the runtime expected by the policy. The dataset frame rate alone does not establish the policy control rate. The exact training revision and equivalence between the two dataset repositories remain unresolved.</li>
    </ol>
    <p><Link href="/field-notes/pusht-act-policy-dataset-feature-map">Read the pinned PushT feature map →</Link> · <Link href="/lerobot-dataset-version-compatibility">Check whether your loader reads the pinned dataset →</Link> · <Link href="/validator#web-validator-title">Inspect the checkpoint yourself →</Link></p>
  </section>;
}
export default async function Page({params}:{params:Promise<{slug:string}>}){const result=await readCollection((await params).slug);if(!result)notFound();const{collection,items,history}=result;const client=await getSessionClient();const user=client?(await client.auth.getUser()).data.user:null;let manages=false,following=false;if(user){const service=getServiceSupabaseClient();if(service){if(collection.owner_profile_id===user.id)manages=true;else if(collection.owner_organization_id){const m=await service.from("organization_members").select("id").eq("organization_id",collection.owner_organization_id).eq("profile_id",user.id).in("role",["owner","admin"]).maybeSingle();manages=Boolean(m.data);}const f=await service.from("follows").select("id").eq("follower_id",user.id).eq("collection_id",collection.id).maybeSingle();following=Boolean(f.data);}}const owner=one(collection.profiles)||one(collection.organizations);const publisher=one(collection.publisher);return <><SiteHeader/><main className="editorial-page evidence-page">
  <StructuredData value={{
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: collection.title,
    description: collection.description,
    url: `${siteOrigin}/collections/${collection.slug}`,
  }}/>
  <p className="eyebrow">Public collection · {items.length} item(s)</p><h1>{collection.title}</h1><p>{collection.description}</p><p>Curated by {publisher?.display_name||("handle" in (owner||{})?<Link href={`/people/${owner?.handle}`}>{owner?.display_name||owner?.handle}</Link>:<Link href={`/teams/${owner?.slug}`}>{owner?.name}</Link>)}</p>{user?<FollowForm type="collection" id={collection.id} following={following}/>:<p><Link href="/account">Sign in to follow updates</Link></p>}{collection.slug === "pusht-policy-and-dataset" && <PushTExample/>}{collection.slug === "base-policies-needing-evidence" && <p><Link href="/validator#web-validator-title">Check a base policy for missing reproducibility metadata</Link> before choosing what evidence to collect.</p>}<div className="collection-items">{items.map(item=>{const artifact=one(item.artifacts),evaluation=one(item.evaluations),hardware=one(item.hardware_profiles),organization=one(item.organizations);return <article key={item.id}><p className="eyebrow">{artifact?"Artifact":evaluation?"Evaluation":hardware?"Hardware":"Organization"}</p><h2>{artifact?<Link href={`/artifacts/${artifact.slug}`}>{artifact.title}</Link>:evaluation?<Link href={`/evaluations/${evaluation.id}`}>{one(evaluation.skills)?.name||evaluation.id}</Link>:hardware?hardware.robot_family:<Link href={`/teams/${organization?.slug}`}>{organization?.name}</Link>}</h2>{item.note?<p>{item.note}</p>:null}</article>})}</div>{!items.length?<ActionEmptyState title="Make this collection useful with its first item" description="Add the artifact or evidence that best demonstrates this collection's inclusion rule." actionHref={manages?"#add-collection-item":"/discover"} actionLabel={manages?"Add the first item":"Discover artifacts"}/>:null}{manages?<section id="add-collection-item"><h2>Add by public KnownRobot ID</h2><AddCollectionItemForm collectionId={collection.id}/></section>:null}<details><summary>Collection history</summary>{history.map(h=><p key={h.id}>{h.action} · {new Date(h.created_at).toLocaleDateString("en-US")}</p>)}</details></main></>}
