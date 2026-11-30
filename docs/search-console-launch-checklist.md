# Google Search Console launch checklist

Current review: **30 November 2026**. Production is technically crawlable, but current Domain-property access, submission and Google indexation are unverified. The current Chrome session reports no access, the DNS zone has no Google TXT record, and the owner requested domain-verification preparation. Earlier release notes record verification/submission/indexing; preserve that dated evidence without presenting it as current account access.

Use the full [Google owner-action checklist](growth/phase-ii-2026-11-30/GOOGLE_OWNER_ACTIONS.md). It covers account reconciliation, authentic DNS TXT verification at the authoritative Vercel DNS provider, preserving every record, sitemap submission, priority inspection, supported indexing requests and GA4/privacy setup. No paid SEO intermediary is required.

## Production readiness already implemented

- Canonical origin: `https://independentobserver.org/`.
- Sitemap: `https://independentobserver.org/sitemap.xml`; inspect/reuse existing submissions before submitting.
- Production robots permits crawling and advertises that sitemap.
- Public canonical pages have readable initial HTML and no `noindex`.
- Astro regenerates discovery metadata from the existing route registry; CI and scheduled health checks validate it.
- Preview and GitHub Pages fallback builds remain noindex/crawl-disallowed.
- The existing homepage HTML verification tag is preserved. It is not a replacement for a newly authenticated Domain-property DNS challenge.
- All four volume pages and six interdisciplinary topic catalogues retain their taxonomy and publication-status boundaries.

Technical readiness is not proof of Google ownership, sitemap acceptance, indexing, rankings or traffic. Record Google's actual results privately. The URL Inspection API is read-only inspection; use Google's supported UI for eligible indexing requests, within its role/quota limits. Never use the job/livestream Indexing API for ordinary research pages.

Do not create a Google Business Profile solely for website search visibility. Independent Observer is an online publication; this task does not establish an eligible customer-facing local business or authorize a business-location claim.
