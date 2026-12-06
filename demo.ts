/**
 * NormLex — Unit tests for law
 *
 * A comprehensive demo showing how NormLex encodes legal norms
 * as testable assertions and verifies conformance across domains.
 *
 * Run: pnpm tsx demo.ts
 */

import {
  defineNorm,
  defineSuite,
  checkConformance,
  checkNorm,
} from "@normlex/core";
import {
  noticeRequired,
  timelyNotice,
  withinScope,
  delegationRequired,
  jurisdictionRequired,
  beforeDeadline,
  withinLimitations,
} from "@normlex/stdlib";
import {
  validSignatureRecord,
  signerHasRole,
  signerIsAuthorized,
  allClaimsVerified,
  hasCryptoSignature,
  signerInJurisdiction,
  signedWithin,
} from "@normlex/signlex";
import { formatReport } from "@normlex/report";

// ─────────────────────────────────────────────────────────────────────
// SCENARIO 1: Judicial Output Conformance
//
// A judge reviews an AI-drafted order. The Signature Principle says:
// "Judgment requires a human who can answer for it."
// NormLex verifies the judge actually signed, verified authorities,
// and that all procedural requirements are met.
// ─────────────────────────────────────────────────────────────────────

const judicialSuite = defineSuite({
  id: "judicial-output",
  name: "Judicial Output Conformance",
  description: "Verifies AI-assisted judicial outputs meet legal requirements",
  norms: [
    // ── SignLex integration: real signature verification ──
    validSignatureRecord({
      title: "Output must have a valid SignLex signature record",
      citations: [
        { label: "Signature Principle", source: "A Naturalistic Jurisprudence, Vol I, Ch 3" },
      ],
    }),
    signerHasRole(["Judge", "Magistrate"], {
      title: "Signatory must be a judge or magistrate",
      citations: [{ label: "28 U.S.C. § 453", source: "Judicial Officers" }],
    }),
    signerInJurisdiction(["us-ca", "us-federal"], {
      title: "Signatory must be in a recognized jurisdiction",
    }),
    allClaimsVerified({
      title: "Judge must have verified all cited authorities",
    }),
    signedWithin(24 * 60 * 60 * 1000, { // 24 hours
      title: "Signature must be within 24 hours of issuance",
      severity: "mandatory",
    }),

    // ── Procedural norms from stdlib ──
    noticeRequired({
      title: "All parties must receive notice",
      citations: [{ label: "Due Process Clause", source: "U.S. Const. amend. XIV, § 1" }],
    }),
    jurisdictionRequired(["us-ca", "us-federal"], {
      title: "Matter must fall within court's jurisdiction",
      citations: [{ label: "28 U.S.C. § 1332", source: "Diversity Jurisdiction" }],
    }),

    // ── Custom domain norms ──
    defineNorm({
      meta: {
        id: "reasoning-required",
        title: "Output must include written reasoning",
        severity: "mandatory",
        citations: [{ label: "FRCP Rule 52(a)", source: "Findings of Fact" }],
        tags: ["procedural"],
      },
      condition: (ctx) =>
        typeof ctx.subject.reasoning === "string" &&
        (ctx.subject.reasoning as string).length > 50,
    }),
    defineNorm({
      meta: {
        id: "ai-disclosure",
        title: "AI assistance should be disclosed",
        severity: "advisory",
        tags: ["transparency"],
      },
      condition: (ctx) => ctx.subject.aiDisclosure === true,
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────
// SCENARIO 2: AI Agent Authorization
//
// An AI agent drafts a legal memo. NormLex verifies the agent
// is acting within its delegated scope, in the right jurisdiction,
// and that a human principal authorized the deployment.
// ─────────────────────────────────────────────────────────────────────

const agentSuite = defineSuite({
  id: "agent-authorization",
  name: "AI Agent Authorization",
  description: "Verifies an AI agent is acting within legal authority",
  norms: [
    withinScope({
      title: "Action must fall within deployer's authorized scope",
      citations: [{ label: "Restatement (Third) of Agency § 2.01" }],
    }),
    delegationRequired({
      title: "Agent must have explicit delegation from a principal",
      citations: [{ label: "Restatement (Third) of Agency § 1.01" }],
    }),
    jurisdictionRequired(["us-ca", "us-ny", "us-federal"], {
      title: "Agent must operate within authorized jurisdictions",
    }),
    defineNorm({
      meta: {
        id: "human-oversight",
        title: "Agent output must be subject to human review",
        severity: "mandatory",
        citations: [
          { label: "Signature Principle", source: "A Naturalistic Jurisprudence, Vol I, Ch 3" },
        ],
        tags: ["oversight"],
      },
      condition: (ctx) => ctx.subject.humanReviewRequired === true,
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────
// SCENARIO 3: Contract Formation
//
// An automated negotiation system forms a contract. NormLex verifies
// that all formation requirements are satisfied — notice, timing,
// jurisdiction, and statute of limitations.
// ─────────────────────────────────────────────────────────────────────

const contractSuite = defineSuite({
  id: "contract-formation",
  name: "Contract Formation Conformance",
  description: "Verifies automated contract formation meets legal requirements",
  norms: [
    noticeRequired({
      title: "All parties must receive notice of contract terms",
      citations: [{ label: "UCC § 2-206", source: "Offer and Acceptance" }],
    }),
    timelyNotice(30, {
      title: "Notice must be given within 30 days of the event",
      citations: [{ label: "UCC § 2-607(3)(a)", source: "Notice of Breach" }],
    }),
    jurisdictionRequired(["us-ca", "us-ny", "us-de"], {
      title: "Contract must specify a valid governing jurisdiction",
      citations: [{ label: "Restatement (Second) of Conflict of Laws § 187" }],
    }),
    beforeDeadline("2027-06-30", {
      title: "Filing must occur before statute deadline",
      citations: [{ label: "Cal. Civ. Proc. Code § 337", source: "4-Year Statute" }],
    }),
    withinLimitations(4, {
      title: "Claim must be within 4-year statute of limitations",
      citations: [{ label: "UCC § 2-725", source: "Statute of Limitations" }],
      referenceDate: "2026-12-06",
    }),
    defineNorm({
      meta: {
        id: "consideration",
        title: "Contract must include valid consideration",
        severity: "mandatory",
        citations: [{ label: "Restatement (Second) of Contracts § 71" }],
        tags: ["formation"],
      },
      condition: (ctx) => {
        const c = ctx.subject.consideration;
        return (
          typeof c === "object" &&
          c !== null &&
          typeof (c as Record<string, unknown>).description === "string" &&
          typeof (c as Record<string, unknown>).value === "number" &&
          ((c as Record<string, unknown>).value as number) > 0
        );
      },
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────
// RUN ALL SCENARIOS
// ─────────────────────────────────────────────────────────────────────

async function main() {
  const divider = "━".repeat(60);

  console.log(`
╔══════════════════════════════════════════════════════════════╗
║              NormLex — Unit Tests for Law                   ║
║                                                              ║
║  Encode legal norms as testable assertions.                  ║
║  Verify that systems conform to them.                        ║
╚══════════════════════════════════════════════════════════════╝
`);

  // ── SCENARIO 1A: Valid judicial output ──────────────────────────
  console.log(divider);
  console.log("  SCENARIO 1A: Judicial Output — VALID");
  console.log("  Judge Santos reviews and signs an AI-drafted order.");
  console.log(divider + "\n");

  const validJudicial = await checkConformance(judicialSuite, {
    subject: {
      signatureRecord: {
        id: "sig_santos-2026-1201",
        version: "1.0",
        documentHash: { algorithm: "sha256", value: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
        documentLabel: "Order Granting Summary Judgment — Acme v. Globex",
        signer: {
          id: "judge-santos-ca-001",
          name: "Judge Maria Santos",
          role: "Judge",
          jurisdiction: "us-ca",
        },
        timestamp: new Date().toISOString(),
        verifications: [
          { authorityType: "statute", citation: "Cal. Civ. Code § 1550", verified: true },
          { authorityType: "case", citation: "Pacific Gas & Elec. v. Bear Stearns, 50 Cal.3d 1118", verified: true },
          { authorityType: "regulation", citation: "Cal. Rules of Court, Rule 3.1350", verified: true },
        ],
      },
      parties: [
        { name: "Acme Corp (Plaintiff)", notified: true },
        { name: "Globex Inc (Defendant)", notified: true },
      ],
      jurisdiction: "us-ca",
      reasoning: "The court finds that the undisputed material facts establish defendant's breach of the supply agreement. Plaintiff has demonstrated entitlement to judgment as a matter of law under California Civil Code § 1550.",
      aiDisclosure: true,
    },
  });
  console.log(formatReport(validJudicial, {
    title: "Judicial Output — Acme v. Globex",
    includeTimestamps: true,
  }));

  // ── SCENARIO 1B: Invalid judicial output ───────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 1B: Judicial Output — INVALID");
  console.log("  An AI generates an order with no human sign-off.");
  console.log(divider + "\n");

  const invalidJudicial = await checkConformance(judicialSuite, {
    subject: {
      // No signature record — violates the Signature Principle
      parties: [
        { name: "Acme Corp (Plaintiff)", notified: true },
        { name: "Globex Inc (Defendant)", notified: false }, // Not notified — due process violation
      ],
      jurisdiction: "us-ca",
      reasoning: "Brief.",  // Too short — fails the 50-char requirement
      aiDisclosure: false,  // No disclosure — fails advisory norm
    },
  });
  console.log(formatReport(invalidJudicial, {
    title: "Judicial Output — UNSIGNED (Violation)",
  }));

  // ── SCENARIO 2A: Authorized agent ──────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 2A: AI Agent — AUTHORIZED");
  console.log("  Legal AI drafts a memo within its delegated scope.");
  console.log(divider + "\n");

  const validAgent = await checkConformance(agentSuite, {
    subject: {
      action: "draft-memo",
      scope: ["draft-memo", "summarize-case", "cite-check"],
      principal: "Sarah Chen, General Counsel",
      agent: "LegalAI-v3",
      delegatedBy: "Sarah Chen, General Counsel",
      jurisdiction: "us-ca",
      humanReviewRequired: true,
    },
  });
  console.log(formatReport(validAgent, {
    title: "Agent Authorization — LegalAI-v3",
  }));

  // ── SCENARIO 2B: Unauthorized agent ────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 2B: AI Agent — UNAUTHORIZED");
  console.log("  Agent attempts to file a motion — outside its scope.");
  console.log(divider + "\n");

  const invalidAgent = await checkConformance(agentSuite, {
    subject: {
      action: "file-motion",  // Not in scope!
      scope: ["draft-memo", "summarize-case", "cite-check"],
      principal: "Sarah Chen, General Counsel",
      agent: "LegalAI-v3",
      delegatedBy: "Unknown",  // Delegation mismatch!
      jurisdiction: "us-tx",   // Wrong jurisdiction!
      humanReviewRequired: false, // No human oversight!
    },
  });
  console.log(formatReport(invalidAgent, {
    title: "Agent Authorization — VIOLATION",
  }));

  // ── SCENARIO 3: Contract formation ─────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 3: Automated Contract Formation");
  console.log("  Negotiation bot forms a supply agreement.");
  console.log(divider + "\n");

  const validContract = await checkConformance(contractSuite, {
    subject: {
      parties: [
        { name: "Acme Corp", notified: true },
        { name: "Globex Inc", notified: true },
      ],
      eventDate: "2026-11-01",
      noticeDate: "2026-11-15",
      jurisdiction: "us-de",
      actionDate: "2026-12-01",
      consideration: {
        description: "Supply of 10,000 widgets at $5.00/unit",
        value: 50000,
      },
    },
  });
  console.log(formatReport(validContract, {
    title: "Contract Formation — Acme–Globex Supply Agreement",
  }));

  // ── SCENARIO 4: Tag filtering ──────────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 4: Tag Filtering");
  console.log("  Run only 'transparency' norms from the judicial suite.");
  console.log(divider + "\n");

  const transparencyOnly = await checkConformance(
    judicialSuite,
    {
      subject: {
        signatureRecord: {
          id: "sig_test",
          version: "1.0",
          documentHash: { algorithm: "sha256", value: "abc" },
          signer: { id: "j1", name: "Judge", role: "Judge", jurisdiction: "us-ca" },
          timestamp: new Date().toISOString(),
          verifications: [{ authorityType: "statute", citation: "§ 1", verified: true }],
        },
        parties: [{ name: "P", notified: true }],
        jurisdiction: "us-ca",
        reasoning: "This is a sufficiently long reasoning to pass the 50-character minimum requirement.",
        aiDisclosure: false,  // This one fails
      },
    },
    { tags: ["transparency"] },
  );
  console.log(formatReport(transparencyOnly, {
    title: "Transparency Audit (tag-filtered)",
  }));

  // ── SCENARIO 5: Single norm check ──────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 5: Single Norm Check");
  console.log("  Quick check: is this claim within the statute of limitations?");
  console.log(divider + "\n");

  const limitationsNorm = withinLimitations(4, {
    title: "Claim within 4-year statute of limitations",
    citations: [{ label: "UCC § 2-725" }],
    referenceDate: "2026-12-06",
  });

  const fresh = await checkNorm(limitationsNorm, {
    subject: { actionDate: "2024-06-15" },
  });
  const stale = await checkNorm(limitationsNorm, {
    subject: { actionDate: "2019-01-01" },
  });

  console.log(`  Claim from 2024-06-15: ${fresh.status.toUpperCase()} ${fresh.status === "pass" ? "✓" : "✗"}`);
  console.log(`  Claim from 2019-01-01: ${stale.status.toUpperCase()} ${stale.status === "pass" ? "✓" : "✗"}`);

  // ── SCENARIO 6: JSON report output ─────────────────────────────
  console.log("\n\n" + divider);
  console.log("  SCENARIO 6: Machine-Readable JSON Report");
  console.log("  Same contract check, exported as structured JSON.");
  console.log(divider + "\n");

  console.log(formatReport(validContract, {
    format: "json",
    title: "Acme–Globex Contract Conformance",
    includeTimestamps: true,
  }));

  // ── FINAL SUMMARY ──────────────────────────────────────────────
  console.log("\n\n" + "═".repeat(60));
  console.log("  SUMMARY");
  console.log("═".repeat(60));

  const results = [
    { name: "Judicial (valid)", report: validJudicial },
    { name: "Judicial (invalid)", report: invalidJudicial },
    { name: "Agent (authorized)", report: validAgent },
    { name: "Agent (unauthorized)", report: invalidAgent },
    { name: "Contract formation", report: validContract },
    { name: "Transparency audit", report: transparencyOnly },
  ];

  for (const { name, report } of results) {
    const status = report.passed ? "PASSED ✓" : "FAILED ✗";
    const counts = `${report.counts.pass}/${report.total} norms`;
    console.log(`  ${name.padEnd(25)} ${status.padEnd(12)} (${counts})`);
  }

  const totalNorms = results.reduce((n, r) => n + r.report.total, 0);
  const totalPassed = results.reduce((n, r) => n + r.report.counts.pass, 0);
  console.log(`\n  Total: ${totalPassed}/${totalNorms} norms passed across ${results.length} scenarios`);
  console.log();
}

main().catch(console.error);
