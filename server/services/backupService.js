import Student from "../models/Student.js";
import Payment from "../models/Payment.js";
import Expense from "../models/Expense.js";
import Refund from "../models/Refund.js";
import Transfer from "../models/Transfer.js";
import Credit from "../models/Credit.js";
import Client from "../models/Client.js";
import Task from "../models/Task.js";
import Certificate from "../models/Certificate.js";
import Staff from "../models/staff.js";
import Counter from "../models/Counter.js";
import Holiday from "../models/Holiday.js";
import Notification from "../models/Notification.js";

/**
 * Registry of collections included in SuperAdmin database backups.
 * Auth-ephemeral collections (RefreshToken, PushSubscription) and sensitive
 * credentials (password, resetPasswordOTP, resetPasswordExpires) are excluded.
 */
export const BACKUP_COLLECTIONS = [
  { key: "students", label: "Students & Projects", model: Student },
  { key: "payments", label: "Payments & Income", model: Payment },
  { key: "expenses", label: "Operational Expenses", model: Expense },
  { key: "refunds", label: "Payment Refunds", model: Refund },
  { key: "transfers", label: "Account Transfers", model: Transfer },
  { key: "credits", label: "Liability Ledger (Credits)", model: Credit },
  { key: "clients", label: "Clients", model: Client },
  { key: "tasks", label: "Tasks", model: Task },
  { key: "certificates", label: "Certificates", model: Certificate },
  {
    key: "staff",
    label: "Staff Profiles",
    model: Staff,
    select: "-password -resetPasswordOTP -resetPasswordExpires",
  },
  { key: "counters", label: "Sequence Counters", model: Counter },
  { key: "holidays", label: "Calendar Holidays", model: Holiday },
  { key: "notifications", label: "Notifications", model: Notification },
];

/**
 * Formats a Date into an IST filename-safe timestamp (YYYY-MM-DD_HH-mm-IST).
 */
export const formatISTBackupTimestamp = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value || "00";
  return `${get("year")}-${get("month")}-${get("day")}_${get("hour")}-${get("minute")}-IST`;
};

/**
 * Returns live document counts across all backed-up collections.
 */
export const getBackupSummary = async () => {
  const collectionStats = await Promise.all(
    BACKUP_COLLECTIONS.map(async ({ key, label, model }) => {
      const count = await model.countDocuments();
      return { key, label, count };
    })
  );

  const totalDocuments = collectionStats.reduce((sum, item) => sum + item.count, 0);

  return {
    generatedAt: new Date().toISOString(),
    totalDocuments,
    collections: collectionStats,
    excludedForSecurity: ["password hashes", "OTPs", "refresh tokens", "push subscription keys"],
  };
};

/**
 * Exports all configured collections as a structured JSON backup payload.
 */
export const generateJsonBackupPayload = async ({ exportedBy = "SuperAdmin" } = {}) => {
  const results = await Promise.all(
    BACKUP_COLLECTIONS.map(async ({ key, label, model, select }) => {
      let query = model.find({});
      if (select) {
        query = query.select(select);
      }
      const docs = await query.lean();
      return { key, label, docs };
    })
  );

  const collections = {};
  const collectionCounts = {};
  let totalDocuments = 0;

  for (const { key, docs } of results) {
    collections[key] = docs;
    collectionCounts[key] = docs.length;
    totalDocuments += docs.length;
  }

  return {
    metadata: {
      app: "ProManage",
      format: "promanage-json-backup-v1",
      exportedAt: new Date().toISOString(),
      exportedAtIST: formatISTBackupTimestamp(),
      exportedBy,
      totalDocuments,
      collectionCounts,
    },
    collections,
  };
};
