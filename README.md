<p align="center">
  <img src=".github/NormLex.png" alt="NormLex" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/org/normlex"><img src="https://img.shields.io/npm/v/@normlex/core?label=npm&color=cb3837" alt="npm" /></a>
  <a href="https://doi.org/10.5281/zenodo.24903461"><img src="https://zenodo.org/badge/DOI/10.5281/zenodo.24903461.svg" alt="DOI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License" /></a>
  <img src="https://img.shields.io/badge/typescript-strict-blue" alt="TypeScript" />
</p>

<p align="center">
  <a href="https://naturalisticjurisprudence.com/projects/normlex">Website</a> &middot;
  <a href="./CONTRIBUTING.md">Contributing</a>
</p>

**Unit tests for law.** Encode legal norms as testable assertions and verify that systems conform to them.

Part of [A Naturalistic Jurisprudence](https://naturalisticjurisprudence.com) by [Ahmed Allem](https://kingallem.com).

## Quick Start

```bash
pnpm install
pnpm build
pnpm test
```

## Example

```typescript
import { defineSuite, checkConformance } from "@normlex/core";
import { noticeRequired } from "@normlex/stdlib";
import { validSignatureRecord, signerHasRole } from "@normlex/signlex";
import { formatReport } from "@normlex/report";

// Define a norm suite for judicial outputs
const suite = defineSuite({
  id: "judicial-output",
  name: "Judicial Output Conformance",
  norms: [
    // Verify via real @signlex/core SignatureRecord
    validSignatureRecord({
      title: "Must have a valid SignLex signature record",
      citations: [{ label: "Signature Principle", source: "Vol I, Ch 3" }],
    }),
    signerHasRole(["Judge", "Magistrate"]),
    noticeRequired({ title: "All parties must receive notice" }),
  ],
});

// Check conformance — subject includes a SignLex SignatureRecord
const report = await checkConformance(suite, {
  subject: {
    signatureRecord: {
      id: "sig_001", version: "1.0",
      documentHash: { algorithm: "sha256", value: "abc123" },
      signer: { id: "j1", name: "Judge Smith", role: "Judge" },
      timestamp: new Date().toISOString(),
      verifications: [{ authorityType: "statute", citation: "UCC § 2-201", verified: true }],
    },
    parties: [
      { name: "Plaintiff", notified: true },
      { name: "Defendant", notified: true },
    ],
  },
});

console.log(formatReport(report));
// ✓ [MANDATORY] Must have a valid SignLex signature record
// ✓ [MANDATORY] Signer must hold role: Judge, Magistrate
// ✓ [MANDATORY] All parties must receive notice
// Result: PASSED
```

## Packages

| Package | Description |
|---------|-------------|
| [`@normlex/core`](./packages/core) | Norm specification language, assertion engine, conformance checker |
| [`@normlex/stdlib`](./packages/stdlib) | Standard library of common legal norm patterns |
| [`@normlex/signlex`](./packages/signlex) | SignLex integration for signature-based norm verification |
| [`@normlex/report`](./packages/report) | Conformance report generation (text, Markdown, JSON) |

## Concepts

- **Norm** — A legal rule encoded as a testable assertion (metadata + condition function)
- **Suite** — A named collection of norms evaluated together
- **Conformance Report** — The result of checking a subject against a suite (pass/fail with citations)
- **Severity** — `mandatory` (must pass), `directory` (default rule), or `advisory` (recommendation)

## Standard Library Norms (`@normlex/stdlib`)

| Category | Factory | Description |
|----------|---------|-------------|
| Notice | `noticeRequired()` | All parties must receive notice |
| Notice | `timelyNotice()` | Notice within N days |
| Authorization | `withinScope()` | Action within authorized scope |
| Authorization | `delegationRequired()` | Explicit delegation from principal |
| Jurisdiction | `jurisdictionRequired()` | Must apply within listed jurisdictions |
| Temporal | `beforeDeadline()` | Action before a date |
| Temporal | `withinLimitations()` | Within statute of limitations |

## SignLex Norms (`@normlex/signlex`)

Bridge to [`@signlex/core`](https://github.com/kingofmit/signlex) — real signature verification.

| Factory | Description |
|---------|-------------|
| `validSignatureRecord()` | Record passes `@signlex/core` structural verification |
| `signerHasRole()` | Signer holds an accepted role (Judge, Magistrate, etc.) |
| `signerIsAuthorized()` | Signer is a named authorized individual |
| `allClaimsVerified()` | All verification claims confirmed by signer |
| `hasCryptoSignature()` | Record includes Ed25519 cryptographic signature |
| `signerInJurisdiction()` | Signer operates in allowed jurisdiction |
| `signedWithin()` | Signature made within a time window |

## Demo

```bash
pnpm tsx demo.ts
```

## Paper

The research paper is in [`paper/paper.md`](./paper/paper.md) (JOSS format).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) &copy; 2026 Ahmed Allem
