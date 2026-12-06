/**
 * @module @normlex/report
 * Conformance report generation for NormLex.
 *
 * Takes a ConformanceReport from @normlex/core and renders it
 * as plain text, Markdown, or structured JSON.
 *
 * Part of A Naturalistic Jurisprudence.
 * https://naturalisticjurisprudence.com/projects/normlex
 */

import type { ConformanceReport, NormResult, NormStatus } from "@normlex/core";

export const VERSION = "0.1.0";

// ── Report Format ────────────────────────────────────────────────────

export type ReportFormat = "text" | "markdown" | "json";

export interface ReportOptions {
  /** Output format (default: "text"). */
  format?: ReportFormat;
  /** Include citations in the output (default: true). */
  includeCitations?: boolean;
  /** Include timestamps (default: false). */
  includeTimestamps?: boolean;
  /** Title for the report header. */
  title?: string;
}

// ── Formatters ───────────────────────────────────────────────────────

function statusIcon(status: NormStatus): string {
  switch (status) {
    case "pass":
      return "✓";
    case "fail":
      return "✗";
    case "skip":
      return "⊘";
    case "error":
      return "⚠";
  }
}

function formatCitations(result: NormResult): string {
  const cites = result.norm.citations;
  if (!cites || cites.length === 0) return "";
  return cites
    .map((c) => {
      let s = c.label;
      if (c.section) s += ` § ${c.section}`;
      if (c.source) s += ` (${c.source})`;
      return s;
    })
    .join("; ");
}

// ── Text Format ──────────────────────────────────────────────────────

function renderText(
  report: ConformanceReport,
  options: ReportOptions,
): string {
  const lines: string[] = [];
  const title = options.title ?? "NormLex Conformance Report";
  const divider = "═".repeat(title.length);

  lines.push(divider);
  lines.push(title);
  lines.push(divider);
  lines.push("");

  if (options.includeTimestamps) {
    lines.push(`Started:  ${report.startedAt}`);
    lines.push(`Finished: ${report.finishedAt}`);
    lines.push("");
  }

  for (const r of report.results) {
    const icon = statusIcon(r.status);
    const severity = r.norm.severity ?? "mandatory";
    lines.push(`  ${icon} [${severity.toUpperCase()}] ${r.norm.title}`);

    if (options.includeCitations !== false) {
      const cites = formatCitations(r);
      if (cites) lines.push(`    Citation: ${cites}`);
    }

    if (r.status === "error" && r.error) {
      lines.push(`    Error: ${r.error.message}`);
    }
  }

  lines.push("");
  lines.push("─".repeat(40));
  lines.push(
    `Result: ${report.passed ? "PASSED" : "FAILED"}  ` +
      `(${report.counts.pass} passed, ${report.counts.fail} failed, ` +
      `${report.counts.skip} skipped, ${report.counts.error} errors)`,
  );
  lines.push(`Total:  ${report.total} norms evaluated`);

  return lines.join("\n");
}

// ── Markdown Format ──────────────────────────────────────────────────

function renderMarkdown(
  report: ConformanceReport,
  options: ReportOptions,
): string {
  const lines: string[] = [];
  const title = options.title ?? "NormLex Conformance Report";

  lines.push(`# ${title}`);
  lines.push("");
  lines.push(
    `**Result:** ${report.passed ? "PASSED ✓" : "FAILED ✗"}  `,
  );
  lines.push(
    `**Summary:** ${report.counts.pass} passed, ${report.counts.fail} failed, ` +
      `${report.counts.skip} skipped, ${report.counts.error} errors  `,
  );
  lines.push(`**Total:** ${report.total} norms evaluated`);
  lines.push("");

  if (options.includeTimestamps) {
    lines.push(`> Started: ${report.startedAt}  `);
    lines.push(`> Finished: ${report.finishedAt}`);
    lines.push("");
  }

  lines.push("## Results");
  lines.push("");
  lines.push("| Status | Severity | Norm | Citation |");
  lines.push("|--------|----------|------|----------|");

  for (const r of report.results) {
    const icon = statusIcon(r.status);
    const severity = r.norm.severity ?? "mandatory";
    const cites =
      options.includeCitations !== false ? formatCitations(r) : "";
    lines.push(
      `| ${icon} ${r.status} | ${severity} | ${r.norm.title} | ${cites} |`,
    );
  }

  return lines.join("\n");
}

// ── JSON Format ──────────────────────────────────────────────────────

interface JsonReport {
  title: string;
  passed: boolean;
  total: number;
  counts: Record<NormStatus, number>;
  startedAt: string;
  finishedAt: string;
  results: Array<{
    id: string;
    title: string;
    status: NormStatus;
    severity: string;
    message: string;
    citations?: Array<{ label: string; source?: string; section?: string }>;
    error?: string;
    evaluatedAt?: string;
  }>;
}

function renderJson(
  report: ConformanceReport,
  options: ReportOptions,
): string {
  const json: JsonReport = {
    title: options.title ?? "NormLex Conformance Report",
    passed: report.passed,
    total: report.total,
    counts: report.counts,
    startedAt: report.startedAt,
    finishedAt: report.finishedAt,
    results: report.results.map((r) => {
      const entry: JsonReport["results"][number] = {
        id: r.norm.id,
        title: r.norm.title,
        status: r.status,
        severity: r.norm.severity ?? "mandatory",
        message: r.message,
      };
      if (options.includeCitations !== false && r.norm.citations) {
        entry.citations = r.norm.citations;
      }
      if (r.error) {
        entry.error = r.error.message;
      }
      if (options.includeTimestamps) {
        entry.evaluatedAt = r.evaluatedAt;
      }
      return entry;
    }),
  };

  return JSON.stringify(json, null, 2);
}

// ── Public API ───────────────────────────────────────────────────────

/**
 * Render a conformance report in the specified format.
 *
 * ```ts
 * const report = await checkConformance(suite, ctx);
 * console.log(formatReport(report, { format: "markdown" }));
 * ```
 */
export function formatReport(
  report: ConformanceReport,
  options: ReportOptions = {},
): string {
  const format = options.format ?? "text";
  switch (format) {
    case "text":
      return renderText(report, options);
    case "markdown":
      return renderMarkdown(report, options);
    case "json":
      return renderJson(report, options);
  }
}
