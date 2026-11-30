import { describe, expect, it } from "vitest";
import { inspectPage, duplicateMetadata, mapLimit } from "./page-audit.mjs";
const url = "https://independentobserver.org/research/example/";
const fixture = `<html><head><title>Example</title><link rel="canonical" href="${url}">
<meta name="description" content="A useful explanation"><meta name="viewport" content="width=device-width">
${["title", "description", "image", "image:alt", "type"].map((p) => `<meta property="og:${p}" content="Example">`).join("")}
<meta property="og:url" content="${url}"><script type="application/ld+json">{"@type":"Article"}</script>
</head><body><main><h1>Example</h1><p>${"Evidence available without scripts. ".repeat(6)}</p><img src="/image.webp" alt=""></main></body></html>`;
describe("public page audit evidence", () => {
  it("accepts server-rendered content and decorative empty image alternatives", () => {
    expect(inspectPage(url, fixture).errors).toEqual([]);
  });
  it("detects header-only noindex, duplicate metadata and a broken image alternative", () => {
    const page = inspectPage(
      url,
      fixture.replace('alt=""', ""),
      new Headers({ "x-robots-tag": "noindex" }),
    );
    expect(page.errors).toContain("Public sitemap page is noindex");
    expect(page.missingAlt).toEqual(["/image.webp"]);
    const duplicates = duplicateMetadata([page, { ...page, url: url + "duplicate/" }]);
    expect(duplicates).toHaveLength(3);
  });
  it("rejects a client-only article shell and mismatched Open Graph canonical", () => {
    const page = inspectPage(
      url,
      fixture
        .replace(/<main>[\s\S]*?<\/main>/, '<main id="app"></main>')
        .replace(`content="${url}"`, 'content="https://example.org/"'),
    );
    expect(page.errors).toContain("Insufficient server-rendered main text");
    expect(page.errors).toContain("Open Graph URL differs from canonical");
  });
  it("retains input order while bounding concurrent crawl requests", async () => {
    let active = 0,
      peak = 0;
    const values = await mapLimit(
      [1, 2, 3, 4, 5],
      async (n) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 2));
        active--;
        return n * 2;
      },
      2,
    );
    expect(values).toEqual([2, 4, 6, 8, 10]);
    expect(peak).toBe(2);
  });
});
