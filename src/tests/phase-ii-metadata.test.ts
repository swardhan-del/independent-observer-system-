import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { releasedGreenPublications } from "../data/green-publications";

function schemas(path: string) {
  const html = readFileSync(`dist/${path}/index.html`, "utf8");
  const nodes = [
    ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].flatMap((m) => {
    const s = JSON.parse(m[1]);
    return s["@graph"] ?? [s];
  });
  return { html, nodes };
}
describe("truthful Phase II publication graph", () => {
  it("connects released articles, author, publication and primary image without invented review claims", () => {
    for (const article of releasedGreenPublications) {
      const { html, nodes } = schemas(`research/${article.slug}`);
      const schema = nodes.find((n) => n["@type"] === "Article");
      const ids = new Set(nodes.map((n) => n["@id"]));
      expect(ids.has(schema.author["@id"]), article.slug).toBe(true);
      expect(ids.has(schema.publisher["@id"]), article.slug).toBe(true);
      expect(ids.has(schema.image["@id"]), article.slug).toBe(true);
      expect(ids.has(schema.mainEntityOfPage["@id"]), article.slug).toBe(true);
      expect(html).toContain('data-research-reader="' + article.slug + '"');
      expect(nodes.some((n) => n["@type"] === "NewsArticle")).toBe(false);
    }
  });
  it("does not classify a documentary desk print capture as scholarly research", () => {
    const { nodes } = schemas("library/documents/documentary-projects-print-capture");
    expect(nodes.some((n) => n["@type"] === "Article")).toBe(true);
    expect(nodes.some((n) => n["@type"] === "ScholarlyArticle")).toBe(false);
  });
});
