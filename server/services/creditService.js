import mongoose from "mongoose";
import Credit from "../models/Credit.js";
import Payment from "../models/Payment.js";
import Expense from "../models/Expense.js";
import Counter from "../models/Counter.js";
import { escapeRegex } from "../utils/sanitize.js";

/**
 * Execute a database operation using a session with transaction if supported,
 * or gracefully fallback to standard execution on standalone MongoDB instances.
 */
const runInSessionSafe = async (operation) => {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await operation(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    if (session) {
      try {
        await session.abortTransaction();
      } catch {
        // ignore rollback errors if not active
      }
    }
    // If running on a standalone local MongoDB without replica set, retry safely without transaction
    if (err.message && err.message.includes("replica set member or mongos")) {
      return await operation(undefined);
    }
    throw err;
  } finally {
    if (session) {
      try {
        await session.endSession();
      } catch {
        // ignore
      }
    }
  }
};

/**
 * Create a new Borrowing / Credit record.
 * Automatically generates a linked Payment record to reflect as company income/revenue.
 */
export const createCreditService = async (data, user) => {
  const staffId = user?._id || user?.id;
  const staffName = user?.name || "Admin";
  const staffRole = user?.role || "admin";
  const staffEmail = user?.email || user?.staffemail || "admin@promanage.com";

  const inst = (data.institution || "trycode").toLowerCase().trim();
  const borrowedAmount = Number(data.borrowedAmount);

  // Preserve current time if received date is today so it sorts to the top of ledger
  let paymentDate = new Date();
  if (data.receivedDate) {
    const inputDate = new Date(data.receivedDate);
    const todayStr = new Date().toISOString().split("T")[0];
    const inputStr = typeof data.receivedDate === "string" 
      ? data.receivedDate.split("T")[0] 
      : inputDate.toISOString().split("T")[0];
    if (inputStr === todayStr) {
      paymentDate = new Date(); // exact current timestamp
    } else {
      paymentDate = inputDate;
    }
  }

  return await runInSessionSafe(async (session) => {
    // 1. Generate unique sequential Credit ID (e.g. CR26-0001)
    const seq = await Counter.getNextSequence("CR26");
    const creditId = `CR26-${String(seq).padStart(4, "0")}`;

    // Resolve account (NSIB / TSIB / Other)
    const isOnline = data.paymentMethod === "gpay" || data.paymentMethod === "bank";
    const resolvedGpayAccount = isOnline
      ? (data.gpayAccount || (inst === "nexus" ? "nsib" : "tsib"))
      : "";
    const resolvedOtherAccount = isOnline && resolvedGpayAccount === "other"
      ? (data.otherAccount ? data.otherAccount.trim() : "")
      : "";

    // 2. Create corresponding Payment record (Company Revenue / Inflow)
    const paymentDoc = {
      category: "credit",
      institution: inst,
      memberName: data.lenderName.trim(),
      memberEmail: data.lenderContact ? data.lenderContact.trim() : "",
      paidAmount: borrowedAmount,
      paymentMethod: data.paymentMethod || "cash",
      gpayAccount: resolvedGpayAccount,
      otherAccount: resolvedOtherAccount,
      paymentDate: paymentDate,
      addedDate: new Date(),
      staffname: staffName,
      staffemail: staffEmail,
      fees: borrowedAmount,
      balance: 0,
      remarks: `Borrowing / Credit #${creditId} from ${data.lenderName.trim()}${
        data.purpose ? ` (${data.purpose.trim()})` : ""
      }`,
      subCategory: "Borrowing / Credit",
    };

    const createdPayment = await Payment.create(
      [paymentDoc],
      session ? { session } : {}
    );
    const paymentId = createdPayment[0]?._id;

    // 3. Create Credit record
    const creditDoc = {
      creditId,
      institution: inst,
      lenderName: data.lenderName.trim(),
      lenderContact: data.lenderContact ? data.lenderContact.trim() : "",
      borrowedAmount,
      totalRepaid: 0,
      balance: borrowedAmount,
      status: "active",
      paymentMethod: data.paymentMethod || "cash",
      gpayAccount: resolvedGpayAccount,
      otherAccount: resolvedOtherAccount,
      receivedDate: paymentDate,
      purpose: data.purpose ? data.purpose.trim() : "",
      remarks: data.remarks ? data.remarks.trim() : "",
      incomePaymentId: paymentId,
      repaymentHistory: [],
      createdBy: staffId,
      createdByName: staffName,
      createdByRole: staffRole,
    };

    const createdCredit = await Credit.create(
      [creditDoc],
      session ? { session } : {}
    );

    return createdCredit[0];
  });
};

/**
 * Fetch paginated list of Credits with search and filtering.
 */
export const getCreditsService = async (query = {}) => {
  const {
    institution = "all",
    status = "all",
    search = "",
    startDate,
    endDate,
    page = 1,
    limit = 20,
  } = query;

  const filter = {};

  if (institution && institution !== "all") {
    filter.institution = institution.toLowerCase().trim();
  }

  if (status && status !== "all") {
    filter.status = status.trim();
  }

  if (startDate || endDate) {
    filter.receivedDate = {};
    if (startDate) {
      filter.receivedDate.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.receivedDate.$lte = end;
    }
  }

  if (search && search.trim()) {
    const sRegex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [
      { creditId: sRegex },
      { lenderName: sRegex },
      { lenderContact: sRegex },
      { purpose: sRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [credits, total] = await Promise.all([
    Credit.find(filter)
      .sort({ receivedDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Credit.countDocuments(filter),
  ]);

  return {
    credits,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
};

/**
 * Get single Credit by MongoDB ID or Credit ID.
 */
export const getCreditByIdService = async (id) => {
  let credit = null;
  if (mongoose.Types.ObjectId.isValid(id)) {
    credit = await Credit.findById(id).lean();
  }
  if (!credit) {
    credit = await Credit.findOne({ creditId: id.trim() }).lean();
  }
  if (!credit) {
    const error = new Error("Credit record not found");
    error.statusCode = 404;
    throw error;
  }
  return credit;
};

/**
 * Record a repayment installment against a specific Credit record.
 * Automatically creates an Expense entry with category "Loan Payment".
 */
export const repayCreditService = async (creditIdOrMongoId, data, user) => {
  const staffId = user?._id || user?.id;
  const staffName = user?.name || "Admin";
  const staffRole = user?.role || "admin";
  const staffEmail = user?.email || user?.staffemail || "admin@promanage.com";

  const repaymentAmount = Number(data.amount);

  // Preserve current time if repayment date is today
  let repaymentDate = new Date();
  if (data.repaymentDate) {
    const inputDate = new Date(data.repaymentDate);
    const todayStr = new Date().toISOString().split("T")[0];
    const inputStr = typeof data.repaymentDate === "string" 
      ? data.repaymentDate.split("T")[0] 
      : inputDate.toISOString().split("T")[0];
    if (inputStr === todayStr) {
      repaymentDate = new Date(); // exact current timestamp
    } else {
      repaymentDate = inputDate;
    }
  }

  return await runInSessionSafe(async (session) => {
    let credit = null;
    if (mongoose.Types.ObjectId.isValid(creditIdOrMongoId)) {
      credit = await Credit.findById(creditIdOrMongoId).session(session || null);
    }
    if (!credit) {
      credit = await Credit.findOne({ creditId: creditIdOrMongoId.trim() }).session(
        session || null
      );
    }

    if (!credit) {
      const error = new Error("Credit record not found");
      error.statusCode = 404;
      throw error;
    }

    if (credit.status === "settled" || credit.balance <= 0) {
      const error = new Error("This credit is already fully settled.");
      error.statusCode = 400;
      throw error;
    }

    if (repaymentAmount > credit.balance) {
      const error = new Error(
        `Repayment amount (₹${repaymentAmount}) cannot exceed remaining pending balance of ₹${credit.balance}`
      );
      error.statusCode = 400;
      throw error;
    }

    // 1. Generate unique sequential repayment ID for this credit
    const repSeq = (credit.repaymentHistory?.length || 0) + 1;
    const repaymentId = `${credit.creditId}-RP${String(repSeq).padStart(2, "0")}`;

    // Resolve repayment account (NSIB / TSIB / Other)
    const isRepayOnline = data.paymentMethod === "gpay" || data.paymentMethod === "bank";
    const resolvedRepayGpayAccount = isRepayOnline
      ? (data.gpayAccount || (credit.institution === "nexus" ? "nsib" : "tsib"))
      : "";
    const resolvedRepayOtherAccount = isRepayOnline && resolvedRepayGpayAccount === "other"
      ? (data.otherAccount ? data.otherAccount.trim() : "")
      : "";

    // 2. Create Expense entry (Company Expense / Outflow)
    const expenseDoc = {
      date: repaymentDate,
      category: "Loan Payment",
      company: credit.institution,
      amount: repaymentAmount,
      paymentMethod: data.paymentMethod || "cash",
      gpayAccount: resolvedRepayGpayAccount,
      otherAccount: resolvedRepayOtherAccount,
      remark: `Loan repayment for ${credit.creditId} (${credit.lenderName})${
        data.remarks ? ` - ${data.remarks.trim()}` : ""
      }`,
      createdBy: staffId || new mongoose.Types.ObjectId(),
      createdByName: staffName,
      createdByRole: staffRole,
      createdByEmail: staffEmail,
    };

    const createdExpense = await Expense.create(
      [expenseDoc],
      session ? { session } : {}
    );
    const expenseId = createdExpense[0]?._id;

    // 3. Update Credit repayment history and balance
    credit.repaymentHistory.push({
      repaymentId,
      amount: repaymentAmount,
      paymentMethod: data.paymentMethod || "cash",
      gpayAccount: resolvedRepayGpayAccount,
      otherAccount: resolvedRepayOtherAccount,
      repaymentDate,
      recordedBy: staffId,
      recordedByName: staffName,
      recordedByRole: staffRole,
      expenseId,
      remarks: data.remarks ? data.remarks.trim() : "",
      createdAt: new Date(),
    });

    credit.totalRepaid = Number((credit.totalRepaid + repaymentAmount).toFixed(2));
    credit.balance = Math.max(
      0,
      Number((credit.borrowedAmount - credit.totalRepaid).toFixed(2))
    );

    if (credit.balance === 0) {
      credit.status = "settled";
    } else {
      credit.status = "partially_repaid";
    }

    await credit.save(session ? { session } : {});

    return credit;
  });
};

/**
 * Liability Stats breakdown (Trycode, Nexus, and Overall)
 */
export const getLiabilityStatsService = async () => {
  const aggregated = await Credit.aggregate([
    {
      $group: {
        _id: "$institution",
        totalBorrowed: { $sum: "$borrowedAmount" },
        totalRepaid: { $sum: "$totalRepaid" },
        pendingBalance: { $sum: "$balance" },
        activeCount: {
          $sum: { $cond: [{ $ne: ["$status", "settled"] }, 1, 0] },
        },
        settledCount: {
          $sum: { $cond: [{ $eq: ["$status", "settled"] }, 1, 0] },
        },
        totalCount: { $sum: 1 },
      },
    },
  ]);

  const defaultStructure = {
    totalBorrowed: 0,
    totalRepaid: 0,
    pendingBalance: 0,
    activeCount: 0,
    settledCount: 0,
    totalCount: 0,
  };

  const stats = {
    overall: { ...defaultStructure },
    trycode: { ...defaultStructure },
    nexus: { ...defaultStructure },
  };

  for (const item of aggregated) {
    const inst = item._id?.toLowerCase();
    if (inst === "trycode" || inst === "nexus") {
      stats[inst] = {
        totalBorrowed: item.totalBorrowed || 0,
        totalRepaid: item.totalRepaid || 0,
        pendingBalance: item.pendingBalance || 0,
        activeCount: item.activeCount || 0,
        settledCount: item.settledCount || 0,
        totalCount: item.totalCount || 0,
      };

      stats.overall.totalBorrowed += item.totalBorrowed || 0;
      stats.overall.totalRepaid += item.totalRepaid || 0;
      stats.overall.pendingBalance += item.pendingBalance || 0;
      stats.overall.activeCount += item.activeCount || 0;
      stats.overall.settledCount += item.settledCount || 0;
      stats.overall.totalCount += item.totalCount || 0;
    }
  }

  return stats;
};

/**
 * Delete Credit (Allowed for SuperAdmin and Admin to manage/cleanup agreements)
 */
export const deleteCreditService = async (id, user) => {
  if (user.role !== "superAdmin" && user.role !== "admin") {
    const error = new Error("Only Admin or SuperAdmin can delete a credit record.");
    error.statusCode = 403;
    throw error;
  }

  return await runInSessionSafe(async (session) => {
    const credit = await Credit.findById(id).session(session || null);
    if (!credit) {
      const error = new Error("Credit record not found");
      error.statusCode = 404;
      throw error;
    }

    // 1. Delete linked Payment record if it exists
    if (credit.incomePaymentId) {
      await Payment.deleteOne(
        { _id: credit.incomePaymentId },
        session ? { session } : {}
      );
    }

    // 2. Delete all linked Expense records for repayments
    if (credit.repaymentHistory && credit.repaymentHistory.length > 0) {
      const expenseIds = credit.repaymentHistory
        .map((r) => r.expenseId)
        .filter(Boolean);
      if (expenseIds.length > 0) {
        await Expense.deleteMany(
          { _id: { $in: expenseIds } },
          session ? { session } : {}
        );
      }
    }

    // 3. Delete the credit record itself
    await Credit.deleteOne({ _id: credit._id }, session ? { session } : {});

    return {
      success: true,
      message: `Credit #${credit.creditId} and associated ledger entries deleted successfully.`,
    };
  });
};
