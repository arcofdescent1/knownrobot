# Known Robot SEO Phase 2 verification

## Production checks

Phase 2 content and crawler changes launched in commit `6a6ebdd` on November 30, 2026. A live Googlebot user-agent request originally returned the canonical outside the initial head on the PushT collection, PushT dataset artifact, and base-policy collection. The release returns it in the head on all three routes.

Run `node embodied-registry/tests/priority-seo-smoke.cjs` from the repository root. It checks the eleven priority URLs for HTTP 200, index directives, one matching canonical in the crawler head, distinct titles and descriptions, sitemap membership, server-rendered main content, and a relevant inbound link.

## Google indexing

This is the November 30 Search Console URL Inspection snapshot. Index status can lag live content and metadata changes.

| Priority URL | Google status |
| --- | --- |
| `/field-notes/so-101-act-camera-names-and-viewpoints` | Unknown to Google |
| `/field-notes/so-101-act-six-action-values` | Unknown to Google |
| `/field-notes/so-101-act-blocked-before-first-trial` | Unknown to Google |
| `/collections/base-policies-needing-evidence` | Unknown to Google in this inspection. Phase 1 recorded discovered, currently not indexed. |
| `/field-notes/what-the-validator-cannot-infer` | Discovered, currently not indexed |

The five previously unindexed URLs remain unindexed. The other six had verified indexed status in Phase 1 and were not reinspected for this follow-up. All eleven were checked live in Phase 2.

[Google Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Aknownrobot.com)
