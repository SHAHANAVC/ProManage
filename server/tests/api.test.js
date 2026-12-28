import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../index.js";
import mongoose from "mongoose";
import { escapeRegex } from "../utils/sanitize.js";
import { calculateClientExpectedTotal } from "../services/paymentService.js";
import { createTransferSchema } from "../validators/transferValidator.js";
import { createRefundSchema } from "../validators/refundValidator.js";
import Task from "../models/Task.js";
import Payment from "../models/Payment.js";
import Staff from "../models/staff.js";
import Notification from "../models/Notification.js";
import { updatePayment } from "../controllers/paymentController.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as xlsxModule from "xlsx";
import { authorize } from "../middleware/authMiddleware.js";
import {
  BACKUP_COLLECTIONS,
  buildExcelBackupBuffer,
  formatISTBackupTimestamp,
  generateJsonBackupPayload,
  getBackupSummary,
} from "../services/backupService.js";
import {
  runWeeklyExcelBackup,
  sendWeeklyBackupEmailIfConfigured,
} from "../scripts/weeklyExcelBackup.js";
import { createTask, deleteTask, editTaskProgressUpdate } from "../controllers/taskController.js";
import { ROBOTS_CONFIG, generateRobotsTxt } from "../routes/robots.js";

describe("ProManage API System & Security Integration Tests", () => {
  after(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  describe("1. Core Health & System Endpoints", () => {
    it("GET / should return API status 200 and running message", async () => {
      const res = await request(app).get("/");
      assert.equal(res.statusCode, 200);
      assert.equal(res.text, "API is running...");
    });

    it("404 Error Handler handles unknown routes with formatted JSON", async () => {
      const res = await request(app).get("/api/unknown-endpoint-xyz");
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.success, false);
      assert.ok(res.body.message.includes("Not Found"));
    });

    it("GET /robots.txt returns plain text crawler directives disallowing the domain", async () => {
      const res = await request(app).get("/robots.txt");
      assert.equal(res.statusCode, 200);
      assert.ok(res.headers["content-type"].includes("text/plain"));
      assert.ok(res.text.includes("User-agent: *"));
      assert.ok(res.text.includes("Disallow: /"));
      assert.ok(res.text.includes("Host: trynx.trycodeinnovations.com"));
    });

    it("generateRobotsTxt formats crawler rules correctly to disallow the domain", () => {
      const plain = generateRobotsTxt();
      assert.ok(plain.includes("User-agent: *"));
      assert.ok(plain.includes("Disallow: /"));
      assert.ok(plain.includes("Host: trynx.trycodeinnovations.com"));
    });
  });

  describe("2. Authentication & Validation Guards", () => {
    it("POST /api/auth/login rejects empty payload with 400 validation error", async () => {
      const res = await request(app).post("/api/auth/login").send({});
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
      assert.ok(res.body.errors || res.body.message);
    });

    it("POST /api/auth/forgot-password validates email format", async () => {
      const res = await request(app).post("/api/auth/forgot-password").send({ email: "invalid-email" });
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
    });

    it("POST /api/auth/verify-otp requires 6-digit OTP code", async () => {
      const res = await request(app).post("/api/auth/verify-otp").send({ email: "user@nexus.com", otp: "12" });
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
    });
  });

  describe("3. Unauthenticated Mutation & Route Security Guards", () => {
    it("POST /api/staff/register blocks unauthenticated requests with 401", async () => {
      const res = await request(app).post("/api/staff/register").send({ name: "Hacker" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/staff/all blocks unauthenticated requests with 401", async () => {
      const res = await request(app).get("/api/staff/all");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("PUT /api/staff/:id/role blocks unauthenticated role escalation with 401", async () => {
      const res = await request(app).put("/api/staff/650000000000000000000001/role").send({ role: "admin" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/staff/:id blocks unauthenticated staff deletion with 401", async () => {
      const res = await request(app).delete("/api/staff/650000000000000000000001");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("PUT /api/staff/:id/change-password blocks unauthenticated password change with 401", async () => {
      const res = await request(app).put("/api/staff/650000000000000000000001/change-password").send({
        currentPassword: "123",
        newPassword: "456",
      });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/payment blocks unauthenticated payment entry with 401", async () => {
      const res = await request(app).post("/api/payment").send({ id: "TRY26001", paidAmount: 500 });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("PUT /api/payment/:id blocks unauthenticated payment update with 401", async () => {
      const res = await request(app)
        .put("/api/payment/66d56f000000000000000000")
        .send({ paidAmount: 500, paymentMethod: "cash", editReason: "Correction" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/payment/:id blocks unauthenticated payment deletion with 401", async () => {
      const res = await request(app).delete("/api/payment/66d56f000000000000000000");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/backup/summary blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/backup/summary");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/backup/download blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/backup/download");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/backup/download-excel blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/backup/download-excel");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/registrations/:id blocks unauthenticated student deletion with 401", async () => {
      const res = await request(app).delete("/api/registrations/650000000000000000000001");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/certificates/generate blocks unauthenticated certificate generation with 401", async () => {
      const res = await request(app).post("/api/certificates/generate").send({ formId: "TRY26001" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/certificates/bulk-record blocks unauthenticated bulk certificate generation with 401", async () => {
      const res = await request(app).post("/api/certificates/bulk-record").send({ certificates: [] });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/certificates/history blocks unauthenticated history access with 401", async () => {
      const res = await request(app).get("/api/certificates/history");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/certificates/verify/:certificateId returns 404 for non-existent certificate", async () => {
      const res = await request(app).get("/api/certificates/verify/NON-EXISTENT-CERT-ID");
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.success, false);
    });

    it("GET /api/expenses blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/expenses");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/expenses blocks unauthenticated expense creation with 401", async () => {
      const res = await request(app)
        .post("/api/expenses")
        .send({ category: "Rent", amount: 5000, company: "trycode" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("PUT /api/expenses/:id blocks unauthenticated expense update with 401", async () => {
      const res = await request(app)
        .put("/api/expenses/66d56f000000000000000000")
        .send({ amount: 6000 });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/expenses/:id blocks unauthenticated expense deletion with 401", async () => {
      const res = await request(app)
        .delete("/api/expenses/66d56f000000000000000000");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/expenses/financial-overview blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/expenses/financial-overview");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/transfers blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/transfers");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/transfers blocks unauthenticated transfer creation with 401", async () => {
      const res = await request(app)
        .post("/api/transfers")
        .send({ fromAccount: "cash", toAccount: "nsib", amount: 1000, institution: "nexus" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/transfers/:id blocks unauthenticated transfer deletion with 401", async () => {
      const res = await request(app)
        .delete("/api/transfers/66d56f000000000000000000");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("GET /api/refunds blocks unauthenticated access with 401", async () => {
      const res = await request(app).get("/api/refunds");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("POST /api/refunds blocks unauthenticated refund creation with 401", async () => {
      const res = await request(app)
        .post("/api/refunds")
        .send({ paymentId: "66d56f000000000000000000", refundAmount: 1000, paymentMethod: "cash", reason: "Cancelled" });
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("DELETE /api/refunds/:id blocks unauthenticated refund deletion with 401", async () => {
      const res = await request(app)
        .delete("/api/refunds/66d56f000000000000000000");
      assert.equal(res.statusCode, 401);
      assert.ok(res.body.message.includes("Not authorized"));
    });

    it("PUT /api/tasks/:id/update blocks unauthenticated task update with 401", async () => {
      const res = await request(app)
        .put("/api/tasks/66d56f000000000000000000/update")
        .send({ message: "Task update" });
      assert.equal(res.statusCode, 401);
    });

    it("PUT /api/tasks/:id/update/:updateId blocks unauthenticated task update edit with 401", async () => {
      const res = await request(app)
        .put("/api/tasks/66d56f000000000000000000/update/66d56f000000000000000001")
        .send({ message: "Edited message" });
      assert.equal(res.statusCode, 401);
    });
  });

  describe("4. Utility & Regex Sanitization Engine", () => {
    it("escapeRegex correctly sanitizes dangerous regex metacharacters", () => {
      const unsafe = ".*+?^${}()|[]\\";
      const safe = escapeRegex(unsafe);
      assert.equal(safe, "\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\");
    });

    it("escapeRegex safely handles non-string and empty values", () => {
      assert.equal(escapeRegex(""), "");
      assert.equal(escapeRegex(null), "");
      assert.equal(escapeRegex(undefined), "");
    });
  });

  describe("5. Client Smart Rate-History Billing Engine", () => {
    it("returns projectCost for one_time billing clients", () => {
      const client = {
        billingType: "one_time",
        projectCost: 45000
      };
      assert.equal(calculateClientExpectedTotal(client), 45000);
    });

    it("calculates standard monthly fee without rate changes", () => {
      const client = {
        billingType: "monthly",
        monthlyAmount: 4000,
        joiningDate: new Date("2026-01-01"),
        status: "In Progress"
      };
      // As of March 2026 (Jan, Feb, Mar = 3 months)
      const asOf = new Date("2026-03-15");
      const total = calculateClientExpectedTotal(client, asOf);
      assert.equal(total, 12000); // 3 * 4000
    });

    it("accurately handles rate revision from ₹4,000 to ₹8,000 across billing cycles", () => {
      const client = {
        billingType: "monthly",
        monthlyAmount: 8000,
        joiningDate: new Date("2026-01-01"),
        status: "In Progress",
        rateHistory: [
          {
            amount: 4000,
            effectiveFrom: new Date("2026-01-01"),
            changedAt: new Date("2026-01-01")
          },
          {
            amount: 8000,
            effectiveFrom: new Date("2026-02-01"),
            changedAt: new Date("2026-02-01")
          }
        ]
      };
      // As of March 2026 (Jan: 4000, Feb: 8000, Mar: 8000 = 20,000)
      const asOf = new Date("2026-03-15");
      const total = calculateClientExpectedTotal(client, asOf);
      assert.equal(total, 20000);
    });
  });

  describe("6. Account Transfer Validation Engine", () => {
    it("rejects transfer when fromAccount and toAccount are identical", () => {
      const result = createTransferSchema.safeParse({
        fromAccount: "cash",
        toAccount: "cash",
        amount: 5000,
        institution: "trycode",
      });
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.message.includes("cannot be the same")));
    });

    it("rejects transfer with zero or negative amount", () => {
      const result = createTransferSchema.safeParse({
        fromAccount: "cash",
        toAccount: "nsib",
        amount: 0,
        institution: "nexus",
      });
      assert.equal(result.success, false);
    });

    it("successfully validates legitimate cash-to-bank transfer", () => {
      const result = createTransferSchema.safeParse({
        fromAccount: "cash",
        toAccount: "nsib",
        amount: 8000,
        institution: "nexus",
        remarks: "Deposited daily cash collection",
      });
      assert.equal(result.success, true);
      assert.equal(result.data.amount, 8000);
      assert.equal(result.data.fromAccount, "cash");
      assert.equal(result.data.toAccount, "nsib");
    });
  });

  describe("7. Refund Validation Engine", () => {
    it("rejects refund with zero or negative amount", () => {
      const result = createRefundSchema.safeParse({
        paymentId: "66d56f000000000000000000",
        refundAmount: 0,
        paymentMethod: "cash",
        reason: "Discontinued course",
      });
      assert.equal(result.success, false);
    });

    it("rejects refund with missing or too short reason", () => {
      const result = createRefundSchema.safeParse({
        paymentId: "66d56f000000000000000000",
        refundAmount: 1500,
        paymentMethod: "cash",
        reason: "no",
      });
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.message.includes("at least 3 characters")));
    });

    it("rejects refund with gpay account 'other' without specifying otherAccount", () => {
      const result = createRefundSchema.safeParse({
        paymentId: "66d56f000000000000000000",
        refundAmount: 2000,
        paymentMethod: "gpay",
        gpayAccount: "other",
        otherAccount: "   ",
        reason: "Duplicate payment refunded",
      });
      assert.equal(result.success, false);
      assert.ok(result.error.issues.some((i) => i.path.includes("otherAccount")));
    });

    it("successfully validates legitimate cash refund payload", () => {
      const result = createRefundSchema.safeParse({
        paymentId: "66d56f000000000000000000",
        refundAmount: 2500,
        paymentMethod: "cash",
        reason: "Student discontinued due to medical reasons",
        remarks: "Approved by Admin",
      });
      assert.equal(result.success, true);
      assert.equal(result.data.refundAmount, 2500);
      assert.equal(result.data.paymentMethod, "cash");
    });
  });

  describe("8. Payment Edit Role Authorization, Mandatory Remark & Audit History Engine", () => {
    const createMockRes = () => {
      let status = 0;
      let jsonResponse = {};
      const res = {
        status: (code) => {
          status = code;
          return {
            json: (data) => {
              jsonResponse = data;
              return data;
            },
          };
        },
      };
      return { res, getStatus: () => status, getJson: () => jsonResponse };
    };

    const createMockPayment = (onSave = () => {}) => ({
      _id: "pay123",
      category: "third_party",
      institution: "trycode",
      formId: "",
      groupNo: "",
      clientId: null,
      memberName: "Sponsor Co",
      memberEmail: "9876543210",
      paidAmount: 5000,
      paymentMethod: "cash",
      gpayAccount: "",
      otherAccount: "",
      discount: 0,
      discountReason: "",
      remarks: "Initial entry",
      paymentDate: new Date("2026-11-20T10:00:00.000Z"),
      editHistory: [],
      toObject() {
        return {
          _id: this._id,
          category: this.category,
          institution: this.institution,
          formId: this.formId,
          groupNo: this.groupNo,
          clientId: this.clientId,
          memberName: this.memberName,
          memberEmail: this.memberEmail,
          paidAmount: this.paidAmount,
          paymentMethod: this.paymentMethod,
          gpayAccount: this.gpayAccount,
          otherAccount: this.otherAccount,
          discount: this.discount,
          discountReason: this.discountReason,
          remarks: this.remarks,
          paymentDate: this.paymentDate,
        };
      },
      async save() {
        onSave();
      },
    });

    it("rejects non-admin roles (staff, administrative, teamlead) with 403", async () => {
      for (const role of ["staff", "administrative", "teamlead"]) {
        const req = {
          params: { id: "pay1" },
          body: { paidAmount: 5000, paymentMethod: "cash", editReason: "Wrong amount" },
          user: { _id: "u1", role, name: "User", email: "user@test.com" },
        };
        const { res, getStatus, getJson } = createMockRes();
        await updatePayment(req, res);
        assert.equal(getStatus(), 403);
        assert.ok(getJson().message.includes("Only Super Admin and Admin"));
      }
    });

    it("rejects admin edit when mandatory editReason / remark is missing or too short with 400", async () => {
      for (const badReason of ["", "  ", "ab", undefined]) {
        const req = {
          params: { id: "pay1" },
          body: { paidAmount: 5000, paymentMethod: "cash", editReason: badReason },
          user: { _id: "admin1", role: "admin", name: "Admin User", email: "admin@test.com" },
        };
        const { res, getStatus, getJson } = createMockRes();
        await updatePayment(req, res);
        assert.equal(getStatus(), 400);
        assert.ok(getJson().message.includes("Edit remark / reason is mandatory"));
      }
    });

    it("allows admin to edit payment when mandatory editReason is provided and logs editor details, role, reason, and changes", async () => {
      const originalFindById = Payment.findById;
      const originalStaffFind = Staff.find;
      const originalNotifCreate = Notification.create;

      try {
        let saved = false;
        const sentNotifications = [];
        const mockPayment = createMockPayment(() => {
          saved = true;
        });

        Payment.findById = async () => mockPayment;
        Staff.find = () => ({ select: async () => [{ _id: "sa1", email: "sa@test.com" }] });
        Notification.create = async (doc) => {
          sentNotifications.push(doc);
          return doc;
        };

        const req = {
          params: { id: "pay123" },
          body: {
            paidAmount: 7500,
            paymentMethod: "cash",
            remarks: "Updated amount per receipt",
            editReason: "Corrected typo from 5000 to 7500",
            category: "third_party",
            institution: "trycode",
            paymentDate: "2026-11-20",
          },
          user: {
            _id: "admin_obj_1",
            id: "admin_obj_1",
            role: "admin",
            name: "ADITH ADMIN",
            email: "adith@trycode.com",
          },
        };
        const { res, getStatus, getJson } = createMockRes();
        await updatePayment(req, res);

        assert.equal(getStatus(), 200);
        assert.equal(getJson().success, true);
        assert.equal(saved, true);
        assert.equal(mockPayment.paidAmount, 7500);
        assert.equal(mockPayment.editHistory.length, 1);

        const entry = mockPayment.editHistory[0];
        assert.equal(entry.editedBy, "admin_obj_1");
        assert.equal(entry.editedByName, "ADITH ADMIN");
        assert.equal(entry.editedByEmail, "adith@trycode.com");
        assert.equal(entry.editedByRole, "admin");
        assert.equal(entry.reason, "Corrected typo from 5000 to 7500");
        assert.equal(entry.changes.paidAmount.from, 5000);
        assert.equal(entry.changes.paidAmount.to, 7500);

        assert.equal(sentNotifications.length, 1);
        assert.ok(sentNotifications[0].message.includes("ADITH ADMIN"));
        assert.ok(sentNotifications[0].message.includes("Corrected typo from 5000 to 7500"));
      } finally {
        Payment.findById = originalFindById;
        Staff.find = originalStaffFind;
        Notification.create = originalNotifCreate;
      }
    });

    it("rejects edit when no fields were actually modified with 400", async () => {
      const originalFindById = Payment.findById;
      try {
        const mockPayment = createMockPayment();
        Payment.findById = async () => mockPayment;

        const req = {
          params: { id: "pay123" },
          body: {
            paidAmount: 5000,
            paymentMethod: "cash",
            remarks: "Initial entry",
            editReason: "Testing no-op update",
            category: "third_party",
            institution: "trycode",
            paymentDate: "2026-11-20",
          },
          user: { _id: "admin1", role: "admin", name: "Admin", email: "admin@test.com" },
        };
        const { res, getStatus, getJson } = createMockRes();
        await updatePayment(req, res);

        assert.equal(getStatus(), 400);
        assert.ok(getJson().message.includes("No changes were made"));
      } finally {
        Payment.findById = originalFindById;
      }
    });
  });

  describe("9. SuperAdmin Database Backup Engine", () => {
    it("restricts backup access strictly to superAdmin via authorize middleware", () => {
      const guard = authorize("superAdmin", "superadmin");
      for (const role of ["admin", "staff", "teamlead", "administrative"]) {
        let status = 0;
        let calledNext = false;
        const req = { user: { role } };
        const res = {
          status: (code) => {
            status = code;
            return { json: () => {} };
          },
        };
        guard(req, res, () => {
          calledNext = true;
        });
        assert.equal(status, 403);
        assert.equal(calledNext, false);
      }

      let superAdminAllowed = false;
      guard({ user: { role: "superAdmin" } }, {}, () => {
        superAdminAllowed = true;
      });
      assert.equal(superAdminAllowed, true);
    });

    it("formats IST backup filename timestamps consistently", () => {
      const stamp = formatISTBackupTimestamp(new Date("2026-12-16T08:15:00.000Z"));
      assert.equal(stamp, "2026-12-16_13-45-IST");
    });

    it("exports all business collections with metadata while excluding sensitive credentials", async () => {
      const originals = BACKUP_COLLECTIONS.map(({ model }) => ({
        model,
        countDocuments: model.countDocuments,
        find: model.find,
      }));

      try {
        for (const { key, model } of BACKUP_COLLECTIONS) {
          model.countDocuments = async () => (key === "students" ? 2 : 1);
          model.find = () => ({
            select: () => ({
              lean: async () => [{ _id: `${key}_1`, name: `Sample ${key}` }],
            }),
            lean: async () =>
              key === "students"
                ? [{ _id: "stu_1" }, { _id: "stu_2" }]
                : [{ _id: `${key}_1` }],
          });
        }

        const summary = await getBackupSummary();
        assert.equal(summary.collections.length, BACKUP_COLLECTIONS.length);
        assert.equal(summary.totalDocuments, BACKUP_COLLECTIONS.length + 1);

        const payload = await generateJsonBackupPayload({ exportedBy: "SUPER ADMIN" });
        assert.equal(payload.metadata.app, "ProManage");
        assert.equal(payload.metadata.exportedBy, "SUPER ADMIN");
        assert.equal(payload.metadata.totalDocuments, BACKUP_COLLECTIONS.length + 1);
        assert.equal(payload.collections.students.length, 2);
        assert.equal(payload.collections.staff[0].password, undefined);
      } finally {
        for (const orig of originals) {
          orig.model.countDocuments = orig.countDocuments;
          orig.model.find = orig.find;
        }
      }
    });

    it("buildExcelBackupBuffer creates Overview and collection sheets while serializing ObjectIds, Dates, and nested arrays cleanly", () => {
      const XLSX = xlsxModule.read ? xlsxModule : xlsxModule.default;
      const sampleObjectId = new mongoose.Types.ObjectId("65f123456789abcdef012345");
      const sampleDate = new Date("2026-12-26T05:30:00.000Z");

      const payload = {
        metadata: {
          app: "ProManage",
          format: "promanage-json-backup-v1",
          exportedAtIST: "2026-12-26_11-00-IST",
          exportedBy: "SuperAdmin",
          totalDocuments: 2,
          collectionCounts: {
            students: 1,
            tasks: 1,
          },
        },
        collections: {
          students: [
            {
              _id: sampleObjectId,
              __v: 0,
              name: "Rohan",
              totalFees: 20000,
              createdAt: sampleDate,
              rateHistory: [{ rate: 20000, effectiveFrom: sampleDate }],
            },
          ],
          tasks: [
            {
              _id: "t_1",
              title: "Verify Excel",
              tags: ["urgent", "backup"],
            },
          ],
          payments: [],
        },
      };

      const buffer = buildExcelBackupBuffer(payload);
      assert.ok(Buffer.isBuffer(buffer));

      const workbook = XLSX.read(buffer, { type: "buffer" });
      assert.equal(workbook.SheetNames[0], "Overview");
      assert.ok(workbook.SheetNames.includes("Students"));
      assert.ok(workbook.SheetNames.includes("Payments"));
      assert.equal(workbook.SheetNames.length, BACKUP_COLLECTIONS.length + 1);

      const studentsRows = XLSX.utils.sheet_to_json(workbook.Sheets.Students);
      assert.equal(studentsRows.length, 1);
      assert.equal(studentsRows[0]._id, "65f123456789abcdef012345");
      assert.equal(studentsRows[0].__v, undefined);
      assert.equal(studentsRows[0].totalFees, 20000);
      assert.ok(String(studentsRows[0].createdAt).includes("26/12/2026"));
      assert.ok(String(studentsRows[0].rateHistory).includes("20000"));

      const tasksRows = XLSX.utils.sheet_to_json(workbook.Sheets.Tasks);
      assert.equal(tasksRows[0].tags, "urgent, backup");

      const paymentsRows = XLSX.utils.sheet_to_json(workbook.Sheets.Payments);
      assert.equal(paymentsRows[0].Status, "No records found in this collection");
    });

    it("runWeeklyExcelBackup exports weekly .xlsx file and skips email cleanly when SMTP secrets are unset", async () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "promanage-weekly-backup-"));
      let connectedUri = null;
      let disconnected = false;

      try {
        const result = await runWeeklyExcelBackup({
          env: {
            MONGO_URI: "mongodb://localhost:27017/testdb",
            BACKUP_OUTPUT_DIR: tempDir,
          },
          db: {
            connect: async (uri) => {
              connectedUri = uri;
            },
            disconnect: async () => {
              disconnected = true;
            },
          },
          createExcelPayload: async () => ({
            buffer: Buffer.from("fake-xlsx-content"),
            metadata: {
              exportedAtIST: "2026-12-27_00-30-IST",
              totalDocuments: 42,
            },
          }),
        });

        assert.equal(connectedUri, "mongodb://localhost:27017/testdb");
        assert.equal(disconnected, true);
        assert.equal(result.filename, "promanage-weekly-backup-2026-12-27_00-30-IST.xlsx");
        assert.equal(fs.existsSync(result.filePath), true);
        assert.equal(result.emailResult.sent, false);
        assert.equal(result.emailResult.skipped, true);
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it("sendWeeklyBackupEmailIfConfigured emails weekly workbook when SMTP and recipient secrets exist", async () => {
      let sentMail = null;
      const result = await sendWeeklyBackupEmailIfConfigured({
        filePath: "/tmp/test.xlsx",
        filename: "promanage-weekly-backup-2026-12-27_00-30-IST.xlsx",
        metadata: {
          exportedAtIST: "2026-12-27_00-30-IST",
          totalDocuments: 526,
        },
        env: {
          EMAIL_USER: "sender@example.com",
          EMAIL_PASS: "app-password",
          BACKUP_EMAIL_TO: "client@example.com",
          SMTP_HOST: "smtp.gmail.com",
          SMTP_PORT: "587",
        },
        createTransport: () => ({
          sendMail: async (mail) => {
            sentMail = mail;
          },
        }),
      });

      assert.equal(result.sent, true);
      assert.equal(result.skipped, false);
      assert.equal(sentMail.to, "client@example.com");
      assert.ok(sentMail.subject.includes("2026-12-27_00-30-IST"));
      assert.equal(sentMail.attachments[0].filename, "promanage-weekly-backup-2026-12-27_00-30-IST.xlsx");
    });
  });

  describe("10. Task Progress Updates & 24-Hour Edit Window Engine", () => {
    it("rejects edit when message is empty or whitespace", async () => {
      const req = {
        params: { id: "task1", updateId: "up1" },
        body: { message: "   " },
        user: { _id: "user1", role: "staff" },
      };
      let status = 0;
      let jsonResponse = {};
      const res = {
        status: (code) => {
          status = code;
          return {
            json: (data) => {
              jsonResponse = data;
              return data;
            },
          };
        },
      };

      await editTaskProgressUpdate(req, res);
      assert.equal(status, 400);
      assert.ok(jsonResponse.message.includes("cannot be empty"));
    });

    it("rejects edit when user is not the author and not superAdmin", async () => {
      const originalFindById = Task.findById;
      try {
        const mockTask = {
          _id: "task1",
          assignedTo: "author123",
          progressUpdates: [
            {
              _id: { toString: () => "up1" },
              updatedBy: "author123",
              message: "Original message",
              date: new Date(),
              status: "Ongoing",
            },
          ],
        };
        Task.findById = async () => mockTask;

        const req = {
          params: { id: "task1", updateId: "up1" },
          body: { message: "Unauthorized edit" },
          user: { _id: "otherUser999", role: "staff" },
        };
        let status = 0;
        let jsonResponse = {};
        const res = {
          status: (code) => {
            status = code;
            return {
              json: (data) => {
                jsonResponse = data;
                return data;
              },
            };
          },
        };

        await editTaskProgressUpdate(req, res);
        assert.equal(status, 403);
        assert.ok(jsonResponse.message.includes("only edit updates that you submitted"));
      } finally {
        Task.findById = originalFindById;
      }
    });

    it("rejects edit when update is older than 24 hours", async () => {
      const originalFindById = Task.findById;
      try {
        const oldDate = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25 hours ago
        const mockTask = {
          _id: "task1",
          assignedTo: "author123",
          progressUpdates: [
            {
              _id: { toString: () => "up1" },
              updatedBy: "author123",
              message: "Old update",
              date: oldDate,
              status: "Ongoing",
            },
          ],
        };
        Task.findById = async () => mockTask;

        const req = {
          params: { id: "task1", updateId: "up1" },
          body: { message: "Late edit" },
          user: { _id: "author123", role: "staff" },
        };
        let status = 0;
        let jsonResponse = {};
        const res = {
          status: (code) => {
            status = code;
            return {
              json: (data) => {
                jsonResponse = data;
                return data;
              },
            };
          },
        };

        await editTaskProgressUpdate(req, res);
        assert.equal(status, 403);
        assert.ok(jsonResponse.message.includes("within 24 hours"));
      } finally {
        Task.findById = originalFindById;
      }
    });

    it("successfully allows author to edit update within 24 hours and updates status", async () => {
      const originalFindById = Task.findById;
      try {
        const recentDate = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 hours ago
        let saved = false;
        const mockUpdate = {
          _id: { toString: () => "up1" },
          updatedBy: "author123",
          message: "Original progress",
          date: recentDate,
          status: "Ongoing",
        };
        const mockTask = {
          _id: "task1",
          assignedTo: "author123",
          status: "Ongoing",
          progressUpdates: [mockUpdate],
          save: async () => {
            saved = true;
          },
          populate: async () => mockTask,
        };
        Task.findById = async () => mockTask;

        const req = {
          params: { id: "task1", updateId: "up1" },
          body: { message: "Updated progress details", status: "Completed" },
          user: { _id: "author123", role: "staff" },
        };
        let status = 0;
        let jsonResponse = {};
        const res = {
          status: (code) => {
            status = code;
            return {
              json: (data) => {
                jsonResponse = data;
                return data;
              },
            };
          },
        };

        await editTaskProgressUpdate(req, res);
        assert.equal(status, 200);
        assert.equal(saved, true);
        assert.equal(mockUpdate.message, "Updated progress details");
        assert.equal(mockUpdate.status, "Completed");
        assert.equal(mockUpdate.isEdited, true);
        assert.ok(mockUpdate.editedAt instanceof Date);
        assert.equal(mockTask.status, "Completed");
      } finally {
        Task.findById = originalFindById;
      }
    });
  });

  describe("12. Task Notification Linking & Cleanup on Delete", () => {
    it("createTask stores taskId on the generated task notification", async () => {
      const originalFindById = Staff.findById;
      const originalSave = Task.prototype.save;
      const originalCreate = Notification.create;
      let capturedNotification = null;

      try {
        const staffId = new mongoose.Types.ObjectId().toString();
        const creatorId = new mongoose.Types.ObjectId().toString();
        Staff.findById = async () => ({ _id: staffId, name: "Shahana" });
        Task.prototype.save = async function () {
          return this;
        };
        Notification.create = async (doc) => {
          capturedNotification = doc;
          return { _id: new mongoose.Types.ObjectId(), ...doc };
        };

        const req = {
          body: {
            title: "Test Notification",
            description: "Check notification linking",
            assignedTo: staffId,
          },
          user: { _id: creatorId, role: "teamlead" },
        };
        let status = 0;
        let jsonResponse = {};
        const res = {
          status: (code) => {
            status = code;
            return {
              json: (data) => {
                jsonResponse = data;
                return data;
              },
            };
          },
        };

        await createTask(req, res);
        assert.equal(status, 201);
        assert.ok(capturedNotification, "Notification.create should be called");
        assert.equal(String(capturedNotification.taskId), String(jsonResponse.task._id));
        assert.equal(capturedNotification.type, "task");
        assert.equal(
          capturedNotification.message,
          'You have been assigned a new task: "Test Notification"'
        );
      } finally {
        Staff.findById = originalFindById;
        Task.prototype.save = originalSave;
        Notification.create = originalCreate;
      }
    });

    it("deleteTask deletes only the linked task notification when taskId matches", async () => {
      const originalFindByIdAndDelete = Task.findByIdAndDelete;
      const originalDeleteMany = Notification.deleteMany;
      const deleteQueries = [];

      try {
        Task.findByIdAndDelete = async () => ({
          _id: "task-del-1",
          title: "Test Notification",
          assignedTo: "staff-1",
        });
        Notification.deleteMany = async (query) => {
          deleteQueries.push(query);
          return { deletedCount: 1 };
        };

        const req = { params: { id: "task-del-1" } };
        let status = 0;
        let jsonResponse = {};
        const res = {
          status: (code) => {
            status = code;
            return {
              json: (data) => {
                jsonResponse = data;
                return data;
              },
            };
          },
        };

        await deleteTask(req, res);
        assert.equal(status, 200);
        assert.equal(jsonResponse.message, "Task deleted successfully");
        assert.equal(deleteQueries.length, 1);
        assert.deepEqual(deleteQueries[0], { taskId: "task-del-1" });
      } finally {
        Task.findByIdAndDelete = originalFindByIdAndDelete;
        Notification.deleteMany = originalDeleteMany;
      }
    });

    it("deleteTask removes only matching unlinked legacy notification without touching other notifications", async () => {
      const originalFindByIdAndDelete = Task.findByIdAndDelete;
      const originalDeleteMany = Notification.deleteMany;

      let store = [
        {
          _id: "n-legacy-target",
          recipient: "staff-1",
          type: "task",
          title: "New Task Assigned 📋",
          message: 'You have been assigned a new task: "test notification"',
        },
        {
          _id: "n-other-task",
          recipient: "staff-1",
          type: "task",
          title: "New Task Assigned 📋",
          message: 'You have been assigned a new task: "Other Task"',
          taskId: "task-other",
        },
        {
          _id: "n-newer-same-title",
          recipient: "staff-1",
          type: "task",
          title: "New Task Assigned 📋",
          message: 'You have been assigned a new task: "test notification"',
          taskId: "task-newer",
        },
        {
          _id: "n-birthday",
          recipient: "staff-1",
          type: "birthday",
          title: "Today is ABHISHEK P's birthday!",
          message: "Wish them!",
        },
      ];

      const matchesCondition = (doc, cond) => {
        if ("taskId" in cond) {
          if (cond.taskId && typeof cond.taskId === "object" && "$exists" in cond.taskId) {
            return cond.taskId.$exists ? doc.taskId !== undefined : doc.taskId === undefined;
          }
          return doc.taskId === cond.taskId;
        }
        return true;
      };

      const matchesFilter = (doc, filter) => {
        for (const [key, val] of Object.entries(filter)) {
          if (key === "$or") {
            if (!val.some((sub) => matchesCondition(doc, sub))) return false;
          } else if (doc[key] !== val) {
            return false;
          }
        }
        return true;
      };

      try {
        Task.findByIdAndDelete = async () => ({
          _id: "task-legacy-1",
          title: "test notification",
          assignedTo: "staff-1",
        });

        Notification.deleteMany = async (filter) => {
          const before = store.length;
          store = store.filter((doc) => !matchesFilter(doc, filter));
          return { deletedCount: before - store.length };
        };

        const req = { params: { id: "task-legacy-1" } };
        let status = 0;
        const res = {
          status: (code) => {
            status = code;
            return { json: (data) => data };
          },
        };

        await deleteTask(req, res);
        assert.equal(status, 200);
        assert.deepEqual(
          store.map((d) => d._id),
          ["n-other-task", "n-newer-same-title", "n-birthday"]
        );
      } finally {
        Task.findByIdAndDelete = originalFindByIdAndDelete;
        Notification.deleteMany = originalDeleteMany;
      }
    });
  });
});
