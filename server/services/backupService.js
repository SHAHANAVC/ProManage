import * as xlsxModule from "xlsx";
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
  { key: "students", sheetName: "Students", label: "Students & Projects", model: Student },
  { key: "payments", sheetName: "Payments", label: "Payments & Income", model: Payment },
  { key: "expenses", sheetName: "Expenses", label: "Operational Expenses", model: Expense },
  { key: "refunds", sheetName: "Refunds", label: "Payment Refunds", model: Refund },
  { key: "transfers", sheetName: "Transfers", label: "Account Transfers", model: Transfer },
  { key: "credits", sheetName: "Credits", label: "Liability Ledger (Credits)", model: Credit },
  { key: "clients", sheetName: "Clients", label: "Clients", model: Client },
  { key: "tasks", sheetName: "Tasks", label: "Tasks", model: Task },
  { key: "certificates", sheetName: "Certificates", label: "Certificates", model: Certificate },
  {
    key: "staff",
    sheetName: "Staff",
    label: "Staff Profiles",
    model: Staff,
    select: "-password -resetPasswordOTP -resetPasswordExpires",
  },
  { key: "counters", sheetName: "Counters", label: "Sequence Counters", model: Counter },
  { key: "holidays", sheetName: "Holidays", label: "Calendar Holidays", model: Holiday },
  { key: "notifications", sheetName: "Notifications", label: "Notifications", model: Notification },
];

const XLSX = xlsxModule.utils ? xlsxModule : xlsxModule.default;
const EXCEL_CELL_MAX_LENGTH = 32760;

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

const formatISTCellDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(date);
};

const truncateExcelText = (str) => {
  if (str.length <= EXCEL_CELL_MAX_LENGTH) {
    return str;
  }
  return `${str.slice(0, EXCEL_CELL_MAX_LENGTH - 15)}... [truncated]`;
};

const isObjectIdLike = (value) =>
  Boolean(
    value &&
      typeof value === "object" &&
      (value._bsontype === "ObjectId" || typeof value.toHexString === "function")
  );

const normalizeNestedForExcel = (value) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return formatISTCellDate(value);
  if (isObjectIdLike(value)) return value.toString();
  if (value instanceof Map) {
    return normalizeNestedForExcel(Object.fromEntries(value.entries()));
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeNestedForExcel(item));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "__v") continue;
      out[k] = normalizeNestedForExcel(v);
    }
    return out;
  }
  return value;
};

export const serializeExcelCellValue = (value) => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return formatISTCellDate(value);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (isObjectIdLike(value)) return value.toString();

  if (Array.isArray(value)) {
    if (value.length === 0) return "";
    const allPrimitives = value.every(
      (item) =>
        item === null ||
        item === undefined ||
        typeof item === "string" ||
        typeof item === "number" ||
        typeof item === "boolean" ||
        isObjectIdLike(item)
    );
    if (allPrimitives) {
      return truncateExcelText(
        value.map((item) => (isObjectIdLike(item) ? item.toString() : String(item ?? ""))).join(", ")
      );
    }
    return truncateExcelText(JSON.stringify(normalizeNestedForExcel(value)));
  }

  if (typeof value === "object") {
    return truncateExcelText(JSON.stringify(normalizeNestedForExcel(value)));
  }

  return truncateExcelText(String(value));
};

const flattenDocumentForExcel = (doc) => {
  const row = {};
  for (const [key, val] of Object.entries(doc || {})) {
    if (key === "__v") continue;
    row[key] = serializeExcelCellValue(val);
  }
  return row;
};

const applyAutoColumnWidths = (worksheet, rows) => {
  if (!rows || rows.length === 0) return;
  const headerKeys = Object.keys(rows[0] || {});
  const sampleRows = rows.slice(0, 100);
  worksheet["!cols"] = headerKeys.map((key) => {
    let maxLen = key.length;
    for (const row of sampleRows) {
      const cellStr = String(row[key] ?? "");
      if (cellStr.length > maxLen) {
        maxLen = cellStr.length;
      }
    }
    return { wch: Math.min(Math.max(maxLen + 2, 12), 45) };
  });
};

/**
 * Builds a multi-sheet .xlsx workbook Buffer from a structured JSON backup payload.
 */
export const buildExcelBackupBuffer = (backupPayload) => {
  const workbook = XLSX.utils.book_new();
  const collections = backupPayload?.collections || {};
  const metadata = backupPayload?.metadata || {};
  const exportedAtIST = metadata.exportedAtIST || formatISTBackupTimestamp();
  const exportedBy = metadata.exportedBy || "SuperAdmin";

  const overviewRows = BACKUP_COLLECTIONS.map(({ key, label, sheetName }) => {
    const count = Number(metadata.collectionCounts?.[key] ?? collections[key]?.length ?? 0);
    return {
      Collection: label,
      "Collection Key": key,
      "Excel Sheet": sheetName || key,
      "Record Count": count,
      "Exported At (IST)": exportedAtIST,
      "Exported By": exportedBy,
    };
  });

  overviewRows.push({
    Collection: "TOTAL DOCUMENTS",
    "Collection Key": "-",
    "Excel Sheet": `All ${BACKUP_COLLECTIONS.length} Sheets`,
    "Record Count": Number(metadata.totalDocuments ?? 0),
    "Exported At (IST)": exportedAtIST,
    "Exported By": exportedBy,
  });

  const overviewSheet = XLSX.utils.json_to_sheet(overviewRows);
  applyAutoColumnWidths(overviewSheet, overviewRows);
  XLSX.utils.book_append_sheet(workbook, overviewSheet, "Overview");

  for (const { key, sheetName } of BACKUP_COLLECTIONS) {
    const rawDocs = Array.isArray(collections[key]) ? collections[key] : [];
    const sheetRows =
      rawDocs.length > 0
        ? rawDocs.map(flattenDocumentForExcel)
        : [{ Status: "No records found in this collection" }];
    const worksheet = XLSX.utils.json_to_sheet(sheetRows);
    applyAutoColumnWidths(worksheet, sheetRows);
    const safeSheetName = (sheetName || key).slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  }

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
};

/**
 * Generates an Excel (.xlsx) Buffer and backup metadata from all configured collections.
 */
export const generateExcelBackupPayload = async ({ exportedBy = "SuperAdmin" } = {}) => {
  const backupPayload = await generateJsonBackupPayload({ exportedBy });
  const buffer = buildExcelBackupBuffer(backupPayload);
  return {
    buffer,
    metadata: backupPayload.metadata,
  };
};
