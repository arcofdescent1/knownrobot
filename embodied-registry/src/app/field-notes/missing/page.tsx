import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Field note not found — Known Robot",
  robots: { index: false, follow: true },
};

export default function MissingFieldNote() {
  return <>
    <SiteHeader />
    <main className="editorial-page">
      <h1>Field note not found</h1>
      <Link href="/field-notes">Browse all field notes →</Link>
    </main>
  </>;
}
