// Read-only post-deployment checks. Retry CDN propagation, not a broken release.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const fallback = "https://swardhan-del.github.io/independent-observer-system-/";
const canonical = "https://independentobserver.org/";
const expectedSha = process.env.GITHUB_SHA;
assert.match(expectedSha ?? "", /^[a-f0-9]{40}$/);
const fields = ["history", "politics", "economics", "law", "science", "technology"];

async function fetchText(path) {
  const url = new URL(path, fallback);
  url.searchParams.set("release", expectedSha);
  const response = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, url.href);
  return response.text();
}

function verifyHtml(html, path) {
  assert.ok(
    html.includes('<meta name="robots" content="noindex,follow">'),
    `Missing noindex: ${path}`,
  );
  assert.ok(
    html.includes(`<link rel="canonical" href="${new URL(path, canonical).href}">`),
    `Incorrect canonical: ${path}`,
  );
}

async function verify() {
  const build = JSON.parse(await fetchText("build-info.json"));
  assert.equal(build.commitSha, expectedSha, "Fallback is not serving the deployed commit");
  const paths = ["robots.txt", "sitemap.xml", "", "topics/"];
  paths.push(...fields.map((field) => `topics/${field}/`));
  const [robots, sitemap, home, topics, ...hubs] = await Promise.all(paths.map(fetchText));
  assert.match(robots, /^Disallow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${canonical}sitemap.xml`));
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.ok(locations.length > 0);
  assert.ok(locations.every((url) => url.startsWith(canonical)));
  assert.ok(locations.includes(`${canonical}topics/`));
  verifyHtml(home, "");
  verifyHtml(topics, "topics/");
  assert.equal((topics.match(/data-matrix-connected="true"/g) ?? []).length, 24);
  for (const [index, field] of fields.entries()) {
    const path = `topics/${field}/`;
    verifyHtml(hubs[index], path);
    assert.ok(hubs[index].includes(`id="${field}-catalogue"`));
    assert.ok(topics.includes(`href="/independent-observer-system-/${path}#${field}-catalogue"`));
  }
  console.log(`Live Pages fallback verified: ${expectedSha}`);
  console.log("24 cells, six hubs, noindex, canonical sitemap.");
}

for (let attempt = 1; attempt <= 6; attempt += 1) {
  try {
    await verify();
    break;
  } catch (error) {
    console.error(`Live verification attempt ${attempt}: ${error.message}`);
    if (attempt === 6) throw error;
    await delay(10000);
  }
}
