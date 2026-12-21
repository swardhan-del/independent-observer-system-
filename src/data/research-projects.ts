import { researchProjectReleases } from "./research-project-releases";

/** Proposal metadata only. Unapproved manuscript and synopsis text stays outside Git. */
export const researchProjects = [
  {
    id: "the-autonomous-society",
    familyId: "IO-FAMILY-THE-AUTONOMOUS-SOCIETY",
    title: "The Autonomous Society",
    fullTitle:
      "The Autonomous Society: How Technological Progress Transforms Human Relationships, Education, and Social Dependence — 1980 to 2050",
    volume: "Volume IV",
    route: "/research/the-autonomous-society/",
    proposedDate: "2026-12-22",
    status: "Awaiting item-level author approval",
    topics: ["Technology", "Science", "Economics"],
    related: [
      { title: "Disconnected Hearts", href: "/library/documents/disconnected-hearts/" },
      { title: "The Double Tax on Time", href: "/library/documents/double-tax-on-time/" },
      { title: "The Last Human Workforce", href: "/research/the-last-human-workforce/" },
    ],
  },
] as const;

export function localResearchReviewEnabled(env = process.env) {
  return env.IO_RESEARCH_LOCAL_REVIEW === "true" && !env.CI && !env.VERCEL && !env.VERCEL_ENV;
}

export function researchProjectRelease(id: string) {
  return researchProjectReleases.find((entry) => entry.projectId === id);
}

export function visibleResearchProjects(env = process.env) {
  return researchProjects.filter(
    (project) => researchProjectRelease(project.id) || localResearchReviewEnabled(env),
  );
}

export type ResearchProject = (typeof researchProjects)[number];
