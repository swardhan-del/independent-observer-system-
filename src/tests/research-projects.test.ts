import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  researchProjects,
  visibleResearchProjects,
  localResearchReviewEnabled,
} from "../data/research-projects";
import {
  researchProjectReleases,
  type ResearchProjectRelease,
} from "../data/research-project-releases";
import { validateResearchRelease, editionSha256 } from "../lib/server/research-editions";
import { initResearchProject, verifyResearchManifest } from "../../scripts/research-project";

describe("research publication boundary", () => {
  it("keeps the commissioned project out of all normal discovery until item approval", () => {
    expect(researchProjectReleases).toEqual([]);
    expect(visibleResearchProjects({})).toEqual([]);
    expect(new Set(researchProjects.map((p) => p.id)).size).toBe(researchProjects.length);
    expect(new Set(researchProjects.map((p) => p.route)).size).toBe(researchProjects.length);
  });
  it.each([
    { CI: "true" },
    { VERCEL: "1" },
    { VERCEL_ENV: "preview" },
    { VERCEL_ENV: "production" },
  ])("refuses remote review overrides: %j", (env) => {
    expect(localResearchReviewEnabled({ IO_RESEARCH_LOCAL_REVIEW: "true", ...env })).toBe(false);
  });
  it("permits explicit local review only", () => {
    expect(localResearchReviewEnabled({ IO_RESEARCH_LOCAL_REVIEW: "true" })).toBe(true);
    expect(localResearchReviewEnabled({ IO_RESEARCH_LOCAL_REVIEW: "false" })).toBe(false);
  });
  it("rejects approval of different content or incomplete decisions", () => {
    const release: ResearchProjectRelease = {
      projectId: "fixture",
      approval: {
        reviewedBy: "Fixture reviewer",
        approvedAt: "2026-12-22",
        decisionRecord: "Test only",
        scope: "public-synopsis",
        editionSha256: "",
      },
      edition: {
        title: "Fixture",
        description: "Fixture",
        author: "Fixture",
        date: "2026-12-22",
        sections: [{ id: "question", heading: "Question", paragraphs: ["Fixture"] }],
        references: [{ id: "source", citation: "Fixture", url: "https://example.org/" }],
      },
    };
    release.approval.editionSha256 = editionSha256(release.edition);
    expect(validateResearchRelease(release)).toBe(release);
    release.edition.sections[0].paragraphs[0] = "Changed after review";
    expect(() => validateResearchRelease(release)).toThrow(/mismatched/);
    release.approval.editionSha256 = editionSha256(release.edition);
    release.approval.decisionRecord = "";
    expect(() => validateResearchRelease(release)).toThrow(/mismatched/);
  });
});

describe("private research workflow", () => {
  it("initializes idempotently and rejects a completed stage without evidence", () => {
    const directory = mkdtempSync(join(tmpdir(), "io-research-test-"));
    try {
      const first = initResearchProject("the-autonomous-society", directory);
      const before = readFileSync(first.file, "utf8");
      expect(initResearchProject("the-autonomous-society", directory).created).toBe(false);
      expect(readFileSync(first.file, "utf8")).toBe(before);
      expect(verifyResearchManifest(first.file).releaseReady).toBe(false);
      const manifest = JSON.parse(before);
      manifest.stages["production-deployment"].status = "completed";
      writeFileSync(first.file, JSON.stringify(manifest));
      expect(() => verifyResearchManifest(first.file)).toThrow(/evidence artifact/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
  it("rejects an unregistered proposal and public-repository workspace", () => {
    expect(() => initResearchProject("not-registered", tmpdir())).toThrow(/Register/);
    expect(() => initResearchProject("the-autonomous-society", process.cwd())).toThrow(/outside/);
    expect(() =>
      initResearchProject("the-autonomous-society", join(process.cwd(), "..private-review")),
    ).toThrow(/outside/);
  });
});

it("binds chart values, units and sources to the approved synopsis edition", () => {
  const release: ResearchProjectRelease = {
    projectId: "fixture",
    approval: {
      reviewedBy: "Fixture reviewer",
      approvedAt: "2026-12-22",
      decisionRecord: "Test only",
      scope: "public-synopsis",
      editionSha256: "",
    },
    edition: {
      title: "Fixture",
      description: "Fixture",
      author: "Fixture",
      date: "2026-12-22",
      sections: [
        { id: "evidence", heading: "Evidence", paragraphs: ["Fixture"], sourceIds: ["source"] },
      ],
      references: [{ id: "source", citation: "Fixture", url: "https://example.org/" }],
      charts: [
        {
          id: "chart",
          afterSection: "evidence",
          title: "Fixture",
          caption: "Point estimate",
          unit: "percent",
          maximum: 100,
          values: [{ label: "Group", value: 20 }],
          sourceIds: ["source"],
        },
      ],
    },
  };
  const bind = () => {
    release.approval.editionSha256 = editionSha256(release.edition);
  };
  bind();
  expect(validateResearchRelease(release)).toBe(release);
  release.edition.charts![0].values[0].value = 101;
  bind();
  expect(() => validateResearchRelease(release)).toThrow(/chart/);
  release.edition.charts![0].values[0].value = 20;
  release.edition.charts![0].sourceIds = ["missing"];
  bind();
  expect(() => validateResearchRelease(release)).toThrow(/chart/);
});
