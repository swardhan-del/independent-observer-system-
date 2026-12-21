import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join, relative, isAbsolute, dirname, sep } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { researchProjects } from "../src/data/research-projects";

export const researchStages = [
  "proposal",
  "overlap-review",
  "evidence-review",
  "standalone-manuscript",
  "book-integration",
  "dropbox-archive",
  "website-integration",
  "editorial-approval",
  "testing",
  "production-deployment",
  "post-release-verification",
] as const;
export type ResearchManifest = {
  schemaVersion: 1;
  projectId: string;
  canonicalRoute: string;
  stages: Record<string, { status: "pending" | "completed" | "blocked"; evidence?: string }>;
  artifacts: { path: string; sha256: string; role: string }[];
};

export function initResearchProject(id: string, directory: string) {
  const project = researchProjects.find((entry) => entry.id === id);
  if (!project) throw new Error("Register proposal metadata before initializing a project");
  const root = resolve(directory);
  const repo = resolve(import.meta.dirname, "..");
  const rel = relative(repo, root);
  if (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
    throw new Error("Research workspace must be outside the public Git repository");
  const file = join(root, "research-project.json");
  if (existsSync(file)) {
    const existing = JSON.parse(readFileSync(file, "utf8")) as ResearchManifest;
    if (existing.projectId !== id || existing.canonicalRoute !== project.route)
      throw new Error("Existing project identity differs");
    return { file, created: false };
  }
  mkdirSync(root, { recursive: true });
  for (const name of [
    "sources",
    "data",
    "manuscript",
    "book",
    "figures",
    "submissions",
    "website",
    "reports",
    "scripts",
  ])
    mkdirSync(join(root, name), { recursive: true });
  const manifest: ResearchManifest = {
    schemaVersion: 1,
    projectId: id,
    canonicalRoute: project.route,
    stages: Object.fromEntries(researchStages.map((stage) => [stage, { status: "pending" }])),
    artifacts: [],
  };
  writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
  return { file, created: true };
}

export function verifyResearchManifest(file: string) {
  const manifest = JSON.parse(readFileSync(file, "utf8")) as ResearchManifest;
  const project = researchProjects.find((entry) => entry.id === manifest.projectId);
  if (manifest.schemaVersion !== 1 || !project || manifest.canonicalRoute !== project.route)
    throw new Error("Unregistered project identity");
  const root = dirname(resolve(file));
  const paths = new Set<string>();
  for (const artifact of manifest.artifacts) {
    if (
      isAbsolute(artifact.path) ||
      artifact.path.split(/[\\/]/).includes("..") ||
      paths.has(artifact.path)
    )
      throw new Error("Invalid or duplicate artifact path");
    paths.add(artifact.path);
    const bytes = readFileSync(join(root, artifact.path));
    if (!bytes.length || createHash("sha256").update(bytes).digest("hex") !== artifact.sha256)
      throw new Error(`Artifact mismatch: ${artifact.path}`);
  }
  for (const stage of researchStages) {
    const entry = manifest.stages[stage];
    if (!entry || !["pending", "completed", "blocked"].includes(entry.status))
      throw new Error(`Invalid stage: ${stage}`);
    if (entry.status === "completed" && (!entry.evidence || !paths.has(entry.evidence)))
      throw new Error(`Completed stage lacks a checked evidence artifact: ${stage}`);
  }
  return {
    projectId: manifest.projectId,
    stages: manifest.stages,
    artifactsVerified: paths.size,
    releaseReady: researchStages.every((stage) => manifest.stages[stage].status === "completed"),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, first, second] = process.argv.slice(2);
  if (command === "init" && first && second)
    console.log(JSON.stringify(initResearchProject(first, second), null, 2));
  else if (command === "verify" && first)
    console.log(JSON.stringify(verifyResearchManifest(first), null, 2));
  else
    throw new Error(
      "Usage: npm run research:project -- init <registered-id> <private-directory> | verify <manifest.json>",
    );
}
