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
      creditId: creditId,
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

  const filter = {isDeleted: { $ne: true },};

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
    credit = await Credit.findOne({
      _id: id,
      isDeleted: { $ne: true },
    }).lean();
  }
  if (!credit) {
    credit = await Credit.findOne({
      creditId: id.trim(),
      isDeleted: { $ne: true },
    }).lean();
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
  const staffEmail =
    user?.email || user?.staffemail || "admin@promanage.com";

  const repaymentAmount = Number(data.amount);

  if (!Number.isFinite(repaymentAmount) || repaymentAmount <= 0) {
    const error = new Error("Repayment amount must be greater than zero.");
    error.statusCode = 400;
    throw error;
  }

  if (!staffId) {
    const error = new Error("Unable to identify the repayment user.");
    error.statusCode = 400;
    throw error;
  }

  let repaymentDate = new Date();

  if (data.repaymentDate) {
    const inputDate = new Date(data.repaymentDate);

    if (Number.isNaN(inputDate.getTime())) {
      const error = new Error("Invalid repayment date.");
      error.statusCode = 400;
      throw error;
    }

    const todayStr = new Date().toISOString().split("T")[0];
    const inputStr =
      typeof data.repaymentDate === "string"
        ? data.repaymentDate.split("T")[0]
        : inputDate.toISOString().split("T")[0];

    repaymentDate = inputStr === todayStr ? new Date() : inputDate;
  }

  return await runInSessionSafe(async (session) => {
    let credit = null;

    if (mongoose.Types.ObjectId.isValid(creditIdOrMongoId)) {
      credit = await Credit.findOne({
        _id: creditIdOrMongoId,
        isDeleted: { $ne: true },
      }).session(session || null);
    }

    if (!credit) {
      credit = await Credit.findOne({
        creditId: creditIdOrMongoId.trim(),
        isDeleted: { $ne: true },
      }).session(session || null);
    }

    if (!credit) {
      const error = new Error("Credit record not found");
      error.statusCode = 404;
      throw error;
    }

    if (credit.status === "settled" || Number(credit.balance) <= 0) {
      const error = new Error("This credit is already fully settled.");
      error.statusCode = 400;
      throw error;
    }

    if (repaymentAmount > Number(credit.balance)) {
      const error = new Error(
        `Repayment amount (₹${repaymentAmount}) cannot exceed remaining pending balance of ₹${credit.balance}`
      );
      error.statusCode = 400;
      throw error;
    }

    const existingMaxSequence = Math.max(
      0,
      ...(credit.repaymentHistory || []).map((item) => {
        const match = item.repaymentId?.match(/-RP(\d+)$/);
        return match ? Number(match[1]) : 0;
      })
    );

    const repSeq =
      Math.max(
        Number(credit.lastRepaymentSequence || 0),
        existingMaxSequence
      ) + 1;

    const repaymentId =
      `${credit.creditId}-RP${String(repSeq).padStart(2, "0")}`;

    const paymentMethod = data.paymentMethod || "cash";
    const isOnline =
      paymentMethod === "gpay" || paymentMethod === "bank";

    const resolvedGpayAccount = isOnline
      ? (
          data.gpayAccount ||
          (credit.institution === "nexus" ? "nsib" : "tsib")
        )
      : "";

    const resolvedOtherAccount =
      isOnline && resolvedGpayAccount === "other"
        ? (data.otherAccount || "").trim()
        : "";

    // Create Expense record only. Do not create a Payment record.
    const expenseDoc = {
      date: repaymentDate,
      category: "Loan Payment",
      company: credit.institution,
      creditId: credit.creditId,
      amount: repaymentAmount,
      paymentMethod,
      gpayAccount: resolvedGpayAccount,
      otherAccount: resolvedOtherAccount,
      remark:
        `Repayment ${repaymentId} for ${credit.creditId} (${credit.lenderName})` +
        (data.remarks ? ` - ${data.remarks.trim()}` : ""),
      createdBy: staffId,
      createdByName: staffName,
      createdByRole: staffRole,
      createdByEmail: staffEmail,
    };

    const createdExpenses = await Expense.create(
      [expenseDoc],
      session ? { session } : {}
    );

    const expense = createdExpenses[0];

    // Store repayment details in Credit history.
    credit.repaymentHistory.push({
      repaymentId,
      amount: repaymentAmount,
      paymentMethod,
      gpayAccount: resolvedGpayAccount,
      otherAccount: resolvedOtherAccount,
      repaymentDate,
      recordedBy: staffId,
      recordedByName: staffName,
      recordedByRole: staffRole,
      expenseId: expense._id,
      remarks: data.remarks ? data.remarks.trim() : "",
      createdAt: new Date(),
    });

    credit.lastRepaymentSequence = repSeq;

    credit.totalRepaid = Number(
      (Number(credit.totalRepaid || 0) + repaymentAmount).toFixed(2)
    );

    credit.balance = Number(
      (Number(credit.borrowedAmount) - credit.totalRepaid).toFixed(2)
    );

    credit.status =
      credit.balance === 0
        ? "settled"
        : "partially_repaid";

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
    $match: {
      isDeleted: { $ne: true },
    },
  },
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

export const deleteCreditService = async (id, user, reason) => {
  if (!["superAdmin", "admin"].includes(user?.role)) {
    const error = new Error(
      "Only Admin or SuperAdmin can delete a credit record."
    );
    error.statusCode = 403;
    throw error;
  }

  const trimmedReason = (reason || "").trim();

  if (trimmedReason.length < 4) {
    const error = new Error(
      "Delete reason is required (minimum 4 characters)."
    );
    error.statusCode = 400;
    throw error;
  }

  return await runInSessionSafe(async (session) => {
    const credit = await Credit.findOne({
      _id: id,
      isDeleted: { $ne: true },
    }).session(session || null);

    if (!credit) {
      const error = new Error("Credit record not found");
      error.statusCode = 404;
      throw error;
    }

  
    // Capture original Credit values before deletion
    const oldCreditRecord = {
      borrowedAmount: Number(credit.borrowedAmount || 0),
      totalRepaid: Number(credit.totalRepaid || 0),
      balance: Number(credit.balance || 0),
      isDeleted: Boolean(credit.isDeleted),
      deletedAt: credit.deletedAt || null,
    };

    // 1. Delete linked Payment record
    if (credit.incomePaymentId) {
      await Payment.deleteOne(
        { _id: credit.incomePaymentId },
        session ? { session } : {}
      );
    }

    // 2. Delete linked repayment Expense records
    const repaymentExpenseIds = [
      ...new Set(
        (credit.repaymentHistory || [])
          .map((r) => r.expenseId?.toString())
          .filter(Boolean)
      ),
    ];

    let repaymentExpensesDeleted = 0;

    if (repaymentExpenseIds.length > 0) {
      const deleteResult = await Expense.deleteMany(
        {
          _id: { $in: repaymentExpenseIds },
        },
        session ? { session } : {}
      );

      repaymentExpensesDeleted = deleteResult.deletedCount || 0;
    }

    // 3. Soft Delete Credit
    const deletionTime = new Date();

    credit.isDeleted = true;
    credit.deletedAt = deletionTime;
    credit.deletedBy = user?._id || user?.id || null;
    credit.deletedByName =
      user?.name || user?.staffname || "Admin";
    credit.deletedByRole = user?.role || "admin";
    credit.deletedByEmail =
      user?.email || user?.staffemail || "";
    credit.deleteReason = trimmedReason;

    const staffId = user?._id || user?.id;

    if (!staffId) {
      const error = new Error(
        "Unable to identify the user who deleted this credit."
      );
      error.statusCode = 400;
      throw error;
    }

    credit.editHistory = credit.editHistory || [];

    credit.editHistory.push({
      editedBy: staffId,
      editedByName: user?.name || user?.staffname || "Admin",
      editedByEmail: user?.email || user?.staffemail || "",
      editedByRole: user?.role || "admin",
      action: "delete",
      reason: trimmedReason,

      changes: {
  creditRecord: {
    from: {
      borrowedAmount: oldCreditRecord.borrowedAmount,
      totalRepaid: oldCreditRecord.totalRepaid,
      balance: oldCreditRecord.balance,
    },
    to: {
      borrowedAmount: 0,
      totalRepaid: 0,
      balance: 0,
    },
  },

  status: {
    oldValue: credit.status,
    newValue: "deleted",
  },

  deletedAmount: {
    oldValue: oldCreditRecord.borrowedAmount,
    newValue: 0,
  },

  category: {
    oldValue: "Loan Payment",
    newValue: "Loan Payment",
  },

  company: {
    oldValue: credit.institution,
    newValue: credit.institution,
  },

  isDeleted: {
    oldValue: oldCreditRecord.isDeleted,
    newValue: true,
  },

  deletedAt: {
    oldValue: oldCreditRecord.deletedAt,
    newValue: deletionTime,
  },

  repaymentExpenses: {
    oldValue: repaymentExpensesDeleted,
    newValue: 0,
  },
},

      editedAt: deletionTime,
    });


    await credit.save(session ? { session } : {});

    return {
      success: true,
      message: `Credit #${credit.creditId} deleted successfully.`,
    };
  });
};


/**
 * Update an existing Borrowing / Credit record.
 * Borrowed Amount cannot be changed after repayments.
 * All other fields remain editable.
 * Stores every edit in editHistory.
 */
export const updateCreditService = async (id, data, user) => {
  if (!["superAdmin", "admin"].includes(user?.role)) {
    const error = new Error(
      "Only Admin or SuperAdmin can update a credit record."
    );
    error.statusCode = 403;
    throw error;
  }

  return await runInSessionSafe(async (session) => {
   const credit = await Credit.findOne({ _id: id,isDeleted: { $ne: true },}).session(session || null);

    if (!credit) {
      const error = new Error("Credit record not found");
      error.statusCode = 404;
      throw error;
    }

    const totalRepaid = Number(credit.totalRepaid || 0);
    const hasRepayments =
      totalRepaid > 0 || (credit.repaymentHistory?.length || 0) > 0;

    // Use existing amount if borrowedAmount is not provided.
    const borrowedAmount =
      data.borrowedAmount !== undefined &&
      data.borrowedAmount !== null &&
      data.borrowedAmount !== ""
        ? Number(data.borrowedAmount)
        : Number(credit.borrowedAmount);

    if (!Number.isFinite(borrowedAmount) || borrowedAmount <= 0) {
      const error = new Error(
        "Borrowed amount must be greater than zero."
      );
      error.statusCode = 400;
      throw error;
    }

    // Borrowed Amount cannot change after any repayment.
    if (
      hasRepayments &&
      borrowedAmount !== Number(credit.borrowedAmount)
    ) {
      const error = new Error(
        "Borrowed Amount cannot be changed after repayments have been recorded. Other details can still be edited."
      );
      error.statusCode = 400;
      throw error;
    }

    if (borrowedAmount < totalRepaid) {
      const error = new Error(
        "Borrowed amount cannot be less than the amount already repaid."
      );
      error.statusCode = 400;
      throw error;
    }

    const institution = (data.institution || credit.institution)
      .toLowerCase()
      .trim();

    const paymentMethod = data.paymentMethod || credit.paymentMethod || "cash";
    const isOnline =
      paymentMethod === "gpay" || paymentMethod === "bank";

    const resolvedGpayAccount = isOnline
      ? (data.gpayAccount || (institution === "nexus" ? "nsib" : "tsib"))
      : "";

    const resolvedOtherAccount =
      isOnline && resolvedGpayAccount === "other"
        ? (data.otherAccount || "").trim()
        : "";

    // Preserve current time if received date is today.
    let receivedDate = credit.receivedDate || new Date();

    if (data.receivedDate) {
      const inputDate = new Date(data.receivedDate);

      if (Number.isNaN(inputDate.getTime())) {
        const error = new Error("Invalid received date.");
        error.statusCode = 400;
        throw error;
      }

      const todayStr = new Date().toISOString().split("T")[0];

      const inputStr =
        typeof data.receivedDate === "string"
          ? data.receivedDate.split("T")[0]
          : inputDate.toISOString().split("T")[0];

      receivedDate =
        inputStr === todayStr ? new Date() : inputDate;
    }

    const newValues = {
      institution,
      lenderName: (data.lenderName ?? credit.lenderName).trim(),
      lenderContact: (data.lenderContact ?? credit.lenderContact ?? "").trim(),
      borrowedAmount,
      paymentMethod,
      gpayAccount: resolvedGpayAccount,
      otherAccount: resolvedOtherAccount,
      receivedDate,
      purpose: (data.purpose ?? credit.purpose ?? "").trim(),
      remarks: (data.remarks ?? credit.remarks ?? "").trim(),
    };

    // Compare old and new values.
    const changes = {};

    for (const field of Object.keys(newValues)) {
      const oldValue = credit[field] ?? "";
      const newValue = newValues[field] ?? "";

      let isDifferent = false;

      if (field === "borrowedAmount") {
        isDifferent = Number(oldValue) !== Number(newValue);
      } else if (field === "receivedDate") {
        const oldDate = oldValue
          ? new Date(oldValue).toISOString().split("T")[0]
          : "";

        const newDate = newValue
          ? new Date(newValue).toISOString().split("T")[0]
          : "";

        isDifferent = oldDate !== newDate;
      } else {
        isDifferent = String(oldValue) !== String(newValue);
      }

      if (isDifferent) {
        changes[field] = {
          oldValue,
          newValue,
        };
      }
    }

    // Save audit history only when something actually changed.
    if (Object.keys(changes).length > 0) {
      const staffId = user?._id || user?.id;
      const reason = (data.reason || "").trim();

      if (!staffId) {
        const error = new Error(
          "Unable to identify the user who edited this credit."
        );
        error.statusCode = 400;
        throw error;
      }

      if (!reason) {
        const error = new Error(
          "Please provide a reason for editing this credit."
        );
        error.statusCode = 400;
        throw error;
      }

      credit.editHistory = credit.editHistory || [];

      credit.editHistory.push({
        editedBy: staffId,
        editedByName: user?.name || user?.staffname || "Admin",
        editedByEmail: user?.email || user?.staffemail || "",
        editedByRole: user?.role || "admin",
        reason,
        changes,
        editedAt: new Date(),
      });
    }

    // Update Credit record.
    Object.assign(credit, newValues);

    const balance = Number(
      (borrowedAmount - totalRepaid).toFixed(2)
    );

    credit.balance = balance;
    credit.status =
      balance === 0
        ? "settled"
        : totalRepaid > 0
          ? "partially_repaid"
          : "active";

    await credit.save(session ? { session } : {});

    // Update linked Payment record.
    if (credit.incomePaymentId) {
      const payment = await Payment.findById(
        credit.incomePaymentId
      ).session(session || null);

      if (payment) {
        payment.institution = institution;
        payment.memberName = newValues.lenderName;
        payment.memberEmail = newValues.lenderContact;

        // Update amount only when it is allowed to change.
        if (!hasRepayments) {
          payment.paidAmount = borrowedAmount;
          payment.fees = borrowedAmount;
        }

        payment.paymentMethod = paymentMethod;
        payment.gpayAccount = resolvedGpayAccount;
        payment.otherAccount = resolvedOtherAccount;
        payment.paymentDate = receivedDate;
        payment.balance = 0;

        payment.remarks =
          `Borrowing / Credit #${credit.creditId} from ${newValues.lenderName}${
            newValues.purpose ? ` (${newValues.purpose})` : ""
          }`;

        payment.subCategory = "Borrowing / Credit";

        await payment.save(session ? { session } : {});
      }
    }

    return credit;
  });
};
