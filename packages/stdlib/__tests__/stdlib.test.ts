import { describe, it, expect } from "vitest";
import { checkNorm } from "@normlex/core";
import {
  VERSION,
  noticeRequired,
  timelyNotice,
  withinScope,
  delegationRequired,
  jurisdictionRequired,
  beforeDeadline,
  withinLimitations,
} from "../src/index";

describe("@normlex/stdlib", () => {
  it("exports a version", () => {
    expect(VERSION).toBe("0.1.0");
  });

  describe("noticeRequired", () => {
    const norm = noticeRequired();

    it("passes when all parties are notified", async () => {
      const r = await checkNorm(norm, {
        subject: {
          parties: [
            { name: "Alice", notified: true },
            { name: "Bob", notified: true },
          ],
        },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when any party is not notified", async () => {
      const r = await checkNorm(norm, {
        subject: {
          parties: [
            { name: "Alice", notified: true },
            { name: "Bob", notified: false },
          ],
        },
      });
      expect(r.status).toBe("fail");
    });

    it("fails when parties array is empty", async () => {
      const r = await checkNorm(norm, { subject: { parties: [] } });
      expect(r.status).toBe("fail");
    });
  });

  describe("timelyNotice", () => {
    const norm = timelyNotice(30);

    it("passes when notice is within deadline", async () => {
      const r = await checkNorm(norm, {
        subject: {
          eventDate: "2026-01-01",
          noticeDate: "2026-01-15",
        },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when notice is too late", async () => {
      const r = await checkNorm(norm, {
        subject: {
          eventDate: "2026-01-01",
          noticeDate: "2026-06-01",
        },
      });
      expect(r.status).toBe("fail");
    });

    it("fails with invalid dates", async () => {
      const r = await checkNorm(norm, {
        subject: { eventDate: "not-a-date", noticeDate: "2026-01-01" },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("withinScope", () => {
    const norm = withinScope();

    it("passes when action is in scope", async () => {
      const r = await checkNorm(norm, {
        subject: { action: "read", scope: ["read", "write"] },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when action is out of scope", async () => {
      const r = await checkNorm(norm, {
        subject: { action: "delete", scope: ["read", "write"] },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("delegationRequired", () => {
    const norm = delegationRequired();

    it("passes with valid delegation", async () => {
      const r = await checkNorm(norm, {
        subject: { principal: "CEO", agent: "VP", delegatedBy: "CEO" },
      });
      expect(r.status).toBe("pass");
    });

    it("fails without delegation", async () => {
      const r = await checkNorm(norm, {
        subject: { principal: "CEO", agent: "VP" },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("jurisdictionRequired", () => {
    const norm = jurisdictionRequired(["CA", "NY", "TX"]);

    it("passes with allowed jurisdiction", async () => {
      const r = await checkNorm(norm, {
        subject: { jurisdiction: "CA" },
      });
      expect(r.status).toBe("pass");
    });

    it("fails with disallowed jurisdiction", async () => {
      const r = await checkNorm(norm, {
        subject: { jurisdiction: "FL" },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("beforeDeadline", () => {
    const norm = beforeDeadline("2026-12-31");

    it("passes when action is before deadline", async () => {
      const r = await checkNorm(norm, {
        subject: { actionDate: "2026-06-15" },
      });
      expect(r.status).toBe("pass");
    });

    it("fails when action is after deadline", async () => {
      const r = await checkNorm(norm, {
        subject: { actionDate: "2027-01-01" },
      });
      expect(r.status).toBe("fail");
    });
  });

  describe("withinLimitations", () => {
    const norm = withinLimitations(2, {
      referenceDate: "2026-12-01",
    });

    it("passes within limitations period", async () => {
      const r = await checkNorm(norm, {
        subject: { actionDate: "2025-06-01" },
      });
      expect(r.status).toBe("pass");
    });

    it("fails outside limitations period", async () => {
      const r = await checkNorm(norm, {
        subject: { actionDate: "2020-01-01" },
      });
      expect(r.status).toBe("fail");
    });
  });
});
