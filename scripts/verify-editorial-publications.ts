import { researchProjects } from "../src/data/research-projects";
import { researchProjectReleases } from "../src/data/research-project-releases";
import { validateResearchRelease } from "../src/lib/server/research-editions";
import { greenPublications } from "../src/data/green-publications";
import { researchReleaseQueue } from "../src/data/publication-registry";
import { validatePublications } from "../src/lib/publication-validation";

const result = validatePublications(greenPublications, researchReleaseQueue);
console.log(
  `Editorial publication checks passed: ${result.released} released articles, ${result.previews} previews. Factual and rights review remain editorial responsibilities.`,
);

const projectIds = new Set(researchProjects.map((project) => project.id));
if (
  projectIds.size !== researchProjects.length ||
  new Set(researchProjects.map((project) => project.route)).size !== researchProjects.length
)
  throw new Error("Duplicate research proposal identity or route");
const releaseIds = new Set<string>();
for (const release of researchProjectReleases) {
  if (
    !projectIds.has(release.projectId as (typeof researchProjects)[number]["id"]) ||
    releaseIds.has(release.projectId)
  )
    throw new Error("Unknown or duplicate research release");
  releaseIds.add(release.projectId);
  validateResearchRelease(release);
}
