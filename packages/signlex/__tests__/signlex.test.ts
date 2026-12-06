import { describe, it, expect } from "vitest";
import { checkNorm } from "@normlex/core";
import type { SignatureRecord } from "@signlex/core";
import {
  VERSION,
  validSignatureRecord,
  signerHasRole,
  signerIsAuthorized,
  allClaimsVerified,
  hasCryptoSignature,
  signerInJurisdiction,
  signedWithin,
} from "../src/index";

/** Build a minimal valid SignatureRecord for testing. */
function makeRecord(overrides: Partial<SignatureRecord> = {}): SignatureRecord {
  return {
    id: "sig_test-001",
    version: "1.0",
    documentHash: { algorithm: "sha256", value: "abc123" },
    signer: {
      id: "judge-001",
      name: "Judge Smith",
      role: "Judge",
      jurisdiction: "us-ca",
    },
    timestamp: new Date().toISOString(),
    verifications: [
      {
        authorityType: "statute",
        citation: "Cal. Civ. Code § 1550",
        verified: true,
      },
    ],
    ...overrides,
  };
}

describe("@normlex/signlex", () => {
  it("exports a version", () => {
    expect(VERSION).toBe("0.1.0");
  });

  describe("validSignatureRecord", () => {
    const norm = validSignatureRecord();

    it("passes with a valid record", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("passes when subject IS the record", async () => {
      const r = await checkNorm(norm, {
        subject: makeRecord() as unknown as Record<string, unknown>,
      });
      expect(r.status).toBe("pass");
    });

    it("fails without a record", async () => {
      const r = await checkNorm(norm, { subject: {} });
      expect(r.status).toBe("fail");
    });

    it("fails with an incomplete record", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            signer: { id: "", name: "", role: "" },
          }),
        },
      });
      expect(r.status).toBe("fail");
    });

    it("has signlex tags", () => {
      expect(norm.meta.tags).toContain("signlex");
      expect(norm.meta.tags).toContain("signature");
    });
  });

  describe("signerHasRole", () => {
    const norm = signerHasRole(["Judge", "Magistrate"]);

    it("passes when signer has accepted role", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("fails with wrong role", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            signer: { id: "c1", name: "Clerk", role: "Clerk" },
          }),
        },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("signerIsAuthorized", () => {
    const norm = signerIsAuthorized(["Judge Smith", "Judge Lee"]);

    it("passes with authorized signer", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("fails with unauthorized signer", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            signer: { id: "x", name: "Unknown", role: "Judge" },
          }),
        },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("allClaimsVerified", () => {
    const norm = allClaimsVerified();

    it("passes when all claims verified", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when a claim is not verified", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            verifications: [
              { authorityType: "statute", citation: "§ 1550", verified: true },
              { authorityType: "case", citation: "Doe v. Roe", verified: false },
            ],
          }),
        },
      });
      expect(r.status).toBe("fail");
    });

    it("fails with no verifications", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord({ verifications: [] }) },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("hasCryptoSignature", () => {
    const norm = hasCryptoSignature();

    it("passes with crypto fields present", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            signature: "deadbeef",
            publicKey: "cafebabe",
          }),
        },
      });
      expect(r.status).toBe("pass");
    });

    it("fails without crypto fields", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("signerInJurisdiction", () => {
    const norm = signerInJurisdiction(["us-ca", "us-ny"]);

    it("passes when signer is in allowed jurisdiction", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when signer is in different jurisdiction", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            signer: { id: "j2", name: "Judge", role: "Judge", jurisdiction: "us-tx" },
          }),
        },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("signedWithin", () => {
    const oneHour = 60 * 60 * 1000;
    const norm = signedWithin(oneHour);

    it("passes with recent signature", async () => {
      const r = await checkNorm(norm, {
        subject: { signatureRecord: makeRecord() },
      });
      expect(r.status).toBe("pass");
    });

    it("fails with old signature", async () => {
      const r = await checkNorm(norm, {
        subject: {
          signatureRecord: makeRecord({
            timestamp: "2020-01-01T00:00:00Z",
          }),
        },
      });
      expect(r.status).toBe("fail");
    });
  });
});
