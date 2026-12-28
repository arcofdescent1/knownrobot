import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { fieldNotes } from "@/lib/field-notes";

export const metadata: Metadata = pageMetadata("/field-notes", "Robot Policy Transfer and Reproducibility Guides — Known Robot", "Practical, evidence-linked guides to LeRobot policy transfer, SO-101 compatibility, calibration, evaluation protocols and reproducibility records.");

export default function FieldNotesPage() {
  return <main><SiteHeader/><article className="editorial-page"><header className="editorial-hero"><p className="kicker">PUBLIC RESEARCH · SERIES 01</p><h1>Robotics troubleshooting and Field Notes</h1><p className="editorial-deck">Start with a symptom, inspect the pinned sources and repeat the comparison. Explore measured simulations, reader tests and pinned metadata comparisons.</p><div className="method-note"><strong>Method</strong><span>Metadata checks compare declarations. They cannot establish rollout performance. Each investigation separates observed results from steps you can take next.</span></div></header>
    <section className="notes-list">{fieldNotes.map((note) => <Link className="note-row" href={`/field-notes/${note.slug}`} key={note.slug}><span className="note-number">{note.number}</span><div><p>{note.label || "RESEARCH"} · {note.published} · {note.readTime} read</p><h2>{note.title}</h2><span>{note.summary}</span></div><b>→</b></Link>)}</section>
    <section className="decision-box"><div><p className="kicker">FIVE-MINUTE USER TEST</p><h2>Can you spot a camera mismatch?</h2><p>Choose a pair, inspect the metadata and rerun the check. Tell us which row was confusing in the discussion below. Public examples only.</p></div><a href="https://huggingface.co/spaces/arcofdescent/knownrobot-lerobot-compatibility">Try the Hugging Face demo →</a></section>
    <section className="decision-box"><div><p className="kicker">CORRECT THE RECORD</p><h2>Have direct experience that contradicts these notes?</h2></div><a href="https://github.com/arcofdescent1/knownrobot/discussions">Join the discussion →</a></section>
  </article></main>;
}
