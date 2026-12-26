# Reader-brief dependency audit remediation

The dependency-only backport from PR #107 retains Astro 7.4.7 and the existing production/high and full/moderate npm audit gates. The `css-what` 8.1.0 override is intentional: SVGO 4.1.0 and css-select 6.0.0 declare `^7.0.0`, which excludes the patched major for GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942 and GHSA-9j36-46c5-8qff. The reference lockfile also updates Vite to 8.4.5, semver to 7.8.6 and Rolldown to 1.5.1.

Remove the override once upstream SVGO/css-select dependency ranges resolve to patched css-what without an override. Re-run both unchanged audit gates, the Astro SVG build/optimization check and the full local acceptance suite before removal. An audit reflects known advisories at execution time, not a guarantee of absolute security.

## Follow-up audit (December 25, 2026)

The reference backport eliminated the five originally identified advisories, but a fresh audit found six advisories in domutils <=4.0.2 (GHSA-42h4-gpjh-8xhf, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp, GHSA-67qx-9g9r-35qr). css-select 6.0.0 requests domutils ^3.2.2, so the patched 4.1.2 is selected by a second, css-select-scoped override. npm resolved the associated DOM dependencies; the unchanged Astro version and both audit gates remain mandatory. Remove this override once the upstream css-select/SVGO dependency chain selects an unaffected domutils release without it; repeat the full acceptance suite. Both cross-major overrides require compatibility review.
