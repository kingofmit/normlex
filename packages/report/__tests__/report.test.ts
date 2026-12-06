import { describe, it, expect } from "vitest";
import {
  defineNorm,
  defineSuite,
  checkConformance,
  type ConformanceReport,
} from "@normlex/core";
import { VERSION, formatReport } from "../src/index";

describe("@normlex/report", () => {
  it("exports a version", () => {
    expect(VERSION).toBe("0.1.0");
  });

  // Helper: build a real conformance report
  async function makeReport(): Promise<ConformanceReport> {
    const suite = defineSuite({
      id: "test",
      name: "Test Suite",
      norms: [
        defineNorm({
          meta: {
            id: "pass-norm",
            title: "Passing norm",
            citations: [{ label: "UCC § 2-201", source: "Uniform Commercial Code" }],
          },
          condition: () => true,
        }),
        defineNorm({
          meta: {
            id: "fail-norm",
            title: "Failing norm",
            severity: "mandatory",
          },
          condition: () => false,
        }),
        defineNorm({
          meta: {
            id: "advisory-norm",
            title: "Advisory norm",
            severity: "advisory",
            citations: [{ label: "Best Practice 1" }],
          },
          condition: () => false,
        }),
      ],
    });
    return checkConformance(suite, { subject: {} });
  }

  describe("text format", () => {
    it("renders a text report", async () => {
      const report = await makeReport();
      const text = formatReport(report, { format: "text" });

      expect(text).toContain("NormLex Conformance Report");
      expect(text).toContain("✓");
      expect(text).toContain("✗");
      expect(text).toContain("FAILED");
      expect(text).toContain("Passing norm");
      expect(text).toContain("Failing norm");
    });

    it("includes citations by default", async () => {
      const report = await makeReport();
      const text = formatReport(report, { format: "text" });
      expect(text).toContain("UCC § 2-201");
    });

    it("excludes citations when disabled", async () => {
      const report = await makeReport();
      const text = formatReport(report, {
        format: "text",
        includeCitations: false,
      });
      expect(text).not.toContain("UCC § 2-201");
    });

    it("includes timestamps when enabled", async () => {
      const report = await makeReport();
      const text = formatReport(report, {
        format: "text",
        includeTimestamps: true,
      });
      expect(text).toContain("Started:");
      expect(text).toContain("Finished:");
    });

    it("supports custom title", async () => {
      const report = await makeReport();
      const text = formatReport(report, {
        format: "text",
        title: "My Custom Report",
      });
      expect(text).toContain("My Custom Report");
    });
  });

  describe("markdown format", () => {
    it("renders a markdown report", async () => {
      const report = await makeReport();
      const md = formatReport(report, { format: "markdown" });

      expect(md).toContain("# NormLex Conformance Report");
      expect(md).toContain("**Result:** FAILED");
      expect(md).toContain("| Status | Severity | Norm | Citation |");
      expect(md).toContain("Passing norm");
    });

    it("renders table rows", async () => {
      const report = await makeReport();
      const md = formatReport(report, { format: "markdown" });
      const lines = md.split("\n");
      const tableRows = lines.filter(
        (l) => l.startsWith("|") && !l.includes("---"),
      );
      // Header + 3 norm rows
      expect(tableRows.length).toBe(4);
    });
  });

  describe("json format", () => {
    it("renders valid JSON", async () => {
      const report = await makeReport();
      const jsonStr = formatReport(report, { format: "json" });
      const parsed = JSON.parse(jsonStr);

      expect(parsed.title).toBe("NormLex Conformance Report");
      expect(parsed.passed).toBe(false);
      expect(parsed.total).toBe(3);
      expect(parsed.results).toHaveLength(3);
    });

    it("includes citations in JSON", async () => {
      const report = await makeReport();
      const jsonStr = formatReport(report, { format: "json" });
      const parsed = JSON.parse(jsonStr);
      const passNorm = parsed.results.find(
        (r: { id: string }) => r.id === "pass-norm",
      );
      expect(passNorm.citations).toHaveLength(1);
      expect(passNorm.citations[0].label).toBe("UCC § 2-201");
    });

    it("includes counts", async () => {
      const report = await makeReport();
      const jsonStr = formatReport(report, { format: "json" });
      const parsed = JSON.parse(jsonStr);
      expect(parsed.counts.pass).toBe(1);
      expect(parsed.counts.fail).toBe(2);
    });
  });

  describe("default format", () => {
    it("defaults to text", async () => {
      const report = await makeReport();
      const text = formatReport(report);
      expect(text).toContain("NormLex Conformance Report");
      expect(text).not.toContain("{"); // not JSON
      expect(text).not.toContain("# "); // not markdown
    });
  });
});
