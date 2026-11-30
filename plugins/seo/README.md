# SEO audit plugin

This is the site's SEO safety layer. It checks the built static output for:

- titles and descriptions
- canonical URLs
- Open Graph and JSON-LD metadata
- robots, sitemap, RSS feed, and social image files
- canonical URLs using the intended public origin
- accidental private paths, credentials, or secret-like values

It is deliberately audit-only. It does not generate claims, buy an SEO service, submit content, or publish to search engines automatically. Search Console submission and editorial decisions remain human-controlled.

## Usage

```sh
SITE_URL=https://independentobserver.org BASE_PATH=/ npm run build
npm run seo:audit
```

Set `SEO_DIST_DIR` to audit another build directory. Set `SEO_SITE_URL` to audit a different approved origin.

## Reader growth workflow

After a production-origin build, run `npm run seo:report`. This explicitly reads `growth-plan.json` and emits `seo-reports/latest.json`, outside the public build. CI saves the report as the `seo-growth-report` artifact. The report joins the reviewed action plan with current sitemap eligibility, duplicate-title warnings and release-feed status. It fails if a sitemap page is missing, noindex or on the wrong origin, or production robots blocks all crawling.

The weekly audit agent should read this JSON and the latest dated visitor audit, recheck the live production commit, and select the highest-priority unfinished action. Update the plan after verifying a change. A report is not proof of Google indexing or of traffic growth.

Google discovers the canonical sitemap advertised in robots.txt. With access to the verified Search Console property, submit `https://independentobserver.org/sitemap.xml`, inspect priority URLs, and record the response. The paid GSC Wizard connection was unavailable on 6 September 2026. Separate browser-based evidence from the preceding release records ownership verification, sitemap processing and homepage indexing. Use the existing weekly audit to measure current outcomes; no traffic growth is inferred.

Use [Search Console recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl). [Google's AI search guidance](https://developers.google.com/search/docs/appearance/ai-features) requires ordinary crawlable, useful content; no special AI file is required. Preserve canonical paper families and draft release boundaries. Avoid mass-generated pages, fabricated popularity and duplicate tracking.

## Phase II — 30 November 2026

The official Google session currently lacks Domain-property access; the owner requested verification preparation. Use the [dated audit and owner steps](../../docs/growth/phase-ii-2026-11-30/README.md), preserving the older evidence above. No current Google submission/indexing or audience totals are inferred.

The existing `seo:report` now also checks metadata, server-rendered text, heading levels and image alternatives using `page-audit.mjs`. `audience-framework.json` defines authoritative metric sources, separate business targets and null 7/28/90-day comparison slots. This technical CI report never imports private business statistics. Use the existing private scorecard in PR #101 and weekly report for actual authorized aggregates.

`npm run verify:production` extends the existing live contract with cached bounded requests, HTTP index directives, metadata/duplicate checks, image/OG asset reachability and redirect-chain evidence. It saves only public evidence to ignored `seo-reports/production.json`. It does not request indexing. The existing six-hour health workflow runs both existing reports and retains their public artifacts for 30 days; no new monitor or paid API was introduced. Field CWV and Google indexation remain unavailable until separately sourced.
