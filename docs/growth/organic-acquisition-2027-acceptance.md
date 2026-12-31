# Organic acquisition 2027 acceptance report

Prepared 31 December 2026 for `codex/organic-acquisition-2027`, based on verified main `c78e51b4a325b3f3a441aeb40be6bf75f8d80504`. The exact review commit is recorded in the pull request and delivery message. No merge or deployment is authorized by this report.

## Changes under review

| File                                                 | Purpose                                                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `package.json`                                       | Extend existing formatting gate to cover the changed files                                              |
| `plugins/seo/growth-report.mjs`                      | Add private account-report mode to the existing command; preserve default public technical artifact     |
| `plugins/seo/search-performance.mjs`                 | Validate standard GSC exports; calculate matched windows, dimension evidence and private weekly history |
| `plugins/seo/search-performance.test.mjs`            | Verify aggregation, nulls, suppression, provenance, query/page separation and private paths             |
| `src/lib/analytics.ts`                               | Add article-to-Join event vocabulary and public article context helper                                  |
| `src/layouts/BaseLayout.astro`                       | Use existing click delegate for article-to-Join intent and article-scoped newsletter outbound intent    |
| `src/tests/analytics.test.ts`                        | Verify event/context and retain production no-network/privacy tests                                     |
| `e2e/organic-acquisition.spec.ts`                    | Desktop/mobile distinction between article view, Join click, outbound click and confirmed subscription  |
| `vercel.json`                                        | Disable deployment of this exact feature branch                                                         |
| `docs/growth/organic-acquisition-2027.md`            | Evidence, import contract, measurement definitions and next-week plan                                   |
| `docs/growth/organic-acquisition-2027-acceptance.md` | This acceptance report                                                                                  |

No dependency/lockfile, research text, citation, publication release, canonical route registry or draft #107 file is modified. The new documentation contains no private search exports or audience metrics.

## Acceptance gates

All listed gates passed locally on 31 December 2026. Exact-head GitHub CI is a separate check after opening the PR; its live status is reported in the PR/delivery message rather than inferred from local results.

| Gate                                                | Observed result                                                                                                                                      |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean install                                       | `npm ci`: 312 packages audited, zero known vulnerabilities                                                                                           |
| Production dependency audit                         | `npm audit --omit=dev --audit-level=high`: zero known vulnerabilities                                                                                |
| Build/test dependency audit                         | `npm audit --audit-level=moderate`: zero known vulnerabilities                                                                                       |
| Publication boundary                                | Passed                                                                                                                                               |
| Editorial verification                              | Passed: five released articles, two previews                                                                                                         |
| Formatting                                          | Existing gate extended to all changed files; passed                                                                                                  |
| Lint/type check                                     | Passed: zero errors/warnings; three existing unused-symbol hints                                                                                     |
| Normal production build + unit/integration suite    | `npm test`: 610 passed, 45 files; includes publication-manifest, synchronization and #106 reader-brief regressions                                   |
| Desktop/mobile Playwright                           | 178 passed, two existing skips; four new article conversion checks passed                                                                            |
| Reader performance budgets                          | Passed: homepage 34,201 bytes; compact search index 186,571 bytes; desktop map 81,600 bytes; mobile map 23,558 bytes                                 |
| Pages build / built-output tests                    | Passed: 322 tests, 43 files                                                                                                                          |
| Pages fallback boundary                             | Passed                                                                                                                                               |
| Canonical production build / canonical verification | Passed for `https://independentobserver.org`                                                                                                         |
| Search Console technical readiness                  | Passed: 77 sitemap URLs, 119 HTML files; does not establish Google indexing                                                                          |
| Public SEO growth report                            | 77 sitemap pages, zero failures, zero warnings; account statistics remain null                                                                       |
| Preview build / indexing boundary                   | Passed; preview output remains excluded from indexing                                                                                                |
| SEO audit                                           | Passed: 119 HTML files                                                                                                                               |
| Production build restored                           | Passed after fallback/preview checks                                                                                                                 |
| Live production contract                            | Passed: 77 sitemap routes, 256 internal targets, zero failures/warnings; redirects, 404, security.txt and build marker verified                      |
| Private report execution                            | Passed with current unavailable-data manifest; snapshot JSON/Markdown outside Git; repeated execution preserves identical history                    |
| Private report tests                                | Suppression, daily gaps, hashes, matched windows, weighted position, brand/query/page separation, indexing scope and private-path protections passed |
| Diff boundary                                       | No changes to released content, citations, release records or draft #107 research files; `git diff --check` passed                                   |

Main's existing CI push run `51839171808` and Pages run `51839171661` both completed successfully. Vercel production deployment `dpl_FrNDm3UWGT2ZDAMUYjxmTedL3kVv` is READY at base SHA `c78e51b4a325b3f3a441aeb40be6bf75f8d80504`; the public build marker agrees. The feature branch had no deployment when checked. No deployment/merge call was made.

Detailed command logs, the production crawl and the unavailable weekly measurement snapshot are retained in the existing private Phase III `organic-search` directory, outside Git and Dropbox. Directory permissions are 0700 and files 0600. The private snapshot is not a verified audience baseline.

Playwright skips are existing desktop skips of two mobile-only checks: the JavaScript-disabled canonical reading journey and the mobile Join route. No new test is skipped and no gate/threshold was relaxed.

## Verified metrics and remaining limitations

Current production `/build-info.json` matches main above. Dependency audits report zero known vulnerabilities at the existing high/moderate thresholds. Published research remains five released articles and two previews under the existing editorial verifier. Counts describe technical state, not readership.

GSC Wizard access is subscription-blocked; the direct browser helper could not start. No current settled 28-/90-day search metrics are verified. No confirmed subscription, newsletter outbound, aggregate returning-reader or article-view totals are verified. The private weekly snapshot records those values as unavailable; it does not invent zero counts. Historical owner exports are retained outside Git with provenance and are not represented as a fresh baseline.

The production analytics transport remains a no-op. New event hooks are locally verified preparation for an independently approved transport, not active measurement or evidence of conversion. Confirmed subscriptions require dated Substack evidence. The report's 30-/60-/90-day history references do not themselves calculate causal effects or certify mature baselines.

Article search optimizations are deferred because fresh query-to-page evidence is unavailable. Follow the evidence and expected-benefit contract in the implementation guide before changing title/meta/intro/link text. No unapproved research is published. PR #106 remains implemented, and draft #107 remains separate.

## Measurable next steps

Obtain a settled 180-day Web chart and matched current/prior dimension exports from the existing verified property; preserve exact scope/hash/maturity. Select one existing published article only after corresponding query/page evidence is available, with one 28-day review measure. Reconcile independently confirmed free-subscription aggregates in the existing private checkpoint report. Review equal-window history after 30, 60 and 90 days; retain missing-data and small-count limitations.
