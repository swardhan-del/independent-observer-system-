// Private account-data mode for the existing SEO report command. No network or provider setup.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  realpathSync,
  existsSync,
  statSync,
  readdirSync,
} from "node:fs";
import { resolve, dirname, join, relative, sep } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";

const origin = "https://independentobserver.org";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const inside = (parent, child) => child === parent || child.startsWith(parent + sep);
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function day(value) {
  assert(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value), "Use ISO calendar dates");
  const parsed = new Date(value + "T00:00:00Z");
  assert(!Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === value, "Invalid date");
  return value;
}
const shift = (value, n) =>
  new Date(+new Date(day(value) + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
function numeric(value, integer = false) {
  assert(
    typeof value === "string" && (integer ? /^\d+$/ : /^\d+(?:\.\d+)?$/).test(value),
    "Missing, suppressed or rounded metric; never replace it with zero",
  );
  const n = Number(value);
  assert(Number.isFinite(n) && (!integer || Number.isSafeInteger(n)), "Invalid metric");
  return n;
}

/** RFC4180 fields, including BOM, commas, CRLF and escaped/multiline quotes. */
export function parseCsv(text) {
  const records = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else field += c;
    } else if (c === '"') {
      assert(!field && !closed, "Malformed CSV quote");
      quoted = true;
    } else if (c === "," || c === "\n" || c === "\r") {
      row.push(field);
      field = "";
      closed = false;
      if (c !== ",") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        records.push(row);
        row = [];
      }
    } else {
      assert(!closed, "Unexpected text after CSV quote");
      field += c;
    }
  }
  assert(!quoted, "Unclosed CSV quote");
  if (field || row.length || closed) {
    row.push(field);
    records.push(row);
  }
  const headers = records.shift() ?? [];
  assert(
    headers.length && new Set(headers).size === headers.length,
    "Missing or duplicate CSV headers",
  );
  return records.map((values) => {
    assert(values.length === headers.length, "CSV row width mismatch");
    return Object.fromEntries(headers.map((key, i) => [key, values[i]]));
  });
}
function metrics(row) {
  const clicks = numeric(row.Clicks, true),
    impressions = numeric(row.Impressions, true);
  assert(clicks <= impressions, "Clicks exceed impressions");
  const position = row.Position === "" && impressions === 0 ? null : numeric(row.Position);
  assert(
    position === null || (impressions === 0 ? position >= 0 : position >= 1),
    "Invalid position",
  );
  // Recompute CTR from counts. GSC display CTR and position have rounding limits.
  return {
    clicks,
    impressions,
    ctrPercent: impressions ? (100 * clicks) / impressions : null,
    position,
  };
}
function headers(rows, expected) {
  assert(
    rows.length && Object.keys(rows[0]).sort().join() === [...expected].sort().join(),
    "Unexpected or empty CSV schema; use an English standard GSC export",
  );
}
export function dailyRows(csv) {
  const rows = parseCsv(csv);
  headers(rows, ["Date", "Clicks", "Impressions", "CTR", "Position"]);
  const seen = new Set();
  return rows.map((r) => {
    day(r.Date);
    assert(!seen.has(r.Date), "Duplicate daily date");
    seen.add(r.Date);
    return { date: r.Date, ...metrics(r) };
  });
}
function aggregate(rows, start, end) {
  const selected = rows.filter((r) => r.date >= start && r.date <= end);
  const count = Math.round((+new Date(end) - +new Date(start)) / 86400000) + 1;
  if (selected.length !== count)
    return {
      start,
      end,
      status: "unavailable",
      clicks: null,
      impressions: null,
      ctrPercent: null,
      position: null,
    };
  const clicks = selected.reduce((n, r) => n + r.clicks, 0),
    impressions = selected.reduce((n, r) => n + r.impressions, 0);
  return {
    start,
    end,
    status: "owner_export",
    clicks,
    impressions,
    ctrPercent: impressions ? (100 * clicks) / impressions : null,
    position: impressions
      ? selected.reduce((n, r) => n + (r.position ?? 0) * r.impressions, 0) / impressions
      : null,
  };
}
export function compareWindows(rows, cutoff) {
  return Object.fromEntries(
    [7, 28, 90].map((days) => {
      const current = aggregate(rows, shift(cutoff, 1 - days), cutoff);
      const previous = aggregate(rows, shift(cutoff, 1 - 2 * days), shift(cutoff, -days));
      const both = current.status !== "unavailable" && previous.status !== "unavailable";
      return [
        days,
        {
          current,
          previous,
          delta: {
            clicks: both ? current.clicks - previous.clicks : null,
            impressions: both ? current.impressions - previous.impressions : null,
            ctrPercentagePoints:
              both && current.ctrPercent !== null && previous.ctrPercent !== null
                ? current.ctrPercent - previous.ctrPercent
                : null,
            position:
              both && current.position !== null && previous.position !== null
                ? current.position - previous.position
                : null,
          },
        },
      ];
    }),
  );
}
// Resolve existing ancestors to reject symlink destinations and every enclosing Git repository.
export function privatePath(input) {
  const path = resolve(input);
  let parent = path;
  while (!existsSync(parent)) parent = dirname(parent);
  const canonical = resolve(realpathSync(parent), relative(parent, path));
  assert(path === canonical, "Private paths must not traverse symlinks");
  for (let p = parent; ; p = dirname(p)) {
    assert(!existsSync(join(p, ".git")), "Private data must stay outside Git repositories");
    if (p === dirname(p)) break;
  }
  assert(
    !/\/(?:Dropbox|public|dist|seo-reports)(?:\/|$)/i.test(path),
    "Private data must stay outside Dropbox and public artifacts",
  );
  return path;
}
function artifact(root, ref, evidence) {
  assert(
    ref && typeof ref.file === "string" && /^[a-f0-9]{64}$/.test(ref.sha256),
    "Every input requires a file and SHA-256",
  );
  const path = privatePath(resolve(root, ref.file));
  assert(
    inside(root, path) && statSync(path).isFile(),
    "Input must be a regular file in the private manifest directory",
  );
  const bytes = readFileSync(path);
  assert(hash(bytes) === ref.sha256, "Input hash mismatch");
  evidence.push({ file: relative(root, path), sha256: ref.sha256 });
  return bytes.toString("utf8");
}
function page(value) {
  const url = new URL(value);
  assert(
    url.origin === origin && !url.search && !url.hash && !url.username && !url.password,
    "Landing pages must be clean canonical-origin URLs",
  );
  return url.href;
}
const dimensions = {
  query: "Top queries",
  page: "Top pages",
  country: "Country",
  device: "Device",
};
function tableRows(csv, table) {
  const rows = parseCsv(csv);
  if (table.dimension === "queryPage") {
    headers(rows, ["Query", "Page", "Clicks", "Impressions", "CTR", "Position"]);
    return rows.map((r) => ({ query: r.Query, page: page(r.Page), ...metrics(r) }));
  }
  const key = dimensions[table.dimension];
  assert(key, "Unsupported performance dimension");
  headers(rows, [key, "Clicks", "Impressions", "CTR", "Position"]);
  return rows.map((r) => ({
    [table.dimension]: table.dimension === "page" ? page(r[key]) : r[key],
    ...(table.landingPage ? { page: page(table.landingPage) } : {}),
    ...metrics(r),
  }));
}
export function analyzeManifest(manifest, root) {
  assert(
    manifest.schemaVersion === 1 && manifest.property === origin + "/",
    "Use the existing verified URL-prefix property",
  );
  assert(
    manifest.searchType === "web" && manifest.timeZone === "America/Los_Angeles",
    "Declare Web search and Search Console reporting timezone",
  );
  day(manifest.reportDate);
  assert(manifest.reportDate <= new Date().toISOString().slice(0, 10), "Future report date");
  assert(typeof manifest.filters === "string" && manifest.filters.length > 0, "Declare filters");
  assert(
    Array.isArray(manifest.brandTerms) &&
      manifest.brandTerms.length &&
      manifest.brandTerms.every((term) => typeof term === "string" && term.trim()),
    "Declare literal brand terms",
  );
  const evidence = [],
    tables = [],
    limitations = [
      "Query tables omit anonymized queries and may be truncated; never sum dimension rows for property totals.",
      "Average position is impression-weighted from rounded daily GSC values; lower is better. CTR is derived from clicks/impressions.",
      "Query-to-page attribution requires an explicit queryPage export or page-filtered Queries.csv; separate query/page totals cannot establish it.",
      "No causal growth claim follows from a before/after comparison. Publication exposure and small counts limit interpretation.",
    ];
  const cutoff = manifest.settledThrough
    ? day(manifest.settledThrough)
    : shift(manifest.reportDate, -3);
  assert(
    cutoff <= shift(manifest.reportDate, -3),
    "Keep the newest two days out; confirm settled coverage",
  );
  if (manifest.settledThrough) {
    assert(
      manifest.coverageConfirmed === true &&
        day(manifest.exportedAt) >= cutoff &&
        manifest.exportedAt <= manifest.reportDate,
      "Confirm property, filters, maturity and exported-zero anomalies before import",
    );
  } else {
    assert(
      !manifest.dates && !(manifest.tables ?? []).length,
      "Unsettled exports cannot establish current performance",
    );
    limitations.push(
      "Settled Search Console access/export unavailable. Candidate windows are not certified complete.",
    );
  }
  const daily = manifest.dates ? dailyRows(artifact(root, manifest.dates, evidence)) : [];
  for (const t of manifest.tables ?? []) {
    day(t.startDate);
    day(t.endDate);
    assert(t.startDate <= t.endDate && t.endDate <= cutoff, "Invalid table window");
    assert(
      t.filters === manifest.filters && t.coverageNote?.trim(),
      "Tables need matching filters and explicit truncation/coverage notes",
    );
    assert(!t.landingPage || t.dimension === "query", "Page filters apply to query tables only");
    const rows = tableRows(artifact(root, t, evidence), t);
    const keys = rows.map((r) => JSON.stringify([r[t.dimension] ?? r.query, r.page]));
    assert(new Set(keys).size === keys.length, "Duplicate dimension rows");
    tables.push({
      dimension: t.dimension,
      start: t.startDate,
      end: t.endDate,
      landingPage: t.landingPage ?? null,
      coverageNote: t.coverageNote,
      rows,
    });
  }
  const signatures = tables.map((t) =>
    JSON.stringify([t.dimension, t.start, t.end, t.landingPage]),
  );
  assert(new Set(signatures).size === signatures.length, "Duplicate dimension/window export");
  const windows = compareWindows(daily, cutoff);
  function windowInsights(w) {
    const matching = tables.filter((t) => t.start === w.start && t.end === w.end);
    const queries = matching
      .filter((t) => t.dimension === "query" && !t.landingPage)
      .flatMap((t) => t.rows);
    const linked = matching
      .filter((t) => t.dimension === "queryPage" || t.landingPage)
      .flatMap((t) => t.rows);
    const branded = queries.filter((r) =>
      manifest.brandTerms.some((term) => r.query.toLowerCase().includes(term.toLowerCase())),
    );
    const nonbranded = queries.filter((r) => !branded.includes(r));
    const totals = (rs) =>
      rs.length
        ? {
            clicks: rs.reduce((n, r) => n + r.clicks, 0),
            impressions: rs.reduce((n, r) => n + r.impressions, 0),
          }
        : null;
    return {
      topPages: matching
        .filter((t) => t.dimension === "page")
        .flatMap((t) => t.rows)
        .sort((a, b) => b.clicks - a.clicks),
      queries,
      countries: matching.filter((t) => t.dimension === "country").flatMap((t) => t.rows),
      devices: matching.filter((t) => t.dimension === "device").flatMap((t) => t.rows),
      brand: {
        method: "Literal case-insensitive terms; observed query rows only",
        terms: manifest.brandTerms,
        branded: totals(branded),
        nonbranded: totals(nonbranded),
      },
      highImpressionLowCtr: [...queries, ...linked]
        .filter((r) => r.impressions >= 50 && r.ctrPercent < 1)
        .sort((a, b) => b.impressions - a.impressions),
      positions4to20: linked
        .filter((r) => r.position >= 4 && r.position <= 20)
        .sort((a, b) => b.impressions - a.impressions),
      note: "50 impressions / CTR below 1% is a triage rule, not an expected CTR benchmark. Verify relevance, publication status and intent before editing.",
    };
  }
  const insights = Object.fromEntries(
    [7, 28, 90].map((days) => [
      days,
      {
        ...windowInsights(windows[days].current),
        previous: windowInsights(windows[days].previous),
      },
    ]),
  );
  let indexing = null;
  if (manifest.indexing) {
    const t = manifest.indexing;
    day(t.snapshotDate);
    assert(
      t.snapshotDate <= manifest.reportDate && t.scope?.trim(),
      "Indexing needs a dated scope",
    );
    const chart = parseCsv(artifact(root, t.chart, evidence));
    headers(chart, ["Date", "Not indexed", "Indexed", "Impressions"]);
    const latest = chart.find((r) => r.Date === t.snapshotDate);
    assert(latest, "Indexing snapshot date missing");
    const issues = parseCsv(artifact(root, t.issues, evidence));
    // Empty issue tables are valid; populated standard tables must have this exact schema.
    if (issues.length) headers(issues, ["Reason", "Source", "Validation", "Pages"]);
    indexing = {
      date: t.snapshotDate,
      scope: t.scope,
      indexed: numeric(latest.Indexed, true),
      excluded: numeric(latest["Not indexed"], true),
      exclusions: issues.map((r) => ({
        reason: r.Reason,
        source: r.Source,
        validation: r.Validation,
        pages: numeric(r.Pages, true),
      })),
    };
  }
  limitations.push(
    "Reader events are not collected in production; returning readers and confirmed Substack subscriptions need independent aggregate exports. Newsletter outbound clicks are not subscriptions.",
  );
  return {
    schemaVersion: 1,
    reportDate: manifest.reportDate,
    property: manifest.property,
    source: manifest.settledThrough ? "owner_export" : "unavailable",
    filters: manifest.filters,
    timeZone: manifest.timeZone,
    settledThrough: manifest.settledThrough ?? null,
    candidateCutoff: cutoff,
    exportedAt: manifest.exportedAt ?? null,
    windows,
    tables,
    insights,
    indexing,
    evidence,
    readerMetrics: {
      articleViews: null,
      relatedArticleClicks: null,
      articleJoinClicks: null,
      newsletterOutboundClicks: null,
      returningReaders: null,
      confirmedSubscriptions: null,
    },
    implementedOptimizations: [],
    limitations,
    recommendations: [
      "Obtain settled 180-day Web chart and matched current/prior 28- and 90-day dimension exports from the existing property.",
      "Select one relevant published article with explicit query-to-page evidence; record its current/proposed title, description or link, expected benefit and 28-day review measure.",
      "Obtain dated Substack confirmed free subscription aggregates; keep acquisition intent and completed subscriptions separate.",
    ],
  };
}
const show = (value) =>
  value === null || value === undefined
    ? "unavailable"
    : typeof value === "number"
      ? Number(value.toFixed(3))
      : String(value).replace(/[\r\n|]/g, " ");
export function renderReport(report) {
  const lines = [
    `# Organic audience weekly report — ${report.reportDate}`,
    "",
    `Property: ${report.property}; Web; ${report.timeZone}. Settled through: ${report.settledThrough ?? "unavailable"}.`,
    "",
    "| Days | Current / previous window | Clicks | Impressions | CTR % | Average position |",
    "|---|---|---:|---:|---:|---:|",
  ];
  for (const [days, w] of Object.entries(report.windows)) {
    for (const key of ["current", "previous"]) {
      const r = w[key];
      lines.push(
        `| ${days} ${key} | ${r.start}–${r.end} | ${show(r.clicks)} | ${show(r.impressions)} | ${show(r.ctrPercent)} | ${show(r.position)} |`,
      );
    }
  }
  lines.push("", "## Highest-performing pages and opportunities", "");
  for (const [days, data] of Object.entries(report.insights)) {
    lines.push(
      `### ${days} days`,
      "",
      "Ranked only within supplied dimension rows; detailed query, country, device, brand and opportunity evidence is in the adjacent private JSON.",
      "",
      "| Page | Clicks | Impressions | CTR % | Position |",
      "|---|---:|---:|---:|---:|",
    );
    for (const r of data.topPages.slice(0, 10))
      lines.push(
        `| ${show(r.page)} | ${r.clicks} | ${r.impressions} | ${show(r.ctrPercent)} | ${show(r.position)} |`,
      );
    if (!data.topPages.length)
      lines.push("| unavailable | unavailable | unavailable | unavailable | unavailable |");
    lines.push(
      "",
      "Query and opportunity details below describe supplied rows only; missing exports are unavailable, never evidence of no demand.",
      "",
    );
    for (const [label, rows, key] of [
      ["Queries", data.queries, "query"],
      ["Countries", data.countries, "country"],
      ["Devices", data.devices, "device"],
      ["High-impression / low-CTR", data.highImpressionLowCtr, "query"],
      ["Page-linked positions 4–20", data.positions4to20, "query"],
    ]) {
      lines.push(
        `#### ${label}`,
        "",
        "| Evidence | Landing page | Clicks | Impressions | CTR % | Position |",
        "|---|---|---:|---:|---:|---:|",
      );
      for (const r of rows.slice(0, 10))
        lines.push(
          `| ${show(r[key])} | ${show(r.page)} | ${r.clicks} | ${r.impressions} | ${show(r.ctrPercent)} | ${show(r.position)} |`,
        );
      if (!rows.length)
        lines.push(
          "| No supplied matching rows | unavailable | unavailable | unavailable | unavailable | unavailable |",
        );
    }
    lines.push(
      "",
      "Observed-query brand split (literal terms, anonymized queries excluded):",
      "",
      "| Group | Current clicks / impressions | Previous clicks / impressions |",
      "|---|---:|---:|",
    );
    for (const key of ["branded", "nonbranded"])
      lines.push(
        `| ${key} | ${show(data.brand[key]?.clicks)} / ${show(data.brand[key]?.impressions)} | ${show(data.previous.brand[key]?.clicks)} / ${show(data.previous.brand[key]?.impressions)} |`,
      );
    lines.push(
      "",
      "Preceding-window page, query, country and device evidence is preserved separately in the private JSON; absent rows are not assumed lost or zero.",
      "",
    );
  }
  lines.push(
    "## Newsletter acquisition and retention",
    "",
    ...Object.entries(report.readerMetrics).map(([key, v]) => `- ${key}: ${show(v)}`),
    "",
    "## Indexing snapshot",
    "",
    report.indexing
      ? `${report.indexing.date}; ${report.indexing.scope}: ${report.indexing.indexed} indexed, ${report.indexing.excluded} excluded. Dated Google report; live directives are a separate check.`
      : "unavailable",
    "",
    "## Implemented optimizations",
    "",
    ...report.implementedOptimizations.map((s) => `- ${s}`),
  );
  if (!report.implementedOptimizations.length)
    lines.push("None recorded in this measurement snapshot.");
  lines.push(
    "",
    "## Data limitations",
    "",
    ...report.limitations.map((s) => `- ${s}`),
    "",
    "## Next week",
    "",
    ...report.recommendations.map((s, i) => `${i + 1}. ${s}`),
    "",
    "## 30 / 60 / 90-day progress",
    "",
    ...Object.entries(report.progress ?? {}).map(
      ([days, value]) =>
        `- ${days} days: ${value ?? "No historical baseline old enough; unavailable"}.`,
    ),
    "",
  );
  return lines.join("\n");
}
export async function runSearchReport(args) {
  assert(!process.env.CI && !process.env.VERCEL, "Private reports must not run in CI or Vercel");
  assert(
    args.length === 4 && args[0] === "--search-manifest" && args[2] === "--private-dir",
    "Usage: seo:report -- --search-manifest PRIVATE/manifest.json --private-dir PRIVATE/reports",
  );
  const input = privatePath(args[1]),
    output = privatePath(args[3]);
  // Restrict output to the existing owner-only growth workspace, not a second reporting store.
  const store = realpathSync(
    join(homedir(), "Library/Application Support/Independent Observer/growth"),
  );
  assert(
    inside(store, input) && inside(store, output),
    "Use the existing private growth workspace",
  );
  const manifest = JSON.parse(readFileSync(input, "utf8"));
  const report = analyzeManifest(manifest, dirname(input));
  report.manifestSha256 = hash(readFileSync(input));
  report.progress = {};
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const snapshots = readdirSync(output)
    .filter((name) => /^\d{4}-\d{2}-\d{2}-[a-f0-9]{16}\.json$/.test(name))
    .map((name) => ({
      name,
      report: JSON.parse(readFileSync(privatePath(join(output, name)), "utf8")),
    }));
  for (const days of [30, 60, 90]) {
    const baseline = snapshots
      .filter(
        (s) =>
          s.report.property === report.property &&
          s.report.filters === report.filters &&
          s.report.timeZone === report.timeZone &&
          s.report.reportDate <= shift(report.reportDate, -days),
      )
      .sort((a, b) => b.report.reportDate.localeCompare(a.report.reportDate))[0];
    report.progress[days] = baseline
      ? `Compare with ${baseline.name}; matched settled windows required; no causal attribution`
      : null;
  }
  const id = `${report.reportDate}-${report.manifestSha256.slice(0, 16)}`;
  for (const [extension, content] of [
    ["json", JSON.stringify(report, null, 2) + "\n"],
    ["md", renderReport(report)],
  ]) {
    const file = privatePath(join(output, `${id}.${extension}`));
    if (existsSync(file)) {
      assert(
        readFileSync(file, "utf8") === content,
        "Snapshot already exists with different content; preserve history",
      );
    } else writeFileSync(file, content, { flag: "wx", mode: 0o600 });
  }
  // Only print an artifact path. Raw account metrics never enter CI console logs.
  console.log(`Private weekly report: ${join(output, id + ".md")}`);
}
