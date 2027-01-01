import {PortCheck} from "@/components/port-check";
import {ContributorInvite} from "@/components/contributor-invite";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { fieldNotes, getFieldNote } from "@/lib/field-notes";
import { pageMetadata } from "@/lib/seo";
import { StructuredData } from "@/components/structured-data";

export function generateStaticParams() { return fieldNotes.map(({ slug }) => ({ slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const note = getFieldNote((await params).slug);
  if (!note) return { title: "Field note not found — Known Robot", robots: { index: false, follow: true } };
  return pageMetadata(`/field-notes/${note.slug}`, `${note.title} — Known Robot`, note.summary, { article: true, published: note.datePublished });
}

export default async function FieldNotePage({ params }: { params: Promise<{ slug: string }> }) {
  const note = getFieldNote((await params).slug);
  if (!note) notFound();
  const url = `https://knownrobot.com/field-notes/${note.slug}`;
  return <main><SiteHeader/><StructuredData value={[
    { "@context": "https://schema.org", "@type": "Article", headline: note.title, description: note.summary, datePublished: note.datePublished, dateModified: note.revision?.date, mainEntityOfPage: url, url, author: { "@type": "Organization", name: note.byline ?? "Known Robot", url: "https://knownrobot.com" }, publisher: { "@type": "Organization", name: "Known Robot", url: "https://knownrobot.com" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Known Robot", item: "https://knownrobot.com" },
      { "@type": "ListItem", position: 2, name: "Field notes", item: "https://knownrobot.com/field-notes" },
      { "@type": "ListItem", position: 3, name: note.title, item: url },
    ] },
  ]}/><article className="article-page"><header><Link className="back-link" href="/field-notes">← All field notes</Link><p className="kicker">FIELD NOTE {note.number} · {note.label ?? "BASELINE DESK RESEARCH"}</p><h1>{note.title}</h1><p className="editorial-deck">{note.summary}</p><div className="article-meta"><span>{note.byline ?? "Known Robot"}</span><time dateTime={note.datePublished}>{note.published}</time><span>{note.readTime} read</span><span>Version {note.revision?.version ?? "1.0"}</span>{note.revision && <time dateTime={note.revision.date}>Updated {note.revision.label}</time>}</div>{note.primaryAction && <p><Link className="primary-link" href={note.primaryAction.href}>{note.primaryAction.label}</Link></p>}</header>
    <div className="article-layout"><div className="article-body">{note.slug==="so101-lerobot-serial-port"&&<PortCheck/>}{note.sections.map((section) => (
      <section key={section.heading}>
        <h2>{section.heading}</h2>
        {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
        {section.command && <pre className="whitespace-pre-wrap wrap-anywhere"><code>{section.command}</code></pre>}
      </section>
    ))}
    {note.related && <section aria-labelledby="related-checks">
      <h2 id="related-checks">Continue the compatibility check</h2>
      <ul>{note.related.map(({ label, href }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
    </section>}
    </div><aside className="source-rail"><p className="eyebrow">PRIMARY SOURCES</p>{note.sources.map((source) => <a href={source.href} key={source.href} target="_blank" rel="noreferrer">{source.label}<span>↗</span></a>)}<div className="inference-key"><strong>Interpretation policy</strong><p>Sources establish observations. Recommendations and the proposed record are Known Robot’s current inferences.</p></div></aside></div>
    {!note.primaryAction && <section className="article-cta"><p>{note.cta?.prompt ?? "Did we miss the condition that determined your result?"}</p><Link href={note.cta?.href ?? "/participate"}>{note.cta?.label ?? "Add direct evidence →"}</Link></section>}
    {note.slug==="fetchreach-feedback-control" && <p><a href="/simulations/fetchreach/record.json">Download simulation evidence (JSON)</a></p>}
    <ContributorInvite note={note.slug}/><section className="article-cta"><p>Did you get a different result?</p><Link href={"/discussions/new?note="+note.slug}>Ask about this Field Note →</Link><Link href={"/discussions?note="+note.slug}>Read discussions</Link></section>
  </article></main>;
}
