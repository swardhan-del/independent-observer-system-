# Build dependency audit for the research release candidate

The first exact-head CI run stopped at the repository's existing dependency-audit gate. The lockfile contained vulnerable Vite 8.3.5, semver 7.8.5 and css-what 7.0.0, propagated through Astro's SVG tooling. Production-only audit passed; the build/test audit failed.

This revision keeps Astro 7.4.7 and the existing audit thresholds. Compatible transitive updates select Vite 8.4.5 and semver 7.8.6. An explicit css-what 8.1.0 override is required because the current SVGO/css-select dependency ranges do not select the patched major. This override should be removed when upstream ranges include a patched release. Full builds, SVG processing, publication checks and browser journeys provide compatibility coverage; the audit does not prove absence of all vulnerabilities.

Sources: [Vite advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7), [css-what advisory](https://github.com/advisories/GHSA-4x64-245j-54h4), [semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). The new local npm audit reports zero known vulnerabilities. No exploit was developed or run.
