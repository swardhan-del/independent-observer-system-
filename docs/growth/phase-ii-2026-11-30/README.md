# Independent Observer Phase II — 30 November 2026

Status: repository implementation for review; Google account setup, consent-based GA4 activation, newsletter account verification and payment activation are separate outstanding gates. The production site was not changed.

- [Current integration and technical audit](AUDIT.md)
- [Exact Google account actions](GOOGLE_OWNER_ACTIONS.md)
- [Search intent mapped to existing research](SEARCH_INTENT.md)
- [90-day plan, 12-month roadmap, newsletter and membership operations](OPERATING_PLAN.md)
- [Prioritized implementation backlog](BACKLOG.md)
- [Validation, provenance and rollback](VALIDATION.md)
- [All 77 audited canonical pages](canonical-inventory.csv)

Continue using [the existing weekly report](../../media-brand/templates/weekly-report.md), [measurement policy](../../media-brand/MEASUREMENT.md), and `npm run seo:report`. The new `plugins/seo/audience-framework.json` adds source definitions and empty 7/28/90-day comparison slots to that report. Empty means unavailable, not zero. Targets are kept separately from observations.

PR #101 already implements the private distribution desk and offline scorecard; PR #99 already contains a proposed 90-day controlled growth cycle. This package supplies the remaining Phase II account, acquisition and $2–3 membership decisions without copying those implementations. PR #104 already fixes the seven topic sitemap dates: retain that work for its own review.

The business objectives are 500,000 cumulative unique visitors, 100,000 returning readers, 50,000 confirmed free subscribers, 5,000 active paying members and $10,000–15,000 gross MRR at $2–3/month. They are objectives without a promised attainment date, not forecasts or current measurements. The 90-day and annual plans below are operating sequences, not promises of these audience totals.
