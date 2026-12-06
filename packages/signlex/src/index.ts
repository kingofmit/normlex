/**
 * @module @normlex/signlex
 * Bridge between NormLex and SignLex — verify signature records as legal norms.
 *
 * Uses @signlex/core's real SignatureRecord and verifyRecord() to create
 * NormLex norm definitions that check whether outputs satisfy the
 * Signature Principle: "Judgment requires a human who can answer for it."
 *
 * Part of A Naturalistic Jurisprudence.
 * https://naturalisticjurisprudence.com/projects/normlex
 */

import {
  type NormDefinition,
  type NormSeverity,
  type Citation,
  type NormContext,
  defineNorm,
} from "@normlex/core";

import {
  type SignatureRecord,
  type VerificationResult,
  type SignLexConfig,
  verifyRecord,
} from "@signlex/core";

export const VERSION = "0.1.0";

// Re-export SignLex types consumers will need
export type { SignatureRecord, VerificationResult, SignLexConfig };

// ── Options ──────────────────────────────────────────────────────────

export interface SignLexNormOptions {
  id?: string;
  title?: string;
  severity?: NormSeverity;
  citations?: Citation[];
}

// ── Helpers ──────────────────────────────────────────────────────────

/**
 * Extract a SignatureRecord from NormContext.
 * The record can live at `ctx.subject.signatureRecord` or the subject
 * itself can BE the record (duck-typed by checking for `documentHash`).
 */
function extractRecord(ctx: NormContext): SignatureRecord | null {
  const explicit = ctx.subject.signatureRecord;
  if (explicit && typeof explicit === "object" && "documentHash" in (explicit as object)) {
    return explicit as SignatureRecord;
  }
  if ("documentHash" in ctx.subject && "signer" in ctx.subject) {
    return ctx.subject as unknown as SignatureRecord;
  }
  return null;
}

// ── Norm Factories ───────────────────────────────────────────────────

/**
 * Norm: the subject must have a structurally valid SignLex SignatureRecord.
 * Uses @signlex/core's `verifyRecord()` for real structural verification.
 *
 * ```ts
 * const norm = validSignatureRecord();
 * const result = await checkNorm(norm, {
 *   subject: { signatureRecord: myRecord },
 * });
 * ```
 */
export function validSignatureRecord(
  options: SignLexNormOptions & { config?: SignLexConfig } = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "valid-signature-record",
      title: options.title ?? "Subject must have a valid SignLex signature record",
      severity: options.severity ?? "mandatory",
      citations: options.citations ?? [
        { label: "Signature Principle", source: "A Naturalistic Jurisprudence, Vol I, Ch 3" },
      ],
      tags: ["signature", "signlex", "verification"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record) return false;
      const result: VerificationResult = verifyRecord(record, options.config);
      return result.valid;
    },
  });
}

/**
 * Norm: the signer must hold one of the accepted roles.
 * Checks the `signer.role` field on the SignatureRecord.
 */
export function signerHasRole(
  acceptedRoles: string[],
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "signer-has-role",
      title: options.title ?? `Signer must hold role: ${acceptedRoles.join(", ")}`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["signature", "signlex", "qualification"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record?.signer?.role) return false;
      return acceptedRoles.includes(record.signer.role);
    },
  });
}

/**
 * Norm: the signer must be one of the named authorized individuals.
 * Checks the `signer.name` field on the SignatureRecord.
 */
export function signerIsAuthorized(
  authorizedNames: string[],
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "signer-is-authorized",
      title: options.title ?? "Signer must be an authorized individual",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["signature", "signlex", "authorization"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record?.signer?.name) return false;
      return authorizedNames.includes(record.signer.name);
    },
  });
}

/**
 * Norm: all verification claims on the record must be verified (true).
 * Ensures the signer actually checked every cited authority.
 */
export function allClaimsVerified(
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "all-claims-verified",
      title: options.title ?? "All verification claims must be confirmed by the signer",
      severity: options.severity ?? "mandatory",
      citations: options.citations ?? [
        { label: "Signature Principle", source: "A Naturalistic Jurisprudence, Vol I, Ch 3" },
      ],
      tags: ["signature", "signlex", "verification-claims"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record?.verifications || record.verifications.length === 0) return false;
      return record.verifications.every((v) => v.verified === true);
    },
  });
}

/**
 * Norm: the record must include a cryptographic signature
 * (signature + publicKey fields must be present).
 */
export function hasCryptoSignature(
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "has-crypto-signature",
      title: options.title ?? "Record must include a cryptographic signature",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["signature", "signlex", "crypto"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record) return false;
      return (
        typeof record.signature === "string" &&
        record.signature.length > 0 &&
        typeof record.publicKey === "string" &&
        record.publicKey.length > 0
      );
    },
  });
}

/**
 * Norm: the signer must operate within one of the allowed jurisdictions.
 * Checks `signer.jurisdiction` on the SignatureRecord.
 */
export function signerInJurisdiction(
  allowedJurisdictions: string[],
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "signer-in-jurisdiction",
      title: options.title ?? `Signer must be in jurisdiction: ${allowedJurisdictions.join(", ")}`,
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["signature", "signlex", "jurisdiction"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record?.signer?.jurisdiction) return false;
      return allowedJurisdictions.includes(record.signer.jurisdiction);
    },
  });
}

/**
 * Norm: the signature must have been made within a time window.
 * Checks the `timestamp` field on the SignatureRecord.
 */
export function signedWithin(
  maxAgeMs: number,
  options: SignLexNormOptions = {},
): NormDefinition {
  return defineNorm({
    meta: {
      id: options.id ?? "signed-within",
      title: options.title ?? "Signature must be recent",
      severity: options.severity ?? "mandatory",
      citations: options.citations,
      tags: ["signature", "signlex", "timeliness"],
    },
    condition: (ctx: NormContext) => {
      const record = extractRecord(ctx);
      if (!record?.timestamp) return false;
      const signedMs = new Date(record.timestamp).getTime();
      if (isNaN(signedMs)) return false;
      return Date.now() - signedMs <= maxAgeMs;
    },
  });
}
