import { visibleResearchProjects, researchProjectRelease } from "./research-projects";
import { researchReadingCopies } from "./research-reading-copies";
import { manuscripts, manuscriptPath } from "../../plugins/library-content/manuscripts";
import { taxonomyEntries } from "../../plugins/library-content/taxonomy";
import { readingTools } from "./reading-tools";
import { displayTitle } from "./reader-presentation";
import { historyPodcastEpisodes } from "./podcast";
import { documentaryItems, researchItems, topics, videoItems } from "./content";
import { dropboxFeedItems } from "./dropbox-content.generated";
import { publicDocumentItems } from "./documents";
import { seriesItems } from "./series";
import { volumeReels } from "./video-reels";
import { libraryVolumeGuides } from "../../plugins/library-content/catalog";
import { topicPluginFor } from "../../plugins/topic-discovery/catalog";
import { sitePath } from "../lib/paths";
import { slugify } from "../lib/slugs";
import type { SearchEntry } from "../lib/search";
import { previewGreenPublications } from "./green-publications";
import { aiReadingCollection } from "./reading-collections";

const topicNames = topics.map((topic) => topic.name);
const feedHref: Record<string, string> = {
  research: sitePath("/research/"),
  documentary: sitePath("/documentaries/"),
  video: sitePath("/videos/"),
  series: sitePath("/series/"),
};
const topicsForCategory = (category: string) => {
  const value = category.toLocaleLowerCase();
  return topicNames.filter((topic) => {
    const name = topic.toLocaleLowerCase();
    if (value.includes(name)) return true;
    if (name === "economics") return /econom|labor|labour|tax|welfare/.test(value);
    if (name === "science") return /scien|quantum|physics/.test(value);
    if (name === "politics") return /politic|institution|civic|migration|demograph/.test(value);
    if (name === "history")
      return (
        value.includes("history") || value.includes("civilization") || value.includes("geopolitic")
      );
    if (name === "technology")
      return (
        value.includes("technology") ||
        value.includes("science") ||
        value.includes("comput") ||
        value.includes("labor")
      );
    return false;
  });
};

export const searchItems: SearchEntry[] = [
  ...visibleResearchProjects().map((project) => ({
    id: `research-project:${project.id}`,
    title: project.title,
    description:
      researchProjectRelease(project.id)?.edition.description ?? "Private local synopsis review",
    category: "Technology and social connection",
    status: researchProjectRelease(project.id)
      ? "Working-paper synopsis"
      : "Private editorial review",
    type: "Research" as const,
    topics: [...project.topics],
    volume: project.volume,
    format: "Research synopsis",
    href: sitePath(project.route),
  })),
  {
    id: "collection:ai-work-and-infrastructure",
    title: aiReadingCollection.title,
    description: aiReadingCollection.description,
    category: "Guided reading",
    status: "Published reading collection",
    type: "Research" as const,
    topics: ["Technology", "Economics", "Science"],
    format: "Reading collection",
    href: sitePath(aiReadingCollection.route),
  },
  ...manuscripts.map((entry) => ({
    id: "manuscript:" + entry.slug,
    title: entry.title,
    description: entry.summary,
    // Carries over the manuscript's own taxonomy branch instead of a fixed
    // category, so promoting a taxonomy entry to full text (which removes it
    // from the taxonomy-derived entries below) doesn't drop its branch from
    // search category matching. Falls back to a generic label only if a
    // manuscript's taxonomyId has no matching taxonomy entry.
    category:
      taxonomyEntries.find((taxonomyEntry) => taxonomyEntry.id === entry.taxonomyId)?.branch ??
      "Governance and method",
    // A distinct, non-"Author working paper" label: readerStatus() maps that
    // exact string to "Working-paper summary", which would mislabel this
    // full-text edition as a summary in the search UI.
    status: "Full working paper",
    type: "Research" as const,
    topics: entry.topics,
    volume: entry.volume,
    format: "Full working paper",
    href: sitePath(manuscriptPath(entry)),
  })),
  ...taxonomyEntries
    .filter((entry) => !entry.href || entry.href.startsWith("/library/research/"))
    .map((entry) => ({
      id: `taxonomy:${entry.id}`,
      title: entry.title,
      description:
        entry.summary +
        (entry.href && researchReadingCopies[entry.href.split("/").filter(Boolean).at(-1)!]
          ? " Includes a complete public reading copy of the working web essay."
          : ""),
      searchText: entry.href
        ? researchReadingCopies[entry.href.split("/").filter(Boolean).at(-1)!]?.sections
            .flatMap((s) => [s.title, ...s.paragraphs])
            .join(" ")
        : undefined,
      category: entry.branch,
      status: entry.status,
      type: "Research" as const,
      topics: topicsForCategory(entry.branch),
      volume: entry.volume,
      format: entry.href ? "Research preview" : "Research map entry",
      href: sitePath(entry.href ?? `/library/taxonomy/#${entry.id}`),
    })),
  ...readingTools.map((tool) => ({
    id: `reading-tool:${tool.id}`,
    title: tool.title,
    description: tool.introduction,
    searchText: [tool.example, tool.limit, ...tool.rows.flat()].join(" "),
    category: "Reading tools",
    status: "Public learning exercise",
    type: "Research" as const,
    topics: tool.topics,
    volume: tool.volume,
    format: "Learning exercise",
    href: sitePath(`/reading-tools/#${tool.id}`),
  })),
  ...historyPodcastEpisodes.map((episode) => ({
    id: `podcast:${episode.number}`,
    title: episode.title,
    category: "History podcast",
    description: episode.summary,
    searchText: episode.script,
    status: "Editorial preview",
    type: "Podcast" as const,
    topics: ["History"],
    volume: episode.volume,
    format: "Audio and transcript",
    href: sitePath(`/podcast/#episode-${String(episode.number).padStart(2, "0")}`),
  })),
  ...previewGreenPublications.map((item) => ({
    id: `publication:${item.candidateId}`,
    title: item.title,
    category: item.topics.slice(0, 2).join(" · "),
    description: item.standfirst,
    searchText: item.paragraphs.join(" "),
    status: item.status,
    type: "Research" as const,
    topics: item.topics,
    volume: item.volume,
    format: item.productionReleased
      ? "Published text adaptation"
      : "bounded text-only preview article",
    href: sitePath(`/research/${item.slug}/`),
  })),
  ...researchItems.map((item) => ({
    id: `research:${item.title}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.status,
    type: "Research" as const,
    topics: topicsForCategory(item.category),
    format: "essay",
    href: sitePath(`/research/${slugify(item.title)}/`),
  })),
  ...documentaryItems.map((item) => ({
    id: `documentary:${item.title}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.status,
    type: "Documentary" as const,
    topics: topicsForCategory(item.category),
    format: "film",
    href: sitePath(`/documentaries/${slugify(item.title)}/`),
  })),
  ...videoItems.map((item) => ({
    id: `video:${item.title}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.status,
    type: "Video" as const,
    topics: topicsForCategory(item.category),
    format: "video",
    href: sitePath(`/videos/${slugify(item.title)}/`),
  })),
  ...volumeReels.map((item) => ({
    id: `video-reel:${item.title}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.sourceNote,
    type: "Video" as const,
    topics: topicsForCategory(item.category),
    volume: item.volume,
    format: "playable preview reel",
    href: sitePath(`/videos/#volume-reel-${slugify(`${item.volume}-${item.title}`)}`),
  })),
  ...seriesItems.map((item) => ({
    id: `series:${item.title}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.status,
    type: "Series" as const,
    topics: item.volume === "Volume IV" ? ["Technology", "Economics"] : [],
    volume: item.volume,
    format: "volume roadmap",
    href: sitePath(`/series/${slugify(item.title)}/`),
  })),
  ...dropboxFeedItems.map((item) => ({
    id: `approved:${item.id}`,
    title: item.title,
    category: item.category,
    description: item.description,
    status: item.status,
    type: "Approved preview" as const,
    format: item.kind,
    href: feedHref[item.kind] ?? sitePath("/library/"),
  })),
  ...publicDocumentItems.map((entry) => ({
    id: `document:${entry.id}`,
    title: entry.title,
    category: entry.category,
    description: entry.description,
    searchText: [
      displayTitle(entry),
      ...entry.sections
        .filter((section) => section.id !== "publication-boundary")
        .flatMap((section) => [
          section.heading,
          ...(section.paragraphs ?? []),
          ...(section.items ?? []),
          ...(section.table
            ? [section.table.caption, ...section.table.headers, ...section.table.rows.flat()]
            : []),
        ]),
    ].join(" "),
    status: entry.status ?? "Reviewed public copy",
    type:
      entry.status === "Author working paper"
        ? ("Research" as const)
        : ("Published document" as const),
    topics: topicsForCategory(entry.category),
    volume: entry.volume,
    format:
      entry.status === "Author working paper"
        ? `Working-paper summary${entry.researchGateUrl ? " · ResearchGate record" : ""}`
        : "document",
    href: sitePath(`/library/documents/${entry.id}/`),
  })),
  ...topics.map((topic) => ({
    id: `topic:${topic.name}`,
    title: topic.name,
    category: "Coverage field",
    description: topic.description,
    status: "Editorial framework",
    type: "Topic" as const,
    topics: [topic.name],
    format: "topic hub",
    href: sitePath(`/topics/${topic.name.toLocaleLowerCase()}/`),
  })),
  ...libraryVolumeGuides.map((guide) => ({
    id: `volume:${guide.volume}`,
    title: guide.volume,
    category: guide.focus,
    description: guide.summary,
    status: "Public summary",
    type: "Series" as const,
    topics: guide.topicSlugs.map((slug) => topicPluginFor(slug).name),
    volume: guide.volume,
    format: "volume content block",
    href: sitePath(`/library/#library-${slugify(guide.volume)}`),
  })),
];
