import { publicPaperCatalogue } from "../data/reader-catalogue";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { publicDocumentItems } from "../data/documents";
import { authorIdentity } from "../data/identity";
import { paperDocuments } from "../data/papers";
import { seriesItems } from "../data/series";
import { volumeReels } from "../data/video-reels";
import { slugify } from "../lib/slugs";
import { libraryVolumeGuides } from "../../plugins/library-content/catalog";
import { volumeTopicConnections } from "../../plugins/topic-discovery/catalog";
import { indexableRouteRegistry } from "../data/route-registry";
import { socialPreviewCards } from "../data/social-preview-cards";

const distRoot = join(process.cwd(), "dist");
const routes = [
  { route: "/", file: "index.html" },
  { route: "/series/", file: "series/index.html" },
  ...seriesItems.map((entry) => ({
    route: `/series/${slugify(entry.title)}/`,
    file: `series/${slugify(entry.title)}/index.html`,
  })),
  { route: "/library/", file: "library/index.html" },
  { route: "/research/", file: "research/index.html" },
  { route: "/documentaries/", file: "documentaries/index.html" },
  { route: "/videos/", file: "videos/index.html" },
  { route: "/about/", file: "about/index.html" },
  { route: "/contact/", file: "contact/index.html" },
  { route: "/press/", file: "press/index.html" },
  { route: "/how-to-use-this-site/", file: "how-to-use-this-site/index.html" },
  { route: "/start/", file: "start/index.html" },
  { route: "/start-here/", file: "start-here/index.html" },
  { route: "/publication-operating-system/", file: "publication-operating-system/index.html" },
  { route: "/whats-new/", file: "whats-new/index.html" },
  { route: "/topics/", file: "topics/index.html" },
  { route: "/topics/history/", file: "topics/history/index.html" },
  { route: "/topics/politics/", file: "topics/politics/index.html" },
  { route: "/topics/economics/", file: "topics/economics/index.html" },
  { route: "/topics/law/", file: "topics/law/index.html" },
  { route: "/topics/science/", file: "topics/science/index.html" },
  { route: "/topics/technology/", file: "topics/technology/index.html" },
  ...publicDocumentItems.map((entry) => ({
    route: `/library/documents/${entry.id}/`,
    file: `library/documents/${entry.id}/index.html`,
  })),
] as const;
const sitemapRoutes = indexableRouteRegistry.map(({ route }) => route);
const greenPreviewRoutes = ["/research/regrowing-humanity/", "/research/borrowed-labor/"] as const;

function readOutput(relativePath: string) {
  return readFileSync(join(distRoot, relativePath), "utf8");
}

function tags(html: string, name: string) {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((match) => match[0]);
}

function attribute(tag: string, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`\\b${escaped}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2];
}

function metaContent(html: string, attributeName: "name" | "property", value: string) {
  const tag = tags(html, "meta").find((candidate) => attribute(candidate, attributeName) === value);
  return tag ? attribute(tag, "content") : undefined;
}

function canonical(html: string) {
  const tag = tags(html, "link").find((candidate) => attribute(candidate, "rel") === "canonical");
  return tag ? attribute(tag, "href") : undefined;
}
function sitemapLink(html: string) {
  const tag = tags(html, "link").find((candidate) => attribute(candidate, "rel") === "sitemap");
  return tag ? attribute(tag, "href") : undefined;
}

function jsonLd(html: string) {
  return tags(html, "script")
    .filter((tag) => attribute(tag, "type") === "application/ld+json")
    .map((tag) => {
      const start = html.indexOf(tag) + tag.length;
      const end = html.indexOf("</script>", start);
      return JSON.parse(html.slice(start, end));
    });
}

function ids(html: string) {
  return tags(html, "[a-z][a-z0-9-]*")
    .map((tag) => attribute(tag, "id"))
    .filter((value): value is string => Boolean(value));
}

function fileForPath(pathname: string, basePath: string) {
  expect(pathname.startsWith(basePath)).toBe(true);
  const relativePath = decodeURIComponent(pathname.slice(basePath.length)).replace(/^\/+/, "");
  return relativePath && !relativePath.endsWith("/")
    ? join(distRoot, relativePath)
    : join(distRoot, relativePath, "index.html");
}

function jpegDimensions(image: Buffer) {
  let offset = 2;
  const startOfFrameMarkers = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ]);

  while (offset < image.length) {
    if (image[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = image[offset + 1];
    offset += 2;
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    const segmentLength = image.readUInt16BE(offset);
    if (startOfFrameMarkers.has(marker)) {
      return {
        height: image.readUInt16BE(offset + 3),
        width: image.readUInt16BE(offset + 5),
      };
    }
    offset += segmentLength;
  }

  throw new Error("The social image does not contain JPEG dimensions.");
}

describe("built website", () => {
  it("builds every public route", () => {
    for (const { file } of routes) expect(existsSync(join(distRoot, file))).toBe(true);
  });

  it("renders the homepage hero with an actionable four-volume index", () => {
    const html = readOutput("index.html");

    expect(html).toContain("Choose a volume to enter the research");
    expect(html).toContain('aria-label="Explore the four volumes"');
    expect(html).toContain("hero-volume-link");
  });

  it("publishes a practical press and collaboration page", () => {
    const html = readOutput("press/index.html");

    expect(html).toContain("Press &amp; collaboration");
    expect(html).toContain("Siddhartha Harsh Wardhan");
    expect(html).toContain("Interview and discussion themes");
    expect(html).toContain("Selected work");
    expect(html).toContain("Media and collaboration inquiries");
    expect(html).toContain("0009-0005-4228-1124");
    expect(html).toContain("/library/documents/who-deported-more/");
  });

  it("keeps the homepage volume map compact and links each existing volume", () => {
    const html = readOutput("index.html");
    expect(html).toContain("One method. Four connected questions.");
    expect(html).toContain("The volumes remain in development.");
    for (const item of seriesItems)
      expect(html).toContain(sitePathForTest(`/series/${slugify(item.title)}/`));
    expect(html).not.toContain('class="homepage-volume-card"');
  });

  it("builds robots, sitemap, and 404 output", () => {
    expect(existsSync(join(distRoot, "robots.txt"))).toBe(true);
    expect(existsSync(join(distRoot, "sitemap.xml"))).toBe(true);
    expect(existsSync(join(distRoot, "feed.atom.xml"))).toBe(true);
    expect(existsSync(join(distRoot, "404.html"))).toBe(true);
  });

  it("builds a distinct playable MP4 preview library for every volume", () => {
    const html = readOutput("videos/index.html");

    expect(tags(html, "video")).toHaveLength(volumeReels.length);
    for (const reel of volumeReels) {
      const mediaPath = join(distRoot, reel.mediaUrl.replace(/^\//, ""));
      expect(existsSync(mediaPath), `${reel.mediaUrl} was not copied to dist`).toBe(true);
      expect(readFileSync(mediaPath).subarray(4, 8).toString()).toBe("ftyp");
      expect(html).toContain(reel.title);
      expect(html).toContain(reel.mediaUrl);
    }
  });

  it("renders the evidence video with its compact hero and fuller description", () => {
    const html = readOutput("videos/why-evidence-alone-is-not-enough/index.html");

    expect(html).toContain("video-detail-hero");
    expect(html).toContain("authenticated, interpreted, and carried into institutional review");
    expect(html).toContain("What this video is for.");
    expect(html).toContain("missing steps between a record and a public response");
    expect(html).toContain("What the video follows");
    expect(html).toContain("The institutional test");
  });

  it("explains what each catalogue volume represents", () => {
    const html = readOutput("series/index.html");
    expect(html).toContain("Four connected volumes explore evidence, power, work and technology");
    expect(html).toContain("Browse available reading");
    expect(html).toContain("An entry marked publication pending is not a released paper");
  });

  it("keeps the repeated site-footer introduction concise", () => {
    const html = readOutput("index.html");

    expect(html).toContain(
      "A single-author, four-volume inquiry into evidence, institutions, political economy, science, and technology.",
    );
    expect(html).not.toContain("Volume I establishes the method");
  });

  it("publishes the audited governance disclosures and single-author contact wording", () => {
    const governance = readOutput("governance/index.html");
    const contact = readOutput("contact/index.html");

    expect(governance).toContain("Editorial standards, corrections &amp; privacy");
    expect(governance).toContain("Last reviewed:");
    for (const label of [
      "Working-paper summary",
      "Full working paper",
      "Published article / published document",
      "Research preview / media preview",
      "In editorial development / publication pending",
      "Reference document / guide",
      "Public learning exercise",
    ]) {
      expect(governance).toContain(label);
    }
    expect(governance).toContain("single-author research and media project");
    expect(governance).toContain(
      "no production analytics provider or outbound analytics transport",
    );
    expect(governance).toContain("GitHub Pages");
    expect(governance).not.toContain("TODO (owner):");
    expect(governance).toContain("/latest/#latest-revisions-title");
    expect(contact).toContain("Write to the author.");
    expect(contact).not.toContain("TODO (owner):");
    expect(contact).not.toContain("research desk");
  });

  it("makes publication records, revision boundaries, and the reader guide discoverable", () => {
    const guide = readOutput("how-to-use-this-site/index.html");
    const latest = readOutput("latest/index.html");
    const document = readOutput("library/documents/who-deported-more/index.html");

    expect(guide).toContain("Start with the publication record");
    expect(guide).toContain("Read the status before the argument");
    expect(guide).toContain("Cite the public record accurately");
    expect(latest).toContain("Read the record, not only the headline");
    expect(latest).toContain("Revision log and corrections");
    expect(document).toContain("Publication record");
    expect(document).toContain("Revision history:");
    expect(document).toMatch(/<dt[^>]*>Posted<\/dt>/);
    expect(document).toContain("Cite this page");
    expect(document).toContain(
      "Independent Observer, 13 October 2025. https://independentobserver.org/library/documents/who-deported-more/",
    );

    const pendingPreview = readOutput("research/regrowing-humanity/index.html");
    expect(pendingPreview).toContain("Concept preview · publication pending");
    expect(pendingPreview).not.toContain("<dt>Published</dt>");
    expect(pendingPreview).not.toMatch(/<summary[^>]*>Cite this page<\/summary>/);
    expect(pendingPreview).not.toContain('"datePublished"');

    const monthOnlyManuscript = readOutput("library/manuscripts/manifesto-of-a-destiny/index.html");
    expect(monthOnlyManuscript).toMatch(/<dt[^>]*>Source date<\/dt>/);
    expect(monthOnlyManuscript).not.toMatch(/<summary[^>]*>Cite this page<\/summary>/);

    const completeManuscript = readOutput("library/manuscripts/quiet-wealth/index.html");
    expect(completeManuscript).toMatch(/<summary[^>]*>Cite this page<\/summary>/);
    expect(completeManuscript).toContain(
      "Independent Observer, 28 September 2025. 1.0. https://independentobserver.org/library/manuscripts/quiet-wealth/",
    );
  });

  it("keeps the expanded Regrowing preview navigable without declaring a release", () => {
    const html = readOutput("research/regrowing-humanity/index.html");
    expect(metaContent(html, "name", "robots")).toBe("noindex,follow");
    expect(html).toContain("Concept preview · publication pending");
    expect(html).toContain("Web preview v2");
    expect(html).toContain('href="#evidence-setting"');
    expect(html).toContain('id="evidence-setting"');
    expect(html).toContain('aria-label="Source 1 for paragraph 5"');
    expect(html).toContain('href="#paragraph-5"');
    expect(html).toContain("https://doi.org/10.1016/S0140-6736(12)61816-9");
    expect(html).toContain("https://doi.org/10.1126/scitranslmed.3006820");
    expect(html).toContain("small cohorts or specialized programs");
    expect(html).toContain("not a preregistered systematic review or meta-analysis");
    expect(html).toContain("AI assistance was used");
    expect(html).toContain("source edition");
    expect(html).not.toContain('"datePublished"');
    expect(html).not.toMatch(/<summary[^>]*>Cite this page<\/summary>/);
    for (const output of ["sitemap.xml", "feed.xml", "feed.atom.xml"])
      expect(readOutput(output)).not.toContain("/research/regrowing-humanity/");
  });

  it("keeps unreleased candidates on Latest while publication approval is pending", () => {
    const latestHtml = readOutput("latest/index.html");
    const changelogHtml = readOutput("whats-new/index.html");

    expect(latestHtml).not.toContain(
      "No new formal release is recorded in the publication log yet.",
    );
    expect(latestHtml).toContain('href="/research/the-independent-observer-method/"');
    expect(latestHtml).toContain('href="/research/democracys-achilles-heel/"');
    expect(latestHtml).toContain("Research currently in development");
    expect(latestHtml).toContain("Regrowing Humanity");
    expect(latestHtml).toContain("Democracy’s Achilles’ Heel");
    expect(latestHtml).toContain("in development");
    expect(changelogHtml).toContain("Website improvements");
    expect(changelogHtml).not.toContain("Regrowing Humanity");
  });

  it("offers four distinct released features and a route to the complete library", () => {
    const html = readOutput("index.html");
    const cards = tags(html, "article").filter((tag) =>
      attribute(tag, "data-featured-investigation"),
    );
    expect(cards).toHaveLength(4);
    expect(new Set(cards.map((tag) => attribute(tag, "data-featured-investigation"))).size).toBe(4);
    expect(html).toContain("Choose your first read");
    expect(html).toContain('aria-label="Choose an investigation"');
    expect(readOutput("start/index.html")).toContain("library/documents/who-deported-more/");
    expect(html).toContain(`Explore all ${publicPaperCatalogue.length} author paper pages`);
    expect(html).toContain(sitePathForTest("/library/"));
    expect(html).toContain("Featured investigations");
    expect(html).not.toContain("/Independent Observer desktop/");
  });

  it("connects the workforce reader brief to the released article and free newsletter", () => {
    const headline = "AI Is Making Workers More Productive. But Who Gets Richer?";
    const home = readOutput("index.html");
    const article = readOutput("research/the-last-human-workforce/index.html");
    const joinPage = readOutput("join/index.html");

    expect(home).toContain(headline);
    for (const html of [article, joinPage]) {
      expect(html).toContain("5,172 customer-support agents");
      expect(html).toContain("approximately 30%");
      expect(html).toContain("one customer-support setting");
    }
    expect(joinPage).toContain(headline);
    expect(joinPage).toContain(sitePathForTest("/research/the-last-human-workforce/"));
    expect(joinPage).toContain(sitePathForTest("/research/the-last-human-workforce/#source-2"));
    expect(joinPage).toContain("Subscribe free to The Observer Brief on Substack");
  });

  it("keeps public library context visible without requiring a disclosure control", () => {
    const html = readOutput("library/index.html");

    expect(html).toContain("Previews, volume guides and publication boundaries.");
    expect(html).toContain("These reader-facing records are public.");
    expect(html).not.toContain("Draft previews, volume guides and editorial context</summary>");
  });

  it("keeps the public-document catalogue compact while retaining every record in the page", () => {
    const html = readOutput("library/index.html");
    const publicDocumentCards = tags(html, "article").filter((tag) =>
      tag.includes("data-public-document-card"),
    );

    const paperDocumentIds = new Set(publicPaperCatalogue.map((document) => document.id));
    const otherPublicDocumentCount = publicDocumentItems.filter(
      (document) => !paperDocumentIds.has(document.id),
    ).length;

    expect(publicDocumentCards).toHaveLength(otherPublicDocumentCount);
    expect(publicDocumentCards.every((card) => !/\shidden(?:\s|>|=)/.test(card))).toBe(true);
    if (otherPublicDocumentCount > 6) {
      const showMore = tags(html, "button").find((tag) =>
        tag.includes("data-public-document-more"),
      );
      expect(html).toContain("Show more public records");
      expect(showMore).toMatch(/\shidden(?:\s|>|=)/);
    }
    expect(html).toContain("Paper records are searchable above.");
  });

  it("makes the expanded public research index discoverable without exposing source files", () => {
    const html = readOutput("research/index.html");

    expect(html).toContain("<strong>27</strong>");
    expect(html).toContain("matched paper records");
    expect(html).toContain("Newer public records, ready to follow.");
    expect(html).toContain("Citizens Without a Country");
    expect(html).toContain("Entanglement, No-Signalling");
    expect(html).not.toMatch(/dropbox/i);
    expect(html).not.toMatch(/\.docx|\.pdf/i);
  });

  it("places the verified Volume I author papers in the public preview", () => {
    const html = readOutput("series/independent-observer/index.html");

    expect(html).toContain("How to read Volume I");
    expect(html).toContain("Capital Amplification and the Myth of Equal Opportunity");
    expect(html).toContain("From Plato to Chomsky: Democracy, Mass Manipulation");
    expect(html).toContain("Three Volume I papers currently have matched public paper records");
    expect(html).toContain("36 downloads and 137 abstract views");
    expect(html).toContain("not quality scores, citations, endorsements, or peer review");
    expect(html).toContain("Author papers with reviewed public records.");
    expect(html).toContain("A Systems-Centered Manifesto on Automation");
    expect(html).toContain("The Illusion of Equality");
    expect(html).toContain("Why it matters to Volume I.");
    expect(html).toContain("Other files marked");
    expect(html).not.toContain('id="featured-preprints-title"');
    expect(html).toContain("detail-volume-paper-media");
    expect(html).toContain("volume-i-evidence-and-institutional-denial.mp4");
    expect(html).toContain("Related preview reel · When Evidence Meets Institutional Denial");
    expect(html).toContain("Explore the Volume I reel →");
    expect(html).toContain("Volume I: from evidence to democratic capacity");
    expect(html).toContain("Read the Foundational Manifesto through the Volume I method");
    expect(html).toContain("A public claim becomes more correctable");
    expect(html).toContain("Can this method increase usable democratic capacity");
    expect(html).not.toContain("Reserved for the eventual, reviewed thesis.");
  });

  it("renders Volume I's expanded research map", () => {
    const html = readOutput("library/index.html");

    expect(html).toContain("From Plato to Chomsky: Democracy, Mass Manipulation");
    expect(html).toContain("Study the Wall: Social Injustice, Institutional Power");
    expect(html).toContain("The Death of Evidentiary Patience: Race, Social Media");
    expect(html).toContain("Reputation Debt: How Public Contempt Creates Future Cooperation Costs");
    expect(html).toContain("The Security of Memory: State Funerals, Political Legacies");
    expect(html).toContain("The Silent Archivist: Lawful Documentation and Deferred Disclosure");
    expect(html).toContain("V-Dem, Worldwide Governance Indicators, aid, and administrative data");
    expect(html).toContain("not public author paper pages or finished publications");
  });

  it("renders the History hub's research-grounded overview", () => {
    const html = readOutput("topics/history/index.html");

    expect(html).toContain("History is a way to trace how colonization, industrialization");
    expect(html).toContain("History on this site is treated as an active system");
    expect(html).toContain("From Colonization to China’s Rise");
    expect(html).toContain("state funerals, structural literacy, and institutional memory");
    expect(html).toContain("underlying drafts remain unlinked and unpublished");
  });

  it("renders the About page's interactive four-volume research atlas", () => {
    const html = readOutput("about/index.html");
    const tabs = tags(html, "a").filter((tag) => attribute(tag, "data-about-volume-tab"));
    const panels = tags(html, "article").filter((tag) => attribute(tag, "data-about-volume-panel"));
    const hrefs = tags(html, "a")
      .map((tag) => attribute(tag, "href"))
      .filter((href): href is string => Boolean(href));

    expect(html).toContain("The project in four movements");
    expect(html).toContain("Observe. Locate power. Follow the cost. Govern the future.");
    expect(html).toContain("Observe and document.");
    expect(html).toContain("Locate power and sovereignty.");
    expect(html).toContain("Examine work, taxation, and social citizenship.");
    expect(html).toContain("Test technological change against human capability.");
    expect(html).toContain("Representative research directions");
    expect(html).toContain("research directions in development");
    expect(html).toContain("Nothing here announces a finished publication, peer review");
    expect(tabs).toHaveLength(4);
    expect(panels).toHaveLength(4);

    for (const [index, item] of seriesItems.entries()) {
      const key = slugify(item.volume);
      const tabId = `about-volume-tab-${key}`;
      const panelId = `about-volume-panel-${key}`;
      const titleId = `about-volume-title-${key}`;
      const tab = tabs.find((candidate) => attribute(candidate, "data-about-volume-tab") === key);
      const panel = panels.find(
        (candidate) => attribute(candidate, "data-about-volume-panel") === key,
      );
      const guide = libraryVolumeGuides.find((candidate) => candidate.volume === item.volume);
      const connection = volumeTopicConnections[item.volume];

      expect(tab).toBeDefined();
      expect(attribute(tab!, "id")).toBe(tabId);
      expect(attribute(tab!, "href")).toBe(`#${panelId}`);
      expect(panel).toBeDefined();
      expect(attribute(panel!, "id")).toBe(panelId);
      expect(attribute(panel!, "aria-labelledby")).toBe(titleId);
      expect(panel).not.toMatch(/\shidden(?:\s|>|=)/i);
      expect(html).toContain(`Step ${index + 1} of 4`);
      expect(html).toContain(item.title);
      expect(html).toContain(item.status);
      expect(html).toContain(guide?.focus);
      expect(html).toContain(guide?.importance);
      expect(html).toContain(connection.lens);

      for (const paper of guide?.researchPapers.slice(0, 3) ?? []) {
        expect(html).toContain(paper.title);
        expect(html).toContain(paper.description);
      }

      const seriesPath = `/series/${slugify(item.title)}/`;
      expect(hrefs).toContain(new URL(sitePathForTest(seriesPath), homeCanonical).pathname);
      for (const entry of connection.contentLinks) {
        expect(html).toContain(entry.kind);
        expect(html).toContain(entry.label);
        expect(hrefs).toContain(new URL(sitePathForTest(entry.path), homeCanonical).pathname);
      }
      for (const slug of connection.topicSlugs) {
        const topicPath = `/topics/${slug}/`;
        expect(hrefs).toContain(new URL(sitePathForTest(topicPath), homeCanonical).pathname);
      }
    }

    expect(html).not.toMatch(/dropbox/i);
    expect(html).not.toMatch(/publication approved|peer-reviewed volume/i);
    expect(html).not.toContain("topic-volume-map");
  });

  it("renders the About page's concise project message before the detailed atlas", () => {
    const html = readOutput("about/index.html");

    expect(html).toContain("<h1>The Independent Observer</h1>");
    expect(html).toContain("One project. Four volumes.");
    expect(html).toContain('class="section section-navy about-program"');
    expect(html).toContain("Read the program as a sequence");
    expect(html).toContain("Observation and evidence");
    expect(html).toContain("Institutions and sovereignty");
    expect(html).toContain("Work and social citizenship");
    expect(html).toContain("Science and capability");
    expect(html).toContain("who can set the agenda");
    expect(html).toContain("who absorbs the cost of economic change");
    expect(html).toContain("human agency");
    expect(html).not.toContain("Independence is a method, not a pose.");
  });

  it("keeps the History hub topic-specific without repeating the full volume map", () => {
    const html = readOutput("topics/history/index.html");

    expect(html).toContain("Public discovery map");
    expect(html).toContain(
      "Mapped to Volume I, Volume II, Volume III, and Volume IV in the four-volume spine.",
    );
    expect(html).toContain('id="history-catalogue"');
    expect(html).toContain("Historical technological transitions and changing human capability");
    expect(html).not.toContain("The Wardhan Tax Doctrine");
    expect(html).toContain("History");
    expect(html).not.toContain("One project, four connected volumes.");
    expect(html).not.toContain('class="topic-volume-map"');
  });

  it("shows Politics public outputs while preserving the standalone release boundary", () => {
    const html = readOutput("topics/politics/index.html");

    expect(html).toContain("Start with a working-paper summary");
    expect(html).toContain("Public outputs in this map");
    expect(html).toContain("Could America Leave NATO?");
    expect(html).toContain("The Latino Irony: Why Many Hispanic Americans Support Donald Trump");
    expect(html).toContain(
      "From Colonization to China’s Rise: How Historical Power Shifts Still Shape Global Politics and Democracy",
    );
    expect(html).toContain("Each link explains what is available");
    expect(html).not.toContain("has no released article in this field at present");
  });

  it("collapses the empty Politics topic track without inventing a sixth card", () => {
    const html = readOutput("topics/politics/index.html");

    expect(html).toContain("topic-hub-grid");
    expect(html).toContain("The Latino Irony: Why Many Hispanic Americans Support Donald Trump");
    expect(html).toContain("Choose another path");
    expect(readFileSync(join(process.cwd(), "src/styles/global.css"), "utf8")).toContain(
      ".topic-hub-grid {\n  grid-template-columns: repeat(auto-fit",
    );
  });

  it("maps the requested History and Politics cross-volume connections", () => {
    const html = readOutput("topics/index.html");

    expect(html).toContain("History, Volume III");
    expect(html).toContain("Politics, Volume IV");
    expect(html).toContain("Children Left Behind After a War");
    expect(html).toContain("The Empire of Distraction");
    expect(html).toContain("Technical capability becomes political through procurement");
  });

  it("renders all topic-volume cells and verifies every curated internal destination", () => {
    const html = readOutput("topics/index.html");
    const cells = tags(html, "button").filter((tag) => tag.includes("data-matrix-cell"));
    const connected = cells.filter((tag) => attribute(tag, "data-matrix-connected") === "true");

    expect(cells).toHaveLength(24);
    expect(connected).toHaveLength(24);
    const scienceCells = connected.filter((tag) => attribute(tag, "data-matrix-topic") === "science");
    expect(scienceCells).toHaveLength(4);
    for (const field of ["history", "politics", "economics", "law", "science", "technology"]) {
      expect(connected.filter((tag) => attribute(tag, "data-matrix-topic") === field)).toHaveLength(
        4,
      );
      const hub = readOutput(`topics/${field}/index.html`);
      expect(hub).toContain(`id="${field}-catalogue"`);
    }
    expect(html).toContain("Volume IV");
    expect(html).toContain("The Last Human Workforce");

    for (const cell of connected) {
      const serializedLinks = attribute(cell, "data-matrix-links")
        ?.replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&")
        .replaceAll("&#39;", "'");
      const links = JSON.parse(serializedLinks ?? "[]") as Array<{ path: string; label: string }>;
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        const pathname = new URL(link.path, "https://independentobserver.org").pathname;
        const outputPath = join(distRoot, pathname.replace(/^\//, ""), "index.html");
        expect(existsSync(outputPath), `${link.label} should resolve to ${pathname}`).toBe(true);
      }
    }
  });

  it("shows accurate availability for work that remains in editorial development", () => {
    const html = readOutput("topics/science/index.html");

    expect(html).toContain(
      "Regrowing Humanity: How Robotic Limbs Are Becoming Integrated Extensions of the Human Body",
    );
    expect(html).toContain("Science research catalogue");
    expect(html).toContain("Scientific infrastructure energy and computation");
    expect(html).toContain("Programmable Gene Silencing");
    expect(html).toContain("topic-review-grid");
    expect(html).toContain("Public preview available");
    expect(html).toContain("A selected research article and the Volume IV roadmap are public");
    expect(html).not.toContain("Project outline · not a published article");
  });

  it("renders the Volume II shelf with method, contribution, and public-safe papers", () => {
    const html = readOutput("library/index.html");

    expect(html).toContain("Volume II: make power legible.");
    expect(html).toContain("How the power inquiry is assembled.");
    expect(html).toContain("Contribution to Volume II.");
    expect(html).toContain("Working-paper summary");
    expect(html).toContain("Two Masks, One Face: State Capitalism");
    expect(html).toContain("The Geography of Enslaved Wealth");
    expect(html).toContain("volume-ii-sovereignty.jpg");
    expect(html).not.toMatch(/dropbox/i);
  });

  it("renders the forthcoming four-book roadmap without release or sales claims", () => {
    const html = readOutput("documentaries/index.html");

    expect(html).toContain("The Work Behind the Machine");
    expect(html).toContain("AI &amp; Human Capability · Volume IV");
    expect(existsSync(join(distRoot, "documentaries/the-work-behind-the-machine/index.html"))).toBe(
      true,
    );
    expect(html).toContain("Four books, one connected inquiry.");
    expect(html).toContain("Independent Observer");
    expect(html).toContain("The Empire Beneath Democracy");
    expect(html).toContain("Managed Decline");
    expect(html).toContain("The Last Human Workforce");
    expect(html).toContain("Meet the four planned books behind Independent Observer");
    expect(html).toContain("how a claim becomes accountable");
    expect(html).toContain("who can set the agenda");
    expect(html).toContain("who carries the cost of economic change");
    expect(html).toContain("shared human capability");
    expect(html).toContain("Planned book · not released");
    expect(html).toContain("There are no Amazon listings, sales links, release dates");
    expect(html).not.toContain("Buy now");
  });

  it("renders additional reel storyboards while keeping playable media count at four", () => {
    const html = readOutput("videos/index.html");

    expect(html).toContain("More questions are in storyboard.");
    expect(html).toContain("The Record Before the Reaction");
    expect(html).toContain("Capability Has a Supply Chain");
    expect(html).toContain("Storyboard treatment · no playable media yet");
    expect(html).toContain("no playable media or release is represented");
    expect(tags(html, "video")).toHaveLength(volumeReels.length);
  });

  it("renders the inquiry route with disclosure and a no-storage boundary", () => {
    const html = readOutput("contact/index.html");

    expect(html).toContain("Questions, evidence and constructive objections.");
    expect(html).toContain('action="mailto:swardhan1@icloud.com"');
    expect(html).toContain('id="contact-disclosure"');
    expect(html).toContain("threats, harassment, profanity");
    expect(html).toContain("Nothing is stored by this site");
    expect(html).toContain("An inquiry does not guarantee a response");
    expect(html).toContain("A small public Q&amp;A.");
    expect(html).not.toContain("Contact is not open yet.");
  });

  it("renders the series and start visual entry points", () => {
    const seriesHtml = readOutput("series/index.html");
    const startHtml = readOutput("start/index.html");

    expect(seriesHtml).toContain("Four questions. One connected program.");
    expect(seriesHtml).toContain("volume-visual-strip");
    expect(startHtml).toContain("Start with a question.");
    expect(startHtml).toContain("reading-journeys");
    expect(startHtml).toContain("Explore the four-volume research roadmap");
    expect(startHtml).not.toContain("public author paper pages");
  });

  it("renders Volume II's four research families and four principles in Public Preview", () => {
    const html = readOutput("series/the-empire-beneath-democracy/index.html");

    expect(html).toContain("Four paper families. Four principles.");
    expect(html).toContain("Democracy, institutions, and party power");
    expect(html).toContain("Immigration, citizenship, and border");
    expect(html).toContain("Civil rights, carceral state, and legal power");
    expect(html).toContain("Empire, geopolitics, and sovereignty");
    expect(html).toContain("Formal democracy is not the same as usable power.");
    expect(html).toContain("Definitions are part of evidence.");
    expect(html).toContain("Sovereignty is relational and material.");
    expect(html).toContain("Enforcement reveals how power is organized.");
    expect(html).toContain(
      "Democracy, Institutions, and Party Power: Representation, Agenda-Setting, and the Architecture of Usable Authority",
    );
    expect(html).toContain(
      "Immigration, Citizenship, and Border Governance: Membership, Enforcement, and the Administrative State",
    );
    expect(html).toContain(
      "Civil Rights, the Carceral State, and Legal Power: Doctrine, Discretion, and Unequal Exposure",
    );
    expect(html).toContain(
      "Empire, Geopolitics, and Sovereignty: External Power, Resource Systems, and Practical Independence",
    );
    expect(html).toContain("Why it matters to Volume II.");
    expect(html).toContain("Representative paper titles and descriptions");
    expect(html).toContain(
      "Citizens Without a Country: The Democratic Legitimacy Crisis of Non-Resident Birthright Voting in U.S. Federal Elections",
    );
    expect(html).toContain("Public paper record");
    expect(html).toContain("Mapped research direction");
    expect(html).toContain("public editorial synthesis");
  });

  it("renders Volume IV's capability-specific evidence layer and claim map", () => {
    const html = readOutput("series/the-last-human-workforce/index.html");

    expect(html).toContain("Volume IV: from technology to human capability");
    expect(html).toContain("Volume IV public catalogue entry");
    expect(html).toContain("The public catalogue identifies The Last Human Workforce");
    expect(html).toContain("Technological progress becomes human capability");
    expect(html).toContain("not an established causal finding");
    expect(html).toContain("What evidence would show that a new system expands capability");
    expect(html).not.toContain("Reserved for the eventual, reviewed thesis");
  });

  it("renders Volume III's descriptive research map in the public library", () => {
    const html = readOutput("library/index.html");

    expect(html).toContain("fragmented service, platform, and data work");
    expect(html).toContain("From Pockets to Portfolios: Terry v. Ohio");
    expect(html).toContain("The Economics of Color: How De-industrialization");
    expect(html).toContain("Welfare, Wealthfare, and Social Control in Advanced Democracies");
    expect(html).toContain("The Administrative University: Bureaucratic Expansion");
    expect(html).toContain(
      "Hours to Ownership: Why the AI Industrial Revolution Rewires Inequality",
    );
    expect(html).toContain(
      "https://www.researchgate.net/publication/396766821_Hours_to_Ownership_Why_the_AI_Industrial_Revolution_Rewires_Inequality",
    );
    expect(html).toContain("Open verified ResearchGate preprint");
    expect(html).toContain("The Perception Proxy: From Factory Collapse to Podcast Rage");
    expect(html).toContain("Provides a central Volume III bridge");
    expect(html).toContain("not public author paper pages or finished publications");
  });

  it("renders Volume IV's interdisciplinary research map in the public library", () => {
    const html = readOutput("library/index.html");

    expect(html).toContain("usable human capability");
    expect(html).toContain("When Real Science Becomes Science Fiction");
    expect(html).toContain("Quantum Computing, Antimatter, and the Next Energy Revolution");
    expect(html).toContain("Entanglement, No-Signalling, and the Real Path to Quantum Advantage");
    expect(html).toContain("The Rival the West Built");
    expect(html).toContain("Regrowing Humanity: How Robotic Limbs");
    expect(html).toContain("Environmental Instability, Developmental Timing");
    expect(html).toContain("Mind Hive Horizons");
    expect(html).toContain("ADHD in a Cage");
    expect(html).toContain("The Last Human Workforce: Automation, AI");
    expect(html).toContain("Neuroprosthetics and embodied capability");
    expect(html).toContain("not public author paper pages or finished publications");
  });

  it("keeps internal archive-provider and chatbot language out of public pages", () => {
    for (const { file } of routes) {
      const html = readOutput(file);
      expect(html).not.toMatch(/dropbox/i);
      expect(html).not.toMatch(/chatbot|chat bot/i);
    }
  });

  it("excludes the staged Evidence Lab from public output and discovery", () => {
    expect(existsSync(join(distRoot, "review/regrowing-humanity/index.html"))).toBe(false);
    expect(readOutput("sitemap.xml")).not.toContain("/review/regrowing-humanity/");
    expect(readOutput("feed.xml")).not.toContain("/review/regrowing-humanity/");
  });

  it("keeps the four unreleased curated research previews noindex and outside release discovery", () => {
    const sitemap = readOutput("sitemap.xml");
    const atom = readOutput("feed.atom.xml");
    const rss = readOutput("feed.xml");

    for (const route of greenPreviewRoutes) {
      const html = readOutput(`${route.slice(1)}index.html`);
      expect(metaContent(html, "name", "robots"), route).toBe("noindex,follow");
      expect(sitemap, route).not.toContain(route);
      expect(atom, route).not.toContain(route);
      expect(rss, route).not.toContain(route);
    }
  });

  it("publishes the four reviewed editions in search, sitemap and feeds", () => {
    for (const slug of [
      "the-independent-observer-method",
      "democracys-achilles-heel",
      "the-last-human-workforce",
      "the-server-as-a-furnace",
    ]) {
      const route = `/research/${slug}/`;
      const html = readOutput(`research/${slug}/index.html`);
      expect(metaContent(html, "name", "robots")).not.toBe("noindex,follow");
      expect(html).toContain("Published article");
      expect(html).toContain("Web adaptation v2");
      expect(html).toContain(
        ["the-last-human-workforce", "the-server-as-a-furnace"].includes(slug)
          ? "2026-10-09"
          : "2026-09-18",
      );
      for (const file of [
        "sitemap.xml",
        "feed.xml",
        "feed.atom.xml",
        "search-index.json",
        "search-index-v1.json",
      ])
        expect(readOutput(file)).toContain(route);
    }
    for (const slug of [
      "administrative-obstruction-medical-education",
      "cross-border-academic-obstruction-monitoring",
    ]) {
      expect(existsSync(join(distRoot, `research/${slug}/index.html`))).toBe(false);
      expect(readOutput("sitemap.xml")).not.toContain(slug);
      expect(readOutput("feed.xml")).not.toContain(slug);
    }
  });

  it("keeps preview candidates out of Atom until release approval", () => {
    const atom = readOutput("feed.atom.xml");
    expect(atom).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
    expect(atom).toMatch(/<updated>\d{4}-\d{2}-\d{2}T00:00:00Z<\/updated>/);
    expect(atom).toContain("<author><name>Independent Observer</name></author>");
    expect([...atom.matchAll(/<entry>/g)]).toHaveLength(5);
  });

  it("keeps the retired operating-system document out of public output", () => {
    const documentPath = join(
      distRoot,
      "documents/independent-observer-publication-operating-system-2026.docx",
    );
    const legacy = readOutput("publication-operating-system/index.html");
    expect(existsSync(documentPath)).toBe(false);
    expect(legacy).toContain('name="robots" content="noindex,follow"');
    expect(legacy).toContain("/governance/");
  });

  it("keeps the legacy Start Here route out of indexing and points it to the current route", () => {
    const html = readOutput("start-here/index.html");
    expect(metaContent(html, "name", "robots")).toBe("noindex,follow");
    expect(html).toContain('http-equiv="refresh"');
    expect(html).toContain(`href="${basePath}start/"`);
    expect(canonical(html)).toBe(new URL(sitePathForTest("/start/"), homeCanonical).href);
  });

  it("publishes security.txt without a private contact address", () => {
    const security = readOutput(".well-known/security.txt");
    expect(security).toContain("Contact: https://independentobserver.org/contact/");
    expect(security).toContain(
      "Canonical: https://independentobserver.org/.well-known/security.txt",
    );
    expect(security).not.toMatch(/@/);
  });

  it("shows a document's actual volume without duplicating the author-paper stack", () => {
    const html = readOutput("library/documents/wardhan-tax-doctrine/index.html");

    expect(html).toContain("Volume III publication context");
    expect(html).toContain("Volume III · Managed Decline");
    expect(html).toContain("Managed Decline");
    expect(html).toContain("one of 4 public author-paper records mapped to Volume III");
    expect(html).toContain("without repeating their descriptions here");
    expect(html).toContain("Open the Volume III catalogue");
    expect(html).toContain("The Wardhan Tax Doctrine");
    expect(html).toContain(
      "The Wardhan Tax Doctrine asks whether the tax system can recognize time spent acquiring skills",
    );
    expect(html).toContain(
      "not enacted law, an official revenue score, or individualized tax advice",
    );
    expect(html).not.toContain("Author paper synopses in this volume");
    expect(html).not.toContain("curated public reading copy assembled from the matching Dropbox");
    expect(html).not.toContain("/Independent Observer desktop/");
  });

  const homeHtml = readOutput("index.html");
  const homeCanonical = canonical(homeHtml);
  if (!homeCanonical) throw new Error("The home page is missing its canonical URL.");
  const publicOrigin = new URL(homeCanonical).origin;
  const basePath = new URL(homeCanonical).pathname;

  it("publishes a crawlable robots file with the configured sitemap URL", () => {
    const robots = readOutput("robots.txt");
    const sitemapUrl = new URL("sitemap.xml", homeCanonical).href;

    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^(?:Allow: \/|Disallow: \/)$/m);
    expect(robots).toContain(`Sitemap: ${sitemapUrl}`);
  });

  it("lists each canonical public route exactly once in the sitemap", () => {
    const sitemap = readOutput("sitemap.xml");
    expect(sitemap).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');

    const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
    const expected = sitemapRoutes.map(
      (route) => new URL(sitePathForTest(route), homeCanonical).href,
    );

    expect(locations).toHaveLength(expected.length);
    for (const url of expected) {
      expect(url).toMatch(/^https:\/\//);
      expect(locations.filter((location) => location === url)).toHaveLength(1);
    }
    const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
    expect(entries).toHaveLength(expected.length);
    for (const entry of entries) {
      expect(entry).toMatch(/<loc>https:\/\/[^<]+<\/loc>/);
      expect(entry).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    }
    for (const route of ["/", "/join/"]) {
      const url = new URL(sitePathForTest(route), homeCanonical).href;
      const revised = entries.find((entry) => entry.includes(`<loc>${url}</loc>`));
      expect(revised).toContain("<lastmod>2026-11-20</lastmod>");
    }
    const quietWealth = entries.find((entry) => entry.includes("/quiet-wealth/"));
    expect(quietWealth).toContain("<lastmod>2026-09-11</lastmod>");
    expect(quietWealth).not.toContain("<lastmod>2025-09-28</lastmod>");
    expect(locations.some((location) => location.endsWith("/404/"))).toBe(false);
  });

  it("keeps preview candidates out of RSS until release approval", () => {
    const feed = readOutput("feed.xml");
    const itemBlocks = [...feed.matchAll(/<item>[\s\S]*?<\/item>/g)].map((match) => match[0]);

    expect(itemBlocks).toHaveLength(5);
    expect(feed).toContain('<rss version="2.0">');
    expect(feed).not.toContain("Status: ");
  });

  it.each(routes)("keeps essential structure on $route", ({ file, route }) => {
    const html = readOutput(file);
    const pageIds = ids(html);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
    if (!main) throw new Error(`${file} is missing its main landmark.`);
    const headings = [...main.matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));

    expect(html).toMatch(/<html\b[^>]*\blang=["']en["']/i);
    expect(tags(html, "header")).toHaveLength(1);
    expect(tags(html, "main")).toHaveLength(1);
    expect(tags(html, "footer")).toHaveLength(1);
    expect(tags(html, "h1")).toHaveLength(1);
    expect(tags(html, "main")[0]).toMatch(/\bid=["']main-content["']/i);
    expect(html).toMatch(
      /<a\b[^>]*class=["'][^"']*skip-link[^"']*["'][^>]*href=["']#main-content["']/i,
    );
    const namedNavCounts: Record<string, number> = {
      "/": 5,
      "/start/": 3,
      "/topics/": 3,
      ...Object.fromEntries(seriesItems.map((item) => [`/series/${slugify(item.title)}/`, 4])),
    };
    const namedNavCount =
      namedNavCounts[route] ?? (route.startsWith("/library/documents/") ? 4 : 2);
    expect(tags(html, "nav").filter((tag) => Boolean(attribute(tag, "aria-label")))).toHaveLength(
      namedNavCount,
    );
    expect(new Set(pageIds).size).toBe(pageIds.length);
    expect(headings[0]).toBe(1);

    for (let index = 1; index < headings.length; index += 1) {
      expect(headings[index]).toBeLessThanOrEqual(headings[index - 1] + 1);
    }
  });

  it.each(routes)("provides absolute social metadata on $route", ({ file }) => {
    const html = readOutput(file);
    const pageCanonical = canonical(html);
    const openGraphUrl = metaContent(html, "property", "og:url");
    const openGraphImage = metaContent(html, "property", "og:image");
    const twitterImage = metaContent(html, "name", "twitter:image");

    expect(pageCanonical).toMatch(/^https:\/\//);
    expect(openGraphUrl).toBe(pageCanonical);
    expect(openGraphImage).toBe(twitterImage);
    expect(openGraphImage).toMatch(/^https:\/\//);
    const imageType = metaContent(html, "property", "og:image:type");
    expect(["image/jpeg", "image/png", "image/webp"]).toContain(imageType);
    const imageExtension = new URL(openGraphImage!).pathname.match(/\.(jpe?g|png|webp)$/i)?.[1];
    if (imageExtension) {
      const expectedType = /jpe?g/i.test(imageExtension)
        ? "image/jpeg"
        : `image/${imageExtension.toLocaleLowerCase()}`;
      expect(imageType).toBe(expectedType);
    }
    const imageWidth = metaContent(html, "property", "og:image:width");
    const imageHeight = metaContent(html, "property", "og:image:height");
    expect(Boolean(imageWidth)).toBe(Boolean(imageHeight));
    if (imageWidth && imageHeight) {
      expect(Number(imageWidth)).toBeGreaterThan(0);
      expect(Number(imageHeight)).toBeGreaterThan(0);
    }
    expect(metaContent(html, "property", "og:image:alt")).toBeTruthy();
    expect(metaContent(html, "name", "twitter:card")).toBe("summary_large_image");
    expect(metaContent(html, "name", "twitter:image:alt")).toBeTruthy();
    expect(metaContent(html, "name", "description")).toBeTruthy();
    expect(html).not.toMatch(/<meta\s+name=["']keywords["']/i);
    expect(sitemapLink(html)).toBe(new URL("sitemap.xml", publicOrigin + basePath).href);
    expect(html).toMatch(/<title>[^<]+<\/title>/i);

    const imageUrl = new URL(openGraphImage!);
    if (imageUrl.origin === publicOrigin) {
      const imagePath = fileForPath(imageUrl.pathname, basePath);
      expect(existsSync(imagePath)).toBe(true);
    }
  });

  it.each(Object.entries(socialPreviewCards))(
    "uses a lightweight, page-specific social image on %s",
    (route, card) => {
      const html = readFileSync(fileForPath(route, basePath), "utf8");
      const expectedImage = new URL(card.src, publicOrigin + basePath).href;
      const imageFile = join(distRoot, card.src.replace(/^\//, ""));
      const dimensions = jpegDimensions(readFileSync(imageFile));

      expect(metaContent(html, "property", "og:image")).toBe(expectedImage);
      expect(metaContent(html, "name", "twitter:image")).toBe(expectedImage);
      expect(metaContent(html, "property", "og:image:alt")).toBe(card.alt);
      expect(metaContent(html, "name", "twitter:image:alt")).toBe(card.alt);
      expect(dimensions).toEqual({ width: 1200, height: 630 });
      expect(readFileSync(imageFile).byteLength).toBeLessThan(250_000);
    },
  );

  it.each(routes)("provides valid page-specific JSON-LD on $route", ({ file }) => {
    const html = readOutput(file);
    const pageCanonical = canonical(html);
    const documents = jsonLd(html);

    expect(documents).toHaveLength(1);
    const serialized = JSON.stringify(documents[0]);
    expect(serialized).toContain("Independent Observer");
    const graph = documents[0]["@graph"];
    expect(graph.some((item: { "@type": string }) => item["@type"] === "WebSite")).toBe(true);
    expect(
      graph.some(
        (item: { "@type": string; url?: string }) =>
          item["@type"] === "WebPage" && item.url === pageCanonical,
      ),
    ).toBe(true);
    const breadcrumb = graph.find(
      (item: { "@type": string }) => item["@type"] === "BreadcrumbList",
    );
    if (file === "index.html") {
      expect(breadcrumb).toBeUndefined();
    } else {
      expect(breadcrumb?.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "Home", item: publicOrigin + basePath },
        {
          "@type": "ListItem",
          position: 2,
          name: expect.any(String),
          item: pageCanonical,
        },
      ]);
    }
  });

  it("uses a valid 1200 by 630 JPEG social image", () => {
    const imageUrl = metaContent(homeHtml, "property", "og:image");
    if (!imageUrl) throw new Error("The home page is missing its Open Graph image.");
    const imagePath = fileForPath(new URL(imageUrl).pathname, basePath);
    const image = readFileSync(imagePath);

    expect(image.subarray(0, 3).toString("hex")).toBe("ffd8ff");
    expect(jpegDimensions(image)).toEqual({ width: 1200, height: 630 });
  });

  it.each(routes)("keeps every internal link valid on $route", ({ file }) => {
    const html = readOutput(file);
    const pageCanonical = canonical(html);
    if (!pageCanonical) throw new Error(`${file} is missing its canonical URL.`);

    for (const tag of tags(html, "a")) {
      const href = attribute(tag, "href");
      if (!href) continue;
      const target = new URL(href, pageCanonical);
      if (target.origin !== publicOrigin) continue;

      const targetFile = fileForPath(target.pathname, basePath);
      expect(existsSync(targetFile), `${file} links to missing ${target.pathname}`).toBe(true);

      if (target.hash) {
        const targetIds = ids(readFileSync(targetFile, "utf8"));
        expect(targetIds, `${href} points to a missing fragment`).toContain(
          decodeURIComponent(target.hash.slice(1)),
        );
      }
    }
  });

  it("builds an accessible, non-indexable 404 page with valid internal links", () => {
    const html = readOutput("404.html");
    const pageCanonical = canonical(html);
    if (!pageCanonical) throw new Error("The 404 page is missing its canonical URL.");

    expect(tags(html, "h1")).toHaveLength(1);
    expect(metaContent(html, "name", "robots")).toBe("noindex,follow");

    for (const tag of tags(html, "a")) {
      const href = attribute(tag, "href");
      if (!href || href.startsWith("#")) continue;
      const target = new URL(href, pageCanonical);
      if (target.origin !== publicOrigin) continue;
      expect(existsSync(fileForPath(target.pathname, basePath))).toBe(true);
    }
  });
});

function sitePathForTest(route: string) {
  return route.replace(/^\//, "");
}

it("keeps the public paper title consistent across reader and metadata", () => {
  const entry = publicDocumentItems.find((item) => item.id === "who-deported-more")!;
  const html = readFileSync(
    join(distRoot, "library/documents/who-deported-more/index.html"),
    "utf8",
  );
  const citation = tags(html, "meta").find((tag) => attribute(tag, "name") === "citation_title")!;
  expect(attribute(citation, "content")).toBe(entry.title);
  const raw = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)![1];
  const schema = JSON.parse(raw);
  expect(
    schema["@graph"].find((item: { "@type": string }) => item["@type"] === "ScholarlyArticle")
      .headline,
  ).toBe(entry.title);
  expect(html).toContain("Evidence at a glance");
  expect(html).toContain("Sources cited");
  expect(html).toContain("About the author");
  expect(entry.title).toBe("Who Deported More? A Guide to Comparing Deportation Statistics");
});
