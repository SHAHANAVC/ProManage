import mongoose from "mongoose";
import Transfer from "../models/Transfer.js";
import { escapeRegex } from "../utils/sanitize.js";

/**
 * Normalizes transfer date safely in IST
 */
const normalizeDate = (rawDate) => {
  if (!rawDate) return new Date();
  if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;

  if (typeof rawDate === "string") {
    const trimmed = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const now = new Date();
      const istToday = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      if (trimmed === istToday) {
        return now;
      }
      try {
        const istTime = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
        const isoWithIST = `${trimmed}T${istTime}+05:30`;
        const parsedWithIST = new Date(isoWithIST);
        if (!isNaN(parsedWithIST.getTime())) {
          return parsedWithIST;
        }
      } catch {
        // Fallback below
      }
      return new Date(trimmed);
    }
  }

  const parsed = new Date(rawDate);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

/**
 * Creates an internal account transfer record atomically
 */
export const createTransferRecord = async (data, user) => {
  const {
    fromAccount,
    toAccount,
    fromOtherDetails = "",
    toOtherDetails = "",
    amount,
    institution,
    transferDate,
    remarks = "",
  } = data;

  if (fromAccount === toAccount) {
    throw new Error("Source account and destination account cannot be the same");
  }

  const numAmount = Number(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    throw new Error("Transfer amount must be greater than 0");
  }

  const staffName = user?.name || user?.staffname || "Staff";
  const staffEmail = user?.email || user?.staffemail || "";
  const staffId = user?._id || user?.id || null;

  const session = await mongoose.startSession();
  let useTransaction = true;

  try {
    session.startTransaction();
  } catch {
    useTransaction = false;
    await session.endSession();
  }

  try {
    const transferDoc = {
      fromAccount: fromAccount.toLowerCase().trim(),
      toAccount: toAccount.toLowerCase().trim(),
      fromOtherDetails: fromOtherDetails.trim(),
      toOtherDetails: toOtherDetails.trim(),
      amount: numAmount,
      institution: institution.toLowerCase().trim(),
      transferDate: normalizeDate(transferDate),
      remarks: remarks.trim(),
      transferredBy: staffName,
      transferredByEmail: staffEmail,
      staffId: staffId ? new mongoose.Types.ObjectId(staffId) : undefined,
      editHistory: [
        {
          editedBy: staffId ? new mongoose.Types.ObjectId(staffId) : undefined,
          editedByName: staffName,
          editedByEmail: staffEmail,
          action: "create",
          changes: {
            fromAccount,
            toAccount,
            amount: numAmount,
            institution,
          },
          timestamp: new Date(),
        },
      ],
    };

    const created = await Transfer.create([transferDoc], {
      session: useTransaction ? session : undefined,
    });

    if (useTransaction) {
      await session.commitTransaction();
    }

    return created[0];
  } catch (error) {
    if (useTransaction) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    if (useTransaction) {
      await session.endSession();
    }
  }
};

/**
 * Fetch paginated and filtered internal transfer records
 */
export const getTransferRecords = async (query = {}) => {
  const {
    page = 1,
    limit = 20,
    institution,
    fromAccount,
    toAccount,
    startDate,
    endDate,
    search,
  } = query;

  const filter = { isDeleted: { $ne: true } };

  if (institution && institution !== "all") {
    filter.institution = institution.toLowerCase().trim();
  }

  if (fromAccount && fromAccount !== "all") {
    filter.fromAccount = fromAccount.toLowerCase().trim();
  }

  if (toAccount && toAccount !== "all") {
    filter.toAccount = toAccount.toLowerCase().trim();
  }

  if (startDate || endDate) {
    filter.transferDate = {};
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      filter.transferDate.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      filter.transferDate.$lte = e;
    }
  }

  if (search && search.trim()) {
    const sRegex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
      { remarks: sRegex },
      { transferredBy: sRegex },
      { fromOtherDetails: sRegex },
      { toOtherDetails: sRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const [transfers, total] = await Promise.all([
    Transfer.find(filter)
      .sort({ transferDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Transfer.countDocuments(filter),
  ]);

  return {
    transfers,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      limit: limitNum,
    },
  };
};

/**
 * Fetch summary statistics for account transfers
 */
export const getTransferStatistics = async (query = {}) => {
  const { institution, startDate, endDate } = query;
  const filter = { isDeleted: { $ne: true } };

  if (institution && institution !== "all") {
    filter.institution = institution.toLowerCase().trim();
  }

  if (startDate || endDate) {
    filter.transferDate = {};
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      filter.transferDate.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      filter.transferDate.$lte = e;
    }
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const [allTime, thisMonth, today, cashToBank] = await Promise.all([
    Transfer.aggregate([
      { $match: filter },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transfer.aggregate([
      { $match: { ...filter, transferDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transfer.aggregate([
      { $match: { ...filter, transferDate: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transfer.aggregate([
      {
        $match: {
          ...filter,
          fromAccount: "cash",
          toAccount: { $in: ["nsib", "tsib", "bank", "other"] },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  return {
    totalTransferred: allTime[0]?.total || 0,
    totalCount: allTime[0]?.count || 0,
    thisMonthTotal: thisMonth[0]?.total || 0,
    todayTotal: today[0]?.total || 0,
    cashToBankDeposits: cashToBank[0]?.total || 0,
  };
};

/**
 * Soft deletes an internal transfer record with audit trail
 */
export const deleteTransferRecord = async (id, user) => {
  const transfer = await Transfer.findOne({ _id: id, isDeleted: { $ne: true } });
  if (!transfer) {
    throw new Error("Transfer record not found or already deleted");
  }

  transfer.isDeleted = true;
  transfer.deletedAt = new Date();
  transfer.deletedBy = user?._id || user?.id;
  transfer.deletedByName = user?.name || user?.staffname || "Staff";

  transfer.editHistory.push({
    editedBy: user?._id || user?.id,
    editedByName: user?.name || user?.staffname || "Staff",
    editedByEmail: user?.email || "",
    action: "delete",
    changes: { isDeleted: true },
    timestamp: new Date(),
  });

  await transfer.save();
  return transfer;
};
