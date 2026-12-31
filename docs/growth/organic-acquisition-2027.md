# Organic audience acquisition 2027

Prepared 31 December 2026. This branch is a reviewable reporting and measurement improvement. Audience acquisition, retention and subscription growth have not been established. Article optimization requires current, settled query evidence.

## Reconciled baseline

- Repository: `swardhan-del/independent-observer-system-`; remote `https://github.com/swardhan-del/independent-observer-system-.git`; default branch `main`.
- Base: `c78e51b4a325b3f3a441aeb40be6bf75f8d80504`. The public `/build-info.json` matched this commit when checked on 31 December. Production remains separate from this branch.
- PR #106 is merged at that base. Its homepage reader brief, released article introduction, Join sample, source link and free Substack CTA remain intact; existing built-output tests are retained.
- PR #107 remains an open draft at `4ece18fe34a7cb94aaabd917804147ce59d051e9`. Its research workflow, synopsis, routes, release gates and dependency changes are not imported. Main already contains its own dependency remediation from #106.
- The requested Desktop checkout is absent. Work uses an isolated linked worktree, `independent-observer-organic-2027`, on `codex/organic-acquisition-2027`, from verified `origin/main`. Other checkouts are preserved.
- `vercel.json` disables deployments for this exact feature branch. Owner approval is still required before merge or deployment. No workflow dispatch, indexing submission or property registration is part of this work.

## Existing infrastructure reused

`npm run seo:report` remains the technical discovery report used by CI and the six-hour `site-health.yml` job. Its default output, `seo-reports/latest.json`, never includes account data. `verify:production`, the canonical route registry, publication/editorial checks, existing Playwright journeys, performance budgets and the existing weekly report template remain authoritative.

The existing private Phase III workspace and its `audit.py`, checkpoint reports, evidence and registers are preserved. The new CSV mode extends the existing SEO report command for query/page, country/device, CTR/position and 90-day analysis that its technical artifact and Phase III count importer do not provide. It writes under that same private growth workspace; it creates no scheduler, analytics provider, queue or public dashboard. Use the resulting account evidence when preparing the existing checkpoint report and weekly template.

## Search Console access and current data limits

The GSC Wizard `list_sites` call returned `payment_required` / `subscription_required`. That is a connector plan limitation, not evidence that Google revoked the existing property. The direct browser helper also failed to start, so an authenticated Google session could not be inspected in this task. No duplicate property was registered.

Existing owner exports dated 20 December and their earlier analyses remain historical, outside Git. Their complete-through date was not explicitly certified, and the preceding 90-day performance period is absent. They cannot establish the latest settled 28-/90-day comparison or justify a new article edit today. Do not copy their metrics into current slots.

Current search metrics, query-to-page opportunities, country/device distribution, Google indexing counts, returning readers, newsletter outbound counts and confirmed subscriptions are **unavailable**. A local crawl establishes technical eligibility, not Google indexing or readership.

### Private standard CSV import

Use the existing URL-prefix property `https://independentobserver.org/` in Google Search Console. Export **Web**, keeping identical country/device/query/page/search-appearance filters between equivalent windows. Do not change verification or submit URLs as part of an export.

1. Inspect the report's complete-through date and exported zeros where the UI showed `~` or `-`. An automatic three-day lag is only a candidate, not an attestation of settlement.
2. Export a daily chart covering at least 180 settled days for two full 90-day periods. Standard English `Chart.csv` (or `Dates.csv`) headers: `Date,Clicks,Impressions,CTR,Position`. Counts must be unrounded integers. Missing days, suppressed values and partial prior periods remain unavailable; measured zero is preserved.
3. Export standard `Queries.csv`, `Pages.csv`, `Countries.csv` and `Devices.csv` for each current/prior 28- and 90-day period, and each 7-day period for the weekly view. Record exact windows and row/coverage limits. UI query tables omit anonymized queries and may truncate rows.
4. For a promising query, add a page filter and export `Queries.csv` again. Record `landingPage` explicitly. Independent query and page totals cannot identify corresponding landing pages. A genuine paired export with `Query,Page,Clicks,Impressions,CTR,Position` can alternatively use `dimension: "queryPage"`.
5. Export Page indexing chart and exclusions separately. Keep the report's snapshot date, sitemap/all-known-pages scope and excluded-reason table. A historical exclusion is not proof of today's live directive.
6. Store input files and a manifest **outside Git and Dropbox**, under the existing `~/Library/Application Support/Independent Observer/growth/` directory, with directories 0700 and files 0600. Preserve original bytes and SHA-256 hashes. Do not put credentials in the manifest.

For report date 31 December, **if** Google confirms settlement through 28 December, the candidate windows are 1–28 December versus 3–30 November (28 days), and 30 September–28 December versus 2 July–29 September (90 days). Use the actual confirmed cutoff if older. Subsequent reports recompute windows from their declared cutoff.

Manifest example below is a schema guide with placeholders, not actual metrics or evidence. Put it in the private workspace, never in `public/`, `dist/`, `seo-reports/` or a repository:

```json
{
  "schemaVersion": 1,
  "property": "https://independentobserver.org/",
  "reportDate": "2026-12-31",
  "searchType": "web",
  "timeZone": "America/Los_Angeles",
  "filters": "All countries/devices; Web; no query/page filter",
  "brandTerms": ["independent observer", "independentobserver", "siddhartha wardhan"],
  "settledThrough": "2026-12-28",
  "exportedAt": "2026-12-31",
  "coverageConfirmed": true,
  "dates": { "file": "Chart.csv", "sha256": "REPLACE_WITH_EXACT_FILE_SHA256" },
  "tables": [
    {
      "dimension": "query",
      "file": "28-current/Queries.csv",
      "sha256": "REPLACE_WITH_EXACT_FILE_SHA256",
      "startDate": "2026-12-01",
      "endDate": "2026-12-28",
      "filters": "All countries/devices; Web; no query/page filter",
      "coverageNote": "Record exported row count, UI limit and anonymized-query omissions"
    }
  ]
}
```

Table dimensions are `query`, `page`, `country`, `device` and `queryPage`. Standard files use `Top queries`, `Top pages`, `Country` or `Device` as their first header. Page-filtered query tables add `landingPage` to the table object; it is an additional filter over the declared common scope. Repeat entries for the preceding period, with their actual dates and independent hashes. Optional `indexing` is `{snapshotDate, scope, chart: {file, sha256}, issues: {file, sha256}}`, using standard `Date,Not indexed,Indexed,Impressions` and `Reason,Source,Validation,Pages` CSV schemas. An unavailable manifest has `settledThrough: null`, no `dates` and an empty `tables` array; it cannot import performance numbers.

```sh
npm run seo:report -- \
  --search-manifest "$HOME/Library/Application Support/Independent Observer/growth/phase-iii-2026-12-10/organic-search/inputs/2026-12-31-manifest.json" \
  --private-dir "$HOME/Library/Application Support/Independent Observer/growth/phase-iii-2026-12-10/organic-search/reports"
```

The command refuses CI/Vercel, repositories, Dropbox/public paths, symlink paths, mismatched hashes, duplicate dates/dimension exports, invalid schemas, unconfirmed settlement and mismatched table filters. It prints an artifact path only. JSON and Markdown snapshots use a report date and manifest hash; existing differing files are never overwritten. Directory/file permissions follow the private-workspace convention. Reports contain current/prior 7-/28-/90-day totals, dimension evidence, branded/non-branded observed-query rows, top pages, low-CTR triage and explicit page-linked position 4–20 candidates.

CTR is derived from clicks/impressions, not averaged across days. Average position is impression-weighted from GSC's rounded daily values; lower is better. Property totals come only from the chart. The literal brand-term list is reviewable and does not claim perfect classification or account for anonymized searches. Fifty impressions and CTR below 1% are triage rules, not a normative CTR benchmark. Table rows may be incomplete even when the chart period is complete.

Weekly snapshots remain in the existing private store. The report identifies same-property/filter/timezone snapshots old enough for 30-/60-/90-day review; those links are **not** a calculated growth claim. Compare equal settled windows manually and retain the original sources. No older certified baseline currently establishes these progress measurements. Follow the existing weekly cadence; no extra automation is created.

## Reader conversion contract

| Requested measurement   | Existing/new hook                                                             | What can be claimed now                                         |
| ----------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Article views           | Existing `article_view` on released research, document and manuscript readers | Hook verified; production count unavailable                     |
| Related reading         | Existing `related_article_click`                                              | Hook verified; production count unavailable                     |
| Article → Join          | New `article_join_click` in the existing global click delegate                | Local desktop/mobile verification; production count unavailable |
| Newsletter outbound     | Existing `email_signup_started`, enriched with public article identity        | Outbound click intent only; never sum with subscriptions        |
| Returning readers       | Existing local reading-history/continue-reading feature                       | Local convenience, not aggregate retention evidence             |
| Confirmed subscriptions | Independently dated Substack aggregates, if supplied                          | Unavailable; no completion event is emitted by a link           |

Vercel project metadata reports its Web Analytics flag as enabled. The fetched public homepage contains no Insights/analytics loader, and the repository has no provider integration. The hosting flag alone does not establish collected pageviews or readable account metrics; no hosting analytics setting is changed.

The production analytics transport remains a no-op. No provider, cookie, identity, network collector or extra storage is introduced. Article context contains only the existing public content ID/type; the runtime property allowlist still rejects query strings, emails and free text. The new event also covers navigation outside the article body. Preview pages are not released research-reader views.

The existing free destination remains `https://independentobserver.substack.com/subscribe?simple=true`. No payment, sending or on-site email collection is activated. Substack confirmed subscription exports must be reviewed independently in the existing checkpoint workflow; cross-domain attribution, confirmed conversion rates and returning-reader totals remain unavailable without matched, independently measured denominators.

## Evidence and expected benefit of changes

| Change                                           | Evidence                                                                                                                   | Expected benefit                                                                                                                    | Acceptance / review measure                                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Extend `seo:report` with private CSV mode        | Default report deliberately contains null account data; existing private importer lacks query/page and 90-day intelligence | Select article work from actual settled evidence; preserve comparable history without exposing private data                         | Reject malformed/suppressed input; derive matched windows; preserve nulls and immutable private snapshots |
| Add article → Join event; enrich outbound intent | Existing global handler only records newsletter starts without article context                                             | Distinguish article interest, Join navigation and newsletter outbound intent when an approved transport is independently configured | One event per click on desktop/mobile; exact public article ID/type; zero signup-completion claims        |
| Disable feature-branch deployment                | Owner requires review before deployment                                                                                    | Make the proposed change reviewable without intentional deployment                                                                  | Exact branch exclusion in `vercel.json`; no merge/deploy performed                                        |

No article title, meta description, introduction, internal link, canonical URL, structured data, publication edition, citation or release record changes are proposed without fresh query-to-page evidence. Existing self-canonicals, Article schema/citations, introductions, related shelves, discovery routes and free CTA are verified by the retained gates. No new article or manufactured search content is introduced.

When evidence arrives, record for **each** proposed article change: canonical path; released edition; query and corresponding page; exact settled window/filters/export hash; impressions/clicks/CTR/position; original and proposed text or link; reader/search-intent rationale; expected benefit as a hypothesis; author; review date; one matched-window success measure. Check existing links before proposing additions, preserve citations, and review source claims independently. One targeted change is preferable while traffic counts are small; do not infer causation from a short before/after comparison.

## Following week

1. Obtain fresh read-only exports from the existing verified property and confirm settlement. Success: complete matched 28-/90-day chart periods and explicitly scoped query/page, country/device exports, or precise missing-data flags.
2. Select at most one existing published article with relevant page-linked position 4–20 or high-impression/low-CTR evidence. Success: a reviewable copy/link diff with source hashes, expected reader benefit and a 28-day review measure. No eligible data means no article edit.
3. Obtain dated confirmed free-subscriber aggregates from Substack and reconcile stock/flows in the existing Phase III report. Success: confirmed counts distinct from clicks; attribution and returning readers remain unavailable unless independently measured.
4. Review the existing private baseline at 30, 60 and 90 days using identical scopes. Success: complete-window comparisons and an explicit account of publication exposure, missing periods and small counts. Technical gate completion is reported separately from audience outcomes.

Full validation results and remaining acceptance limits are recorded in [the acceptance report](./organic-acquisition-2027-acceptance.md).
