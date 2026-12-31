import { describe, it, expect } from "vitest";
import { mkdtempSync, writeFileSync, rmSync, symlinkSync, mkdirSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  parseCsv,
  dailyRows,
  compareWindows,
  privatePath,
  analyzeManifest,
  renderReport,
} from "./search-performance.mjs";
const shift = (date, n) => new Date(+new Date(date) + n * 86400000).toISOString().slice(0, 10);
const base = () => ({
  schemaVersion: 1,
  property: "https://independentobserver.org/",
  reportDate: "2026-12-31",
  searchType: "web",
  timeZone: "America/Los_Angeles",
  filters: "All countries/devices; Web; no query/page filter",
  brandTerms: ["independent observer", "wardhan"],
  settledThrough: null,
});
function fixture(callback) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "io-search-")));
  const file = (name, value) => {
    writeFileSync(join(root, name), value);
    return { file: name, sha256: createHash("sha256").update(value).digest("hex") };
  };
  try {
    return callback(root, file);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const csv = "Date,Clicks,Impressions,CTR,Position\n";
function fullChart() {
  return (
    csv +
    Array.from(
      { length: 180 },
      (_, i) => `${shift("2026-12-28", -i)},1,10,10%,${i % 2 ? 10 : 20}`,
    ).join("\n")
  );
}
function settled() {
  return {
    ...base(),
    settledThrough: "2026-12-28",
    exportedAt: "2026-12-31",
    coverageConfirmed: true,
  };
}

describe("private GSC export adapter", () => {
  it("parses BOM, quoted commas, newlines and escaped quotes", () => {
    expect(parseCsv('\uFEFFQuery,Page\r\n"a, b","one\n""two"""\r\n')).toEqual([
      { Query: "a, b", Page: 'one\n"two"' },
    ]);
    expect(() => parseCsv("A,A\n1,2")).toThrow(/duplicate/);
    expect(() => parseCsv('A,B\n"x')).toThrow(/Unclosed/);
  });
  it("compares complete 28 and 90 day periods and computes weighted position/CTR", () => {
    const w = compareWindows(dailyRows(fullChart()), "2026-12-28");
    expect(w[28].current).toMatchObject({
      start: "2026-12-01",
      end: "2026-12-28",
      clicks: 28,
      impressions: 280,
      ctrPercent: 10,
      position: 15,
    });
    expect(w[90].previous.clicks).toBe(90);
    expect(w[90].delta.position).toBe(0);
  });
  it("weights position by impressions and derives CTR from counts rather than displayed daily rates", () => {
    const rows = Array.from({ length: 7 }, (_, i) => ({
      date: shift("2026-12-28", -i),
      clicks: i === 0 ? 1 : 0,
      impressions: i === 0 ? 100 : 10,
      position: i === 0 ? 4 : 20,
    }));
    const value = compareWindows(rows, "2026-12-28")[7].current;
    expect(value.position).toBe(10);
    expect(value.ctrPercent).toBe(0.625);
  });
  it("does not fill missing dates or incomplete prior windows with zeros", () => {
    const w = compareWindows(dailyRows(csv + "2026-12-28,0,0,0%,0"), "2026-12-28");
    expect(w[28].current.clicks).toBeNull();
    expect(w[90].previous.position).toBeNull();
    expect(w[28].delta.clicks).toBeNull();
  });
  it.each(["~", "-", "1K", "1,000", "-1", ""])(
    "rejects suppressed/rounded/noninteger counts: %s",
    (v) => {
      expect(() => dailyRows(csv + `2026-12-28,"${v}",10,0%,3`)).toThrow();
    },
  );
  it("rejects duplicate dates, impossible dates and clicks above impressions", () => {
    expect(() => dailyRows(csv + "2026-12-28,1,1,100%,1\n2026-12-28,1,1,100%,1")).toThrow(
      /Duplicate/,
    );
    expect(() => dailyRows(csv + "2026-02-30,1,1,100%,1")).toThrow(/date/);
    expect(() => dailyRows(csv + "2026-12-28,2,1,100%,1")).toThrow(/exceed/);
  });
  it("keeps missing account data explicitly unavailable in the weekly report", () =>
    fixture((root) => {
      const report = analyzeManifest(base(), root);
      expect(report.settledThrough).toBeNull();
      expect(report.windows[28].current.clicks).toBeNull();
      expect(report.readerMetrics.confirmedSubscriptions).toBeNull();
      expect(renderReport(report)).toContain("unavailable");
      expect(renderReport(report)).toContain("not subscriptions");
    }));
  it("requires actual export maturity, unchanged hashes and filter provenance", () =>
    fixture((root, file) => {
      const dates = file("Chart.csv", fullChart());
      expect(() => analyzeManifest({ ...base(), dates }, root)).toThrow(/Unsettled/);
      expect(() =>
        analyzeManifest({ ...settled(), dates, coverageConfirmed: false }, root),
      ).toThrow(/Confirm/);
      expect(() =>
        analyzeManifest({ ...settled(), dates: { ...dates, sha256: "0".repeat(64) } }, root),
      ).toThrow(/hash/);
      expect(() =>
        analyzeManifest({ ...settled(), settledThrough: "2026-12-30", dates }, root),
      ).toThrow(/newest/);
    }));
  it("separates query totals from real query-page evidence and literal brand classification", () =>
    fixture((root, file) => {
      const table = {
        startDate: "2026-12-01",
        endDate: "2026-12-28",
        filters: base().filters,
        coverageNote: "Top 1000 UI rows; anonymized queries omitted",
      };
      const queries = file(
        "Queries.csv",
        "Top queries,Clicks,Impressions,CTR,Position\nindependent observer,2,20,10%,4\nai work,0,100,0%,8",
      );
      const pages = file(
        "Pages.csv",
        "Top pages,Clicks,Impressions,CTR,Position\nhttps://independentobserver.org/research/the-last-human-workforce/,0,100,0%,8",
      );
      const report = analyzeManifest(
        {
          ...settled(),
          dates: file("Chart.csv", fullChart()),
          tables: [
            { ...table, ...queries, dimension: "query" },
            { ...table, ...pages, dimension: "page" },
          ],
        },
        root,
      );
      expect(report.insights[28].highImpressionLowCtr).toHaveLength(1);
      expect(report.insights[28].positions4to20).toHaveLength(0);
      expect(report.insights[28].brand.branded.clicks).toBe(2);
      expect(report.windows[28].current.clicks).toBe(28); // Never replace property totals with row sums.
      const linked = analyzeManifest(
        {
          ...settled(),
          tables: [
            {
              ...table,
              ...queries,
              dimension: "query",
              landingPage: "https://independentobserver.org/research/the-last-human-workforce/",
            },
          ],
        },
        root,
      );
      expect(linked.insights[28].positions4to20[1].page).toContain("the-last-human-workforce");
    }));
  it("imports country/device rows and a dated indexing snapshot independently", () =>
    fixture((root, file) => {
      const table = {
        startDate: "2026-12-01",
        endDate: "2026-12-28",
        filters: base().filters,
        coverageNote: "All exported rows",
      };
      const r = analyzeManifest(
        {
          ...settled(),
          tables: [
            {
              ...table,
              ...file(
                "Countries.csv",
                "Country,Clicks,Impressions,CTR,Position\nHungary,2,100,2%,9",
              ),
              dimension: "country",
            },
            {
              ...table,
              ...file("Devices.csv", "Device,Clicks,Impressions,CTR,Position\nMobile,1,10,10%,4"),
              dimension: "device",
            },
          ],
          indexing: {
            snapshotDate: "2026-12-20",
            scope: "sitemap.xml",
            chart: file("Coverage.csv", "Date,Not indexed,Indexed,Impressions\n2026-12-20,2,10,30"),
            issues: file(
              "Issues.csv",
              "Reason,Source,Validation,Pages\nCrawled - currently not indexed,Google systems,Not Started,2",
            ),
          },
        },
        root,
      );
      expect(r.insights[28].countries[0].country).toBe("Hungary");
      expect(r.insights[28].devices[0].device).toBe("Mobile");
      expect(r.indexing.indexed).toBe(10);
      expect(r.indexing.exclusions[0].pages).toBe(2);
    }));
  it("refuses private input/output in Git, public artifacts or symlink paths", () =>
    fixture((root) => {
      mkdirSync(join(root, "repo"));
      writeFileSync(join(root, "repo/.git"), "gitdir: elsewhere");
      expect(() => privatePath(join(root, "repo", "private.json"))).toThrow(/Git/);
      expect(() => privatePath(join(root, "public", "report.json"))).toThrow(/public/);
      symlinkSync(root, join(root, "linked"));
      expect(() => privatePath(join(root, "linked", "report.json"))).toThrow(/symlink/);
    }));
});
