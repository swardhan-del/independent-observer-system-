# Validation, provenance and rollback

Date: 30 November 2026. Implementation commit: `c01b132f8424aa67a68c3bde2599aa7ab8bdaa67`. Branch: `codex/phase-ii-audience-20261130`, based on `0d76856e75a62b1e55586bc51a08234f6a72e3ef`. This record is committed separately; the final PR head and its GitHub CI must also be checked. Local execution used Node v26.7.0; repository CI uses Node 24.

## Checks actually completed

| Validation                                                      | Observed result                                                                                                                                                                                                 |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production-origin Astro build and check                         | Passed; 119 page outputs; no diagnostics. Editorial check retains 5 released articles and 2 previews.                                                                                                           |
| Full unit/output suite on the final runtime implementation      | 591 tests passed in 44 files. Includes privacy, route/sitemap, structured data, property filtering and article-bound scroll behavior.                                                                           |
| Desktop/mobile browser suite                                    | 174 passed, 2 intentional skips. One skip avoids duplicating the complete mobile crawl; the other is an existing conditional test.                                                                              |
| Every canonical page without JavaScript                         | All 77 local public canonical pages returned 200, had one H1 and meaningful initial text, with no horizontal overflow at 393 pixels. Included in the browser suite.                                             |
| GitHub Pages build/tests/boundary                               | Passed; 303 tests in 42 files at the fallback check, plus noindex, canonical origin and base-path boundary checks.                                                                                              |
| Vercel preview build/boundary                                   | Passed; global noindex and crawl-disallowed behavior retained.                                                                                                                                                  |
| Production SEO / discovery report                               | Passed; 77 sitemap pages, zero failures and zero warnings; operational reports remain outside the public build.                                                                                                 |
| Publication-boundary, canonical-origin and GSC-readiness checks | Passed; 77 sitemap URLs and 119 HTML outputs checked. Technical GSC readiness does not establish account access or indexing.                                                                                    |
| Reader byte budgets                                             | Passed. Homepage 34,240 bytes; lazy search index 186,571 bytes; desktop map 81,600 bytes. These are build-size checks, not field CWV.                                                                           |
| Formatting / diff checks                                        | Repository format check and Prettier on all changed supported files passed; git diff whitespace check passed.                                                                                                   |
| Dependency audit                                                | Zero vulnerabilities at moderate threshold, full installed dependency set; no dependency upgrade made.                                                                                                          |
| Exact current production crawl                                  | Passed at baseline SHA: 77 sitemap URLs and 256 internal link/image targets; status/canonical/meta/heading/alt/OG/SSR/redirect/security/feed/404 checks.                                                        |
| Sitemap/RSS/Atom/podcast XML                                    | Fetched and parsed successfully with an XML parser.                                                                                                                                                             |
| External links                                                  | 74 HTTPS destinations: 43 returned 200 to HEAD, none returned 404/410, 31 access/service/network results unverified. No assertion that blocked links are healthy or substantively reviewed.                     |
| Current production browser samples                              | Home, library and workforce article at 393/1440px: no overflow; no cookies; only the publication host observed. Mobile screenshots visually checked. This six-navigation observation is not all-user telemetry. |
| Field Core Web Vitals                                           | Not verified. Public PageSpeed API returned 429 RESOURCE_EXHAUSTED. Isolated non-throttled lab LCP/CLS observations do not substitute for CrUX/Search Console field data; INP not established.                  |

The local fallback run preceded the additional article-bound unit regression test; that new test subsequently passed in the 591-test production suite. No runtime code changed after those fallback/browser checks.

## Production identity and redirects

Production deployment remains `dpl_Chtned4E6ypuXHSV9YKgtHwSPpuY`, with live build-info and authenticated Vercel commit `0d76856e75a62b1e55586bc51a08234f6a72e3ef` matching GitHub main. Its existing Vercel commit status is success. PR #104's exact-head CI run `46200452707` was successful; its changes were not copied or merged.

- `http://independentobserver.org/` → 308 → HTTPS apex 200.
- `https://www.independentobserver.org/` → 308 → HTTPS apex 200.
- `http://www.independentobserver.org/` → 308 → HTTPS www → 308 → HTTPS apex 200. This two-hop variant is observed and documented; no DNS/redirect configuration was changed to shorten it.
- Canonical public paths are HTTPS apex and trailing slash. The live sitemap has no redirecting or noindex entry.

No paid intermediary, live payment, new newsletter account, email send, DNS mutation, merge, deployment, source-archive write or unrelated Vercel-project modification was performed. Wardhan Direct Booking was untouched. The original dirty website checkout was preserved; work was isolated in a fresh checkout outside Dropbox.

## Reproduce the repository checks

Use the locked dependencies, build production output before tests that read `dist`, and keep preview/fallback build outputs distinct in the sequence:

```sh
npm ci
npm run lint
npm test
npm run test:e2e
npm run perf:check
npm run verify:publication-boundary
npm run verify:canonical-origin
npm run verify:gsc-readiness
npm run seo:report
npm run build:pages
npm run test:built
npm run verify:pages-fallback
VERCEL_ENV=preview SITE_URL=https://independentobserver.org BASE_PATH=/ npm run build
npm run verify:preview-indexing
SITE_URL=https://independentobserver.org BASE_PATH=/ npm run build
npm run seo:audit
npm run format:check
npm audit --audit-level=moderate
```

The production crawl is read-only and checks the reviewed sitemap URL set. Use the **actual live** commit below until an authorized release changes it:

```sh
EXPECTED_COMMIT_SHA=0d76856e75a62b1e55586bc51a08234f6a72e3ef npm run verify:production
```

`seo-reports/production.json` and `seo-reports/latest.json` are ignored operational outputs. The existing scheduled health workflow will retain only public technical evidence; it never imports private subscriber/account statistics. Private Google, newsletter and payment exports remain outside Git/public output/CI artifacts.

## Release and rollback instructions

The branch's `vercel.json` disables Git deployment for **only** `codex/phase-ii-audience-20261130`, following [Vercel's branch configuration](https://vercel.com/docs/project-configuration/git-configuration). Other branch/project settings are unchanged. No preview or production deployment is required to review this PR. Opening it authorizes GitHub validation, not a release.

Before merge: keep the PR open or close it to abandon the proposal; no production rollback is needed because production is unchanged. Preserve the branch and original research/history.

If a future authorized merge/release needs rollback, create a new revert branch from then-current main and revert the implementation commit above (and any later implementation commits listed by the PR), preserving unrelated subsequent work. Review and validate that revert through a focused PR; do not reset or force-push shared history. Documentation-only commits can be reverted separately if wanted.

For an urgent future deployment rollback, first reconfirm the exact Independent Observer project, current live SHA and the known-good deployment `dpl_Chtned4E6ypuXHSV9YKgtHwSPpuY`. After explicit owner release authorization, use the platform's supported rollback and verify apex/www, sitemap, feeds, index boundaries and build-info. That deployment is a reference, not permission to execute a rollback now. Never target Wardhan Direct Booking or an unrelated project.

Account-side Google TXT verification, GA4 settings and newsletter/payment operations are separate from a Git rollback. None was changed in this task. A future analytics activation must include its own disable/consent-withdrawal and cookie cleanup procedure.
