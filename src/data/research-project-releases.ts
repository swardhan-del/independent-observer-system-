export type ResearchEdition = {
  title: string;
  description: string;
  author: string;
  date: string;
  reviewNote?: string;
  sections: { id: string; heading: string; paragraphs: string[]; sourceIds?: string[] }[];
  charts?: {
    id: string;
    afterSection: string;
    title: string;
    caption: string;
    unit: string;
    maximum: number;
    values: { label: string; value: number }[];
    sourceIds: string[];
  }[];
  references: { id: string; citation: string; url: string }[];
};

export type ResearchProjectRelease = {
  projectId: string;
  approval: {
    reviewedBy: string;
    approvedAt: string;
    decisionRecord: string;
    scope: "public-synopsis";
    editionSha256: string;
  };
  edition: ResearchEdition;
};

/** Add exact approved synopsis editions only after a recorded human decision.
 * A proposal, source review, successful build or draft PR cannot populate this array.
 * Full paper and book files require their own existing manuscript/asset approvals.
 */
export const researchProjectReleases: ResearchProjectRelease[] = [];
