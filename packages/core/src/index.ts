/**
 * @module @normlex/core
 * Norm specification engine for encoding legal rules as testable assertions.
 *
 * Part of A Naturalistic Jurisprudence.
 * https://naturalisticjurisprudence.com/projects/normlex
 */

export const VERSION = "0.1.0";

// ── Types ────────────────────────────────────────────────────────────

/** Severity of a norm — determines how a failure is treated. */
export type NormSeverity = "mandatory" | "directory" | "advisory";

/** The result status of evaluating a single norm assertion. */
export type NormStatus = "pass" | "fail" | "skip" | "error";

/** A citation to the legal authority backing a norm. */
export interface Citation {
  /** Short label, e.g. "UCC § 2-201" */
  label: string;
  /** Full text or URL of the authority. */
  source?: string;
  /** Section / paragraph within the source. */
  section?: string;
}

/** Metadata attached to every norm. */
export interface NormMeta {
  /** Machine-readable identifier, e.g. "signature-required". */
  id: string;
  /** Human-readable title. */
  title: string;
  /** Longer description of what the norm requires. */
  description?: string;
  /** Legal authority citations. */
  citations?: Citation[];
  /** Severity level — defaults to "mandatory". */
  severity?: NormSeverity;
  /** Arbitrary tags for filtering and grouping. */
  tags?: string[];
}

/** Context supplied to a norm's condition function at evaluation time. */
export interface NormContext {
  /** The subject under test (a document, decision, agent action, etc.). */
  subject: Record<string, unknown>;
  /** Optional environment / external state the condition may inspect. */
  env?: Record<string, unknown>;
}

/** The outcome of evaluating one norm. */
export interface NormResult {
  /** The norm that was evaluated. */
  norm: NormMeta;
  /** Whether the subject conformed. */
  status: NormStatus;
  /** Human-readable explanation of the outcome. */
  message: string;
  /** If status is "error", the underlying error. */
  error?: Error;
  /** Timestamp of evaluation (ISO-8601). */
  evaluatedAt: string;
}

/** Aggregate outcome of checking a subject against a norm suite. */
export interface ConformanceReport {
  /** Overall pass/fail — fails if ANY mandatory norm fails. */
  passed: boolean;
  /** Individual results, one per norm. */
  results: NormResult[];
  /** How many norms were evaluated. */
  total: number;
  /** Counts by status. */
  counts: Record<NormStatus, number>;
  /** When the check started (ISO-8601). */
  startedAt: string;
  /** When the check finished (ISO-8601). */
  finishedAt: string;
}

// ── Norm ─────────────────────────────────────────────────────────────

/**
 * A condition function that returns `true` when the subject conforms.
 * May be async (e.g. calling an external signature service).
 */
export type NormCondition = (ctx: NormContext) => boolean | Promise<boolean>;

/** A fully defined norm: metadata + condition. */
export interface NormDefinition {
  meta: NormMeta;
  condition: NormCondition;
}

/**
 * Define a norm.
 *
 * ```ts
 * const signatureRequired = defineNorm({
 *   meta: {
 *     id: "signature-required",
 *     title: "Judicial outputs must be signed by a human",
 *     citations: [{ label: "Signature Principle", source: "Vol I, Ch 3" }],
 *   },
 *   condition: (ctx) => typeof ctx.subject.signedBy === "string",
 * });
 * ```
 */
export function defineNorm(def: NormDefinition): NormDefinition {
  return {
    meta: {
      severity: "mandatory",
      ...def.meta,
    },
    condition: def.condition,
  };
}

// ── Norm Suite ───────────────────────────────────────────────────────

/** A named collection of norms evaluated together. */
export interface NormSuite {
  /** Suite identifier. */
  id: string;
  /** Human-readable name. */
  name: string;
  /** Description of what this suite checks. */
  description?: string;
  /** The norms in this suite. */
  norms: NormDefinition[];
}

/**
 * Create a norm suite.
 *
 * ```ts
 * const judicialSuite = defineSuite({
 *   id: "judicial-output",
 *   name: "Judicial Output Conformance",
 *   norms: [signatureRequired, reasoningProvided],
 * });
 * ```
 */
export function defineSuite(suite: NormSuite): NormSuite {
  return suite;
}

// ── Conformance Checker ──────────────────────────────────────────────

/** Options for the conformance checker. */
export interface CheckOptions {
  /** If true, stop at the first failure (default: false). */
  failFast?: boolean;
  /** Only evaluate norms matching these tags. */
  tags?: string[];
  /** Override environment for all norms. */
  env?: Record<string, unknown>;
}

async function evaluateNorm(
  norm: NormDefinition,
  ctx: NormContext,
): Promise<NormResult> {
  const now = new Date().toISOString();
  try {
    const result = await norm.condition(ctx);
    return {
      norm: norm.meta,
      status: result ? "pass" : "fail",
      message: result
        ? `✓ ${norm.meta.title}`
        : `✗ ${norm.meta.title}`,
      evaluatedAt: now,
    };
  } catch (err) {
    return {
      norm: norm.meta,
      status: "error",
      message: `⚠ ${norm.meta.title}: ${err instanceof Error ? err.message : String(err)}`,
      error: err instanceof Error ? err : new Error(String(err)),
      evaluatedAt: now,
    };
  }
}

function matchesTags(norm: NormDefinition, tags?: string[]): boolean {
  if (!tags || tags.length === 0) return true;
  const normTags = norm.meta.tags ?? [];
  return tags.some((t) => normTags.includes(t));
}

/**
 * Check whether a subject conforms to every norm in a suite.
 *
 * ```ts
 * const report = await checkConformance(judicialSuite, {
 *   subject: { signedBy: "Judge Smith", reasoning: "..." },
 * });
 * console.log(report.passed); // true or false
 * ```
 */
export async function checkConformance(
  suite: NormSuite,
  ctx: NormContext,
  options: CheckOptions = {},
): Promise<ConformanceReport> {
  const startedAt = new Date().toISOString();
  const results: NormResult[] = [];
  const counts: Record<NormStatus, number> = { pass: 0, fail: 0, skip: 0, error: 0 };

  for (const norm of suite.norms) {
    if (!matchesTags(norm, options.tags)) {
      const now = new Date().toISOString();
      const skipResult: NormResult = {
        norm: norm.meta,
        status: "skip",
        message: `⊘ ${norm.meta.title} (skipped — tag filter)`,
        evaluatedAt: now,
      };
      results.push(skipResult);
      counts.skip++;
      continue;
    }

    const evalCtx: NormContext = {
      subject: ctx.subject,
      env: options.env ?? ctx.env,
    };

    const result = await evaluateNorm(norm, evalCtx);
    results.push(result);
    counts[result.status]++;

    if (options.failFast && result.status === "fail") {
      break;
    }
  }

  const finishedAt = new Date().toISOString();

  // A suite passes if no mandatory norm failed or errored.
  const passed = results.every(
    (r) =>
      r.status === "pass" ||
      r.status === "skip" ||
      (r.norm.severity !== "mandatory" && r.norm.severity !== undefined),
  );

  return {
    passed,
    results,
    total: results.length,
    counts,
    startedAt,
    finishedAt,
  };
}

// ── Convenience: single-norm check ──────────────────────────────────

/**
 * Check a subject against a single norm (wraps it in a one-norm suite).
 */
export async function checkNorm(
  norm: NormDefinition,
  ctx: NormContext,
): Promise<NormResult> {
  const report = await checkConformance(
    { id: norm.meta.id, name: norm.meta.title, norms: [norm] },
    ctx,
  );
  return report.results[0];
}
