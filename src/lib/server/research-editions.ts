import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { localResearchReviewEnabled, researchProjectRelease } from "../../data/research-projects";
import type { ResearchEdition, ResearchProjectRelease } from "../../data/research-project-releases";

export function editionSha256(edition: ResearchEdition) {
  return createHash("sha256").update(JSON.stringify(edition)).digest("hex");
}

export function validateResearchRelease(release: ResearchProjectRelease) {
  const approval = release.approval;
  if (
    !approval ||
    approval.scope !== "public-synopsis" ||
    !approval.reviewedBy?.trim() ||
    !approval.decisionRecord?.trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(approval.approvedAt) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(release.edition.date) ||
    approval.editionSha256 !== editionSha256(release.edition)
  ) {
    throw new Error(`Missing or mismatched human synopsis approval: ${release.projectId}`);
  }
  if (!release.edition.sections.length || !release.edition.references.length) {
    throw new Error(`Incomplete research synopsis: ${release.projectId}`);
  }
  if (
    new Set(release.edition.sections.map((entry) => entry.id)).size !==
    release.edition.sections.length
  ) {
    throw new Error(`Duplicate synopsis section: ${release.projectId}`);
  }
  for (const reference of release.edition.references) {
    if (new URL(reference.url).protocol !== "https:")
      throw new Error("Research references must use HTTPS");
  }
  return release;
}

export function researchEditionFor(id: string): ResearchEdition {
  const release = researchProjectRelease(id);
  if (release) return validateResearchRelease(release).edition;
  if (!localResearchReviewEnabled()) throw new Error(`Research edition is not approved: ${id}`);
  const directory = process.env.IO_RESEARCH_REVIEW_DIR;
  if (!directory) throw new Error("Local review requires an explicit private review directory");
  // IDs come from the version-controlled proposal registry, never request parameters.
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error("Invalid project ID");
  return JSON.parse(readFileSync(join(directory, `${id}.json`), "utf8")) as ResearchEdition;
}
