// Public-page evidence only. No cookies, identifiers, credentials or article bodies in reports.
import { createHash } from "node:crypto";

export function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g)].map((m) => [
      m[1].toLowerCase(),
      m[2] ?? m[3] ?? "",
    ]),
  );
}

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const text = (html) =>
  html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function inspectPage(url, html, headers) {
  const meta = tags(html, "meta").map(attributes);
  const values = (key, value) =>
    meta.filter((m) => m[key]?.toLowerCase() === value).map((m) => m.content ?? "");
  const descriptions = values("name", "description");
  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => text(m[1]));
  const canonicals = tags(html, "link")
    .map(attributes)
    .filter((t) => t.rel === "canonical")
    .map((t) => t.href);
  const errors = [],
    warnings = [];
  if (titles.length !== 1 || !titles[0]) errors.push("Expected one nonempty title");
  if (descriptions.length !== 1 || !descriptions[0])
    errors.push("Expected one nonempty description");
  if (canonicals.length !== 1 || canonicals[0] !== url)
    errors.push("Canonical must match the audited URL");
  const robots = [
    ...values("name", "robots"),
    ...values("name", "googlebot"),
    headers?.get("x-robots-tag") ?? "",
  ].join(",");
  if (/\b(?:noindex|none)\b/i.test(robots)) errors.push("Public sitemap page is noindex");
  for (const property of [
    "og:title",
    "og:description",
    "og:url",
    "og:image",
    "og:image:alt",
    "og:type",
  ]) {
    if (!values("property", property)[0]) errors.push(`Missing ${property}`);
  }
  if (values("property", "og:url")[0] !== url) errors.push("Open Graph URL differs from canonical");
  if (!values("name", "viewport").some((v) => v.includes("width=device-width")))
    errors.push("Missing mobile viewport");
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  const mainText = text(main);
  if (mainText.length < 80) errors.push("Insufficient server-rendered main text");
  const headings = [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: text(m[2]),
  }));
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1)
      warnings.push(`Heading level jumps to H${headings[i].level}: ${headings[i].text}`);
  }
  const images = tags(html, "img").map(attributes);
  const missingAlt = images
    .filter((img) => !Object.hasOwn(img, "alt"))
    .map((img) => img.src ?? "unknown");
  if (missingAlt.length) errors.push(`Images missing alt attributes: ${missingAlt.length}`);
  const schemaTypes = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (attributes(`<script ${m[1]}>`).type !== "application/ld+json") continue;
    try {
      const data = JSON.parse(m[2]);
      for (const item of data["@graph"] ?? [data])
        schemaTypes.push(...[item["@type"]].flat().filter(Boolean));
    } catch {
      errors.push("Invalid JSON-LD");
    }
  }
  if (!schemaTypes.length) errors.push("Missing typed structured data");
  return {
    url,
    title: titles[0] ?? "",
    description: descriptions[0] ?? "",
    canonical: canonicals[0],
    robots,
    serverRenderedCharacters: mainText.length,
    mainTextSha256: createHash("sha256").update(mainText).digest("hex"),
    headings,
    imageCount: images.length,
    missingAlt,
    schemaTypes: [...new Set(schemaTypes)],
    errors,
    warnings,
  };
}

export function duplicateMetadata(pages) {
  const warnings = [];
  for (const key of ["title", "description", "mainTextSha256"]) {
    const seen = new Map();
    for (const page of pages) {
      if (!page[key]) continue;
      if (seen.has(page[key]))
        warnings.push(`Duplicate ${key}: ${seen.get(page[key])} and ${page.url}`);
      else seen.set(page[key], page.url);
    }
  }
  return warnings;
}

export async function mapLimit(items, operation, workers = 4) {
  let cursor = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: Math.min(workers, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await operation(items[index]);
      }
    }),
  );
  return results;
}
