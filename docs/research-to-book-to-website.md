# Research, book and website workflow

This extends `source-to-publication-workflow.md`, the editorial validators and the existing manuscript release registry. It does not replace human decisions or the approved-feed boundary. A proposal and its private sources are distinct from an approved synopsis, full manuscript, book edition and platform submission.

## Start and reconcile

Register one stable project ID, family and proposed canonical route in `src/data/research-projects.ts`. Inspect main, relevant open PR patches, public routes, author records and the private manuscript archive first. Record historical volume labels separately from current catalogue placement. Search title aliases and content overlap; do not infer originality from an unused URL. Raw manuscripts, controller paths, correspondence and evidence files remain outside this public Git repository.

Initialize an explicit private directory:

```sh
npm run research:project -- init the-autonomous-society /absolute/private/project-directory
npm run research:project -- verify /absolute/private/project-directory/research-project.json
```

Initialization is idempotent and refuses an unknown project or a directory inside the repository. Rerunning the same ID/directory preserves its existing manifest. The registry and normal route validator reject duplicate identities/routes. The verifier checks artifact bytes against the recorded digests and requires a checked evidence artifact for every completed stage. It records progress; it does not certify external delivery or manufacture approval.

## Eleven stages

| Stage                     | Required evidence before completion                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Proposal                  | Stable identity, scope, research questions and route reservation                                                                   |
| Overlap review            | Content-based redundancy matrix, latest edition identity and correction audit                                                      |
| Evidence review           | Claim-level sources, population, design, observation period, results, uncertainties, access and publication/correction status      |
| Standalone manuscript     | Complete editable paper, Markdown, PDF, bibliography, metadata, figures and reproducible data; no placeholder claims of submission |
| Book integration          | Next discovered revision, complete retained content, chapter map, refreshed contents and comparative report                        |
| Dropbox archive           | Exact private destination, manifest, completed sync/upload and full remote byte readback; open-format checks                       |
| Website integration       | Existing Astro components/registries, exact synopsis, related links, canonical metadata, navigation and accessible local render    |
| Editorial approval        | Actual item-level human decision on the exact edition; scope, reviewer, date, decision record and edition digest                   |
| Testing                   | Repository checks, normal and review boundary checks, desktop/mobile and relevant interaction tests, exact-head CI                 |
| Production deployment     | Approved PR merged through the protected production branch; existing Vercel team/project/commit verified                           |
| Post-release verification | Live HTTP, commit identity, deployment target, canonical, sitemap, citations, article and allowed downloads                        |

## Review without public exposure

Unapproved synopsis JSON belongs in the private project's `website` directory. For local review only:

```sh
IO_RESEARCH_LOCAL_REVIEW=true IO_RESEARCH_REVIEW_DIR=/absolute/private/project-directory/website npm run build
npm run preview -- --host 127.0.0.1
```

Local review emits a noindex route and local discovery links. The override is ignored in CI and whenever VERCEL or VERCEL_ENV is present. Ordinary production/preview builds emit no proposed research page, search entry, topic link, volume link, changelog item or sitemap entry. Do not copy a local review build into a deployment. Rebuild normally before release or PR verification.

## Approval and release

Review the exact synopsis JSON and its rendered Markdown/PDF. Record the human decision in `src/data/research-project-releases.ts` only after it occurs. Approval scope is `public-synopsis`; it grants no full-paper or book-download permission. The reviewed JSON object is copied as `edition`, alongside reviewer, approval date, an inspectable decision record and SHA-256 of `JSON.stringify(edition)` computed by `editionSha256`. Do not fill the record merely because this workflow or a broad commission exists. Editorial validation rejects changed content, incomplete approval and unknown/duplicate release IDs. Digests bind content; the recorded human decision and protected review remain necessary.

The approved record activates the existing route registry, search, topic discovery, Volume IV backlink and dated changelog. Keep proposed/research dates separate from actual public-release dates. Use `Article` structured data for a synopsis; never imply peer review or journal acceptance. Full manuscript downloads require the existing manuscript/asset release process, independently.

Run the repository's build, unit, publication, editorial, canonical, GSC, preview-indexing, SEO, E2E and production contracts in their documented modes. Preserve failing diagnostics. After successful CI and applicable approval, merge and deploy only to the existing Independent Observer Vercel project. Verify the actual production commit and canonical route. Search indexing and scholarly acceptance remain external outcomes, not deployment checks. No workflow command here publishes automatically.

## Reruns and rollback

Update the same project and canonical route. Increment manuscript/book revisions after checking the archive; preserve earlier editions. Match source hashes and compare content rather than creating duplicate papers for format variants. Amend the same draft PR when continuing an unreleased project. Removing a new release record and rebuilding withdraws its synopsis/discovery without deleting private files; coordinate any public withdrawal and redirects with editorial review. Preserve the last known-good production deployment before release.

## Psychiatric and psychological research extensions

Treat a new idea as an extension of the existing project unless a content audit supports a
separate contribution. Reconcile concurrently prepared manuscripts and branches before
assigning revision numbers; pin the actual source bytes and remap conflicting citation IDs.
Retain earlier editions and existing chapter identities. Document changed sections and
prove preservation outside them.

For mental-health questions, separate symptoms and diagnoses; incidence, prevalence and
recorded diagnosis; objective isolation and subjective loneliness; association and causal
identification. Examine reverse causality, diagnostic practice, healthcare access,
socioeconomic pressures, age and period effects. Evaluate depression, anxiety, ADHD,
schizophrenia and psychosis separately. Do not equate neural plasticity, behavioural
adjustment, institutional adaptation and biological evolution. Include protective effects,
contradictory studies, corrections and preprint versions.

A proposed framework must have observable variables, alternatives and falsification tests.
Conditional 2050 scenarios have no invented probabilities or projected psychiatric rates.
Numerical charts require a source, unit, observation period, data table and visible limits;
conceptual arrows must not look like estimated effects. The synopsis schema supports
source-linked sections and responsive charts; both belong to the content-bound approval.

The `reviewNote` must accurately state any outstanding specialist review. Record the
qualified reviewer's identity, relevant expertise, date, exact artifact digest, conclusions
and limitations privately before describing interpretations as expert validated. An author
release is distinct from specialist review and from an SSRN or ResearchGate submission.
No reviewer, decision, external acceptance or indexing result may be inferred or fabricated.
