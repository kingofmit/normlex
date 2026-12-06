import { describe, it, expect } from "vitest";
import {
  VERSION,
  defineNorm,
  defineSuite,
  checkConformance,
  checkNorm,
  type NormDefinition,
  type NormContext,
} from "../src/index";

describe("@normlex/core", () => {
  it("exports a version", () => {
    expect(VERSION).toBe("0.1.0");
  });

  describe("defineNorm", () => {
    it("creates a norm with default mandatory severity", () => {
      const norm = defineNorm({
        meta: { id: "test", title: "Test norm" },
        condition: () => true,
      });
      expect(norm.meta.severity).toBe("mandatory");
    });

    it("respects explicit severity", () => {
      const norm = defineNorm({
        meta: { id: "test", title: "Test norm", severity: "advisory" },
        condition: () => true,
      });
      expect(norm.meta.severity).toBe("advisory");
    });
  });

  describe("checkNorm", () => {
    const signatureNorm: NormDefinition = defineNorm({
      meta: {
        id: "sig",
        title: "Must be signed",
        citations: [{ label: "Sig Principle" }],
      },
      condition: (ctx) => typeof ctx.subject.signedBy === "string",
    });

    it("returns pass when condition is met", async () => {
      const result = await checkNorm(signatureNorm, {
        subject: { signedBy: "Judge Smith" },
      });
      expect(result.status).toBe("pass");
      expect(result.message).toContain("✓");
    });

    it("returns fail when condition is not met", async () => {
      const result = await checkNorm(signatureNorm, {
        subject: {},
      });
      expect(result.status).toBe("fail");
      expect(result.message).toContain("✗");
    });

    it("returns error when condition throws", async () => {
      const throwingNorm = defineNorm({
        meta: { id: "throw", title: "Throws" },
        condition: () => {
          throw new Error("boom");
        },
      });
      const result = await checkNorm(throwingNorm, { subject: {} });
      expect(result.status).toBe("error");
      expect(result.error?.message).toBe("boom");
    });
  });

  describe("checkConformance", () => {
    const normA = defineNorm({
      meta: { id: "a", title: "Norm A", tags: ["group1"] },
      condition: (ctx) => ctx.subject.a === true,
    });
    const normB = defineNorm({
      meta: { id: "b", title: "Norm B", tags: ["group2"] },
      condition: (ctx) => ctx.subject.b === true,
    });
    const advisoryNorm = defineNorm({
      meta: { id: "c", title: "Advisory C", severity: "advisory", tags: ["group1"] },
      condition: () => false,
    });

    const suite = defineSuite({
      id: "test-suite",
      name: "Test Suite",
      norms: [normA, normB, advisoryNorm],
    });

    it("passes when all mandatory norms pass", async () => {
      const report = await checkConformance(suite, {
        subject: { a: true, b: true },
      });
      expect(report.passed).toBe(true);
      expect(report.counts.pass).toBe(2);
      expect(report.counts.fail).toBe(1); // advisory fails but doesn't block
      expect(report.total).toBe(3);
    });

    it("fails when any mandatory norm fails", async () => {
      const report = await checkConformance(suite, {
        subject: { a: true, b: false },
      });
      expect(report.passed).toBe(false);
    });

    it("supports tag filtering", async () => {
      const report = await checkConformance(
        suite,
        { subject: { a: true } },
        { tags: ["group1"] },
      );
      // normB should be skipped (doesn't have group1 tag)
      const skipped = report.results.filter((r) => r.status === "skip");
      expect(skipped.length).toBe(1);
      expect(skipped[0].norm.id).toBe("b");
    });

    it("supports failFast", async () => {
      const failSuite = defineSuite({
        id: "fail-suite",
        name: "Fail Fast Suite",
        norms: [
          defineNorm({ meta: { id: "f1", title: "Fail 1" }, condition: () => false }),
          defineNorm({ meta: { id: "f2", title: "Fail 2" }, condition: () => false }),
        ],
      });
      const report = await checkConformance(
        failSuite,
        { subject: {} },
        { failFast: true },
      );
      expect(report.results.length).toBe(1);
      expect(report.results[0].norm.id).toBe("f1");
    });

    it("supports async conditions", async () => {
      const asyncNorm = defineNorm({
        meta: { id: "async", title: "Async Norm" },
        condition: async (ctx) => {
          return ctx.subject.value === 42;
        },
      });
      const asyncSuite = defineSuite({
        id: "async-suite",
        name: "Async Suite",
        norms: [asyncNorm],
      });
      const report = await checkConformance(asyncSuite, {
        subject: { value: 42 },
      });
      expect(report.passed).toBe(true);
    });

    it("includes timestamps", async () => {
      const report = await checkConformance(
        defineSuite({ id: "ts", name: "TS", norms: [normA] }),
        { subject: { a: true } },
      );
      expect(report.startedAt).toBeTruthy();
      expect(report.finishedAt).toBeTruthy();
      expect(report.results[0].evaluatedAt).toBeTruthy();
    });

    it("passes environment to conditions", async () => {
      const envNorm = defineNorm({
        meta: { id: "env", title: "Env Norm" },
        condition: (ctx) => ctx.env?.mode === "strict",
      });
      const envSuite = defineSuite({
        id: "env-suite",
        name: "Env Suite",
        norms: [envNorm],
      });
      const report = await checkConformance(
        envSuite,
        { subject: {} },
        { env: { mode: "strict" } },
      );
      expect(report.passed).toBe(true);
    });
  });
});
