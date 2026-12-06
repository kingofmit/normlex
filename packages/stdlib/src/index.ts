/**
 * @module @normlex/stdlib
 * Standard library of common legal norm patterns for NormLex.
 *
 * Provides pre-built norm factories for recurring legal requirements:
 * - Notice norms (contract law)
 * - Authorization norms (agency law)
 * - Jurisdiction norms (territorial applicability)
 * - Temporal norms (deadlines and statutes of limitations)
 *
 * For signature-based norms, use @normlex/signlex which integrates
 * with the real SignLex signature verification engine.
 *
 * Part of A Naturalistic Jurisprudence.
 * https://naturalisticjurisprudence.com/projects/normlex
 */

import {
  type NormDefinition,
  type NormSeverity,
  type Citation,
  defineNorm,
} from "@normlex/core";

export const VERSION = "0.1.0";

// ── Notice Norms ─────────────────────────────────────────────────────

export interface NoticeNormOptions {
  id?: string;
  title?: string;
  severity?: NormSeverity;
  citations?: Citation[];
}

/**
 * Requires that all parties received notice.
 * `partiesField` should point to an array of party objects,
 * each with a boolean `notified` property.
 */
export function noticeRequired(
  options: NoticeNormOptions & { partiesField?: string } = {},
): NormDefinition {
  const partiesField = options.partiesField ?? "parties";
  return defineNorm({
    meta: {
      id: options.id ?? "notice-required",
      title: options.title ?? "All parties must receive notice",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["notice", "due-process"],
    },
    condition: (ctx) => {
      const parties = ctx.subject[partiesField];
      if (!Array.isArray(parties) || parties.length === 0) return false;
      return parties.every(
        (p: Record<string, unknown>) => p.notified === true,
      );
    },
  });
}

/**
 * Requires that notice was given within a specific number of days.
 */
export function timelyNotice(
  maxDays: number,
  options: NoticeNormOptions & {
    eventDateField?: string;
    noticeDateField?: string;
  } = {},
): NormDefinition {
  const eventDateField = options.eventDateField ?? "eventDate";
  const noticeDateField = options.noticeDateField ?? "noticeDate";
  return defineNorm({
    meta: {
      id: options.id ?? "timely-notice",
      title: options.title ?? `Notice must be given within ${maxDays} days`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["notice", "timeliness"],
    },
    condition: (ctx) => {
      const event = ctx.subject[eventDateField];
      const notice = ctx.subject[noticeDateField];
      if (typeof event !== "string" || typeof notice !== "string") return false;
      const eventMs = new Date(event).getTime();
      const noticeMs = new Date(notice).getTime();
      if (isNaN(eventMs) || isNaN(noticeMs)) return false;
      const diffDays = (noticeMs - eventMs) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= maxDays;
    },
  });
}

// ── Authorization Norms ──────────────────────────────────────────────

export interface AuthorizationNormOptions {
  id?: string;
  title?: string;
  severity?: NormSeverity;
  citations?: Citation[];
}

/**
 * Requires that an agent action falls within a declared scope.
 * The subject must have an `action` and a `scope` (array of allowed actions).
 */
export function withinScope(
  options: AuthorizationNormOptions & {
    actionField?: string;
    scopeField?: string;
  } = {},
): NormDefinition {
  const actionField = options.actionField ?? "action";
  const scopeField = options.scopeField ?? "scope";
  return defineNorm({
    meta: {
      id: options.id ?? "within-scope",
      title: options.title ?? "Action must fall within authorized scope",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["authorization", "agency"],
    },
    condition: (ctx) => {
      const action = ctx.subject[actionField];
      const scope = ctx.subject[scopeField];
      if (typeof action !== "string" || !Array.isArray(scope)) return false;
      return scope.includes(action);
    },
  });
}

/**
 * Requires explicit delegation from a principal to an agent.
 */
export function delegationRequired(
  options: AuthorizationNormOptions & {
    principalField?: string;
    agentField?: string;
    delegationField?: string;
  } = {},
): NormDefinition {
  const principalField = options.principalField ?? "principal";
  const agentField = options.agentField ?? "agent";
  const delegationField = options.delegationField ?? "delegatedBy";
  return defineNorm({
    meta: {
      id: options.id ?? "delegation-required",
      title: options.title ?? "Agent must have explicit delegation from principal",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["authorization", "delegation"],
    },
    condition: (ctx) => {
      const principal = ctx.subject[principalField];
      const agent = ctx.subject[agentField];
      const delegatedBy = ctx.subject[delegationField];
      return (
        typeof principal === "string" &&
        typeof agent === "string" &&
        delegatedBy === principal
      );
    },
  });
}

// ── Jurisdiction Norms ───────────────────────────────────────────────

export interface JurisdictionNormOptions {
  id?: string;
  title?: string;
  severity?: NormSeverity;
  citations?: Citation[];
}

/**
 * Requires that the subject falls within one of the listed jurisdictions.
 */
export function jurisdictionRequired(
  allowedJurisdictions: string[],
  options: JurisdictionNormOptions & { field?: string } = {},
): NormDefinition {
  const field = options.field ?? "jurisdiction";
  return defineNorm({
    meta: {
      id: options.id ?? "jurisdiction-required",
      title:
        options.title ??
        `Must apply within jurisdiction: ${allowedJurisdictions.join(", ")}`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["jurisdiction"],
    },
    condition: (ctx) => {
      const j = ctx.subject[field];
      return typeof j === "string" && allowedJurisdictions.includes(j);
    },
  });
}

// ── Temporal Norms ───────────────────────────────────────────────────

export interface TemporalNormOptions {
  id?: string;
  title?: string;
  severity?: NormSeverity;
  citations?: Citation[];
}

/**
 * Requires that an action occurred before a deadline.
 */
export function beforeDeadline(
  deadline: string | Date,
  options: TemporalNormOptions & { field?: string } = {},
): NormDefinition {
  const field = options.field ?? "actionDate";
  const deadlineMs = new Date(deadline).getTime();
  return defineNorm({
    meta: {
      id: options.id ?? "before-deadline",
      title: options.title ?? `Action must occur before ${new Date(deadline).toISOString().slice(0, 10)}`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["temporal", "deadline"],
    },
    condition: (ctx) => {
      const d = ctx.subject[field];
      if (typeof d !== "string") return false;
      const actionMs = new Date(d).getTime();
      if (isNaN(actionMs)) return false;
      return actionMs <= deadlineMs;
    },
  });
}

/**
 * Statute of limitations: the action must have occurred within N years
 * of the reference date (defaults to now).
 */
export function withinLimitations(
  years: number,
  options: TemporalNormOptions & {
    field?: string;
    referenceDate?: string | Date;
  } = {},
): NormDefinition {
  const field = options.field ?? "actionDate";
  return defineNorm({
    meta: {
      id: options.id ?? "within-limitations",
      title: options.title ?? `Must be within ${years}-year statute of limitations`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["temporal", "limitations"],
    },
    condition: (ctx) => {
      const d = ctx.subject[field];
      if (typeof d !== "string") return false;
      const actionMs = new Date(d).getTime();
      if (isNaN(actionMs)) return false;
      const ref = options.referenceDate
        ? new Date(options.referenceDate).getTime()
        : Date.now();
      const limitMs = years * 365.25 * 24 * 60 * 60 * 1000;
      return ref - actionMs <= limitMs;
    },
  });
}
