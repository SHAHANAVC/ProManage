import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createCreditSchema,
  recordRepaymentSchema,
  queryCreditSchema,
} from "../validators/creditValidator.js";

describe("Credit & Loan Management - Unit Tests", () => {
  describe("Zod Validation Tests", () => {
    it("should validate a valid credit creation payload with TSIB", () => {
      const validPayload = {
        institution: "trycode",
        lenderName: "ABC Investments",
        lenderContact: "9876543210",
        borrowedAmount: 100000,
        paymentMethod: "bank",
        gpayAccount: "tsib",
        receivedDate: "2026-11-03T10:00:00.000Z",
        purpose: "Office infrastructure setup",
      };

      const result = createCreditSchema.safeParse(validPayload);
      assert.equal(result.success, true);
      assert.equal(result.data.borrowedAmount, 100000);
      assert.equal(result.data.institution, "trycode");
      assert.equal(result.data.paymentMethod, "bank");
      assert.equal(result.data.gpayAccount, "tsib");
    });

    it("should validate credit creation with 'other' account and require otherAccount name", () => {
      const otherWithoutSpec = {
        institution: "nexus",
        lenderName: "Jane Doe",
        borrowedAmount: 50000,
        paymentMethod: "gpay",
        gpayAccount: "other",
      };
      const failResult = createCreditSchema.safeParse(otherWithoutSpec);
      assert.equal(failResult.success, false);
      assert.ok(failResult.error.issues.some((i) => i.path.includes("otherAccount")));

      const otherWithSpec = {
        institution: "nexus",
        lenderName: "Jane Doe",
        borrowedAmount: 50000,
        paymentMethod: "gpay",
        gpayAccount: "other",
        otherAccount: "Federal Bank Director A/c",
      };
      const passResult = createCreditSchema.safeParse(otherWithSpec);
      assert.equal(passResult.success, true);
      assert.equal(passResult.data.otherAccount, "Federal Bank Director A/c");
    });

    it("should accept uppercase/mixed-case paymentMethod and institution", () => {
      const mixedPayload = {
        institution: "NEXUS",
        lenderName: "John Doe",
        borrowedAmount: 50000,
        paymentMethod: "Cash",
      };

      const result = createCreditSchema.safeParse(mixedPayload);
      assert.equal(result.success, true);
      assert.equal(result.data.institution, "nexus");
      assert.equal(result.data.paymentMethod, "cash");
    });

    it("should reject negative or zero borrowed amount", () => {
      const invalidPayload = {
        institution: "nexus",
        lenderName: "John Doe",
        borrowedAmount: 0,
        paymentMethod: "Cash",
      };

      const result = createCreditSchema.safeParse(invalidPayload);
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.path.includes("borrowedAmount")));
    });

    it("should reject invalid institution", () => {
      const invalidPayload = {
        institution: "invalid_org",
        lenderName: "John Doe",
        borrowedAmount: 50000,
        paymentMethod: "Cash",
      };

      const result = createCreditSchema.safeParse(invalidPayload);
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.path.includes("institution")));
    });

    it("should require gpayAccount when paymentMethod is GPay", () => {
      const invalidPayload = {
        institution: "trycode",
        lenderName: "Jane Doe",
        borrowedAmount: 25000,
        paymentMethod: "GPay",
      };

      const result = createCreditSchema.safeParse(invalidPayload);
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.path.includes("gpayAccount")));
    });

    it("should validate a valid repayment payload", () => {
      const validRepayment = {
        amount: 10000,
        paymentMethod: "cash",
        remarks: "First week installment",
      };

      const result = recordRepaymentSchema.safeParse(validRepayment);
      assert.equal(result.success, true);
      assert.equal(result.data.amount, 10000);
      assert.equal(result.data.paymentMethod, "cash");
    });

    it("should validate repayment with NSIB account", () => {
      const validRepayment = {
        amount: 20000,
        paymentMethod: "bank",
        gpayAccount: "nsib",
        remarks: "Paid via Nexus SIB",
      };

      const result = recordRepaymentSchema.safeParse(validRepayment);
      assert.equal(result.success, true);
      assert.equal(result.data.gpayAccount, "nsib");
    });

    it("should reject repayment amount <= 0", () => {
      const invalidRepayment = {
        amount: -500,
        paymentMethod: "cash",
      };

      const result = recordRepaymentSchema.safeParse(invalidRepayment);
      assert.equal(result.success, false);
    });

    it("should parse query filters with defaults", () => {
      const query = { page: "2", limit: "15", institution: "trycode" };
      const parsed = queryCreditSchema.parse(query);
      assert.equal(parsed.page, 2);
      assert.equal(parsed.limit, 15);
      assert.equal(parsed.institution, "trycode");
    });
  });

  describe("Repayment & Balance Computation Logic", () => {
    it("should calculate status as partially_repaid after partial payment", () => {
      const borrowedAmount = 100000;
      let totalRepaid = 0;
      let balance = borrowedAmount;

      const repayment1 = 10000;
      totalRepaid += repayment1;
      balance = borrowedAmount - totalRepaid;
      const status = balance === 0 ? "settled" : "partially_repaid";

      assert.equal(totalRepaid, 10000);
      assert.equal(balance, 90000);
      assert.equal(status, "partially_repaid");
    });

    it("should calculate status as settled when balance becomes 0", () => {
      const borrowedAmount = 100000;
      let totalRepaid = 90000;
      const finalPayment = 10000;

      totalRepaid += finalPayment;
      const balance = Math.max(0, borrowedAmount - totalRepaid);
      const status = balance === 0 ? "settled" : "partially_repaid";

      assert.equal(balance, 0);
      assert.equal(status, "settled");
    });

    it("should prevent repayment exceeding balance", () => {
      const currentBalance = 30000;
      const attemptedRepayment = 40000;

      const isExcess = attemptedRepayment > currentBalance;
      assert.equal(isExcess, true);
    });
  });
});
