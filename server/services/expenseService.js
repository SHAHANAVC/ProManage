import Expense from "../models/Expense.js";
import Payment from "../models/Payment.js";
import Transfer from "../models/Transfer.js";
import Refund from "../models/Refund.js";
import { escapeRegex } from "../utils/sanitize.js";
import { getChangedFields } from "../utils/getChangedFields.js";
import { notifySuperAdmins } from "../controllers/notificationController.js";
import {
  parseISTStartOfDay,
  parseISTEndOfDay,
  getStartOfISTMonth,
  getStartOfISTDay,
  normalizeISTDate,
} from "../utils/dateUtils.js";
import Credit from "../models/Credit.js";

/**
 * Create a new expense record
 */
export const createExpenseRecord = async (expenseData, user) => {
  const {
    date,
    category,
    company,
    amount,
    paymentMethod = "cash",
    gpayAccount = "",
    otherAccount = "",
    remark = "",
  } = expenseData;

  const isGpay = paymentMethod === "gpay";

  const newExpense = new Expense({
    date: normalizeISTDate(date),
    category: category.trim(),
    company: company.trim().toLowerCase(),
    amount: Number(amount),
    paymentMethod,
    gpayAccount: isGpay ? (gpayAccount || "") : "",
    otherAccount: isGpay && gpayAccount === "other" ? (otherAccount || "").trim() : "",
    remark: remark.trim(),
    createdBy: user._id,
    createdByName: user.name || "Administrative Staff",
    createdByRole: user.role || "administrative",
    createdByEmail: user.email || "",
  });

  return await newExpense.save();
};

/**
 * Fetch paginated & filtered expense records
 */
export const getExpenseRecords = async (query = {}) => {
  const {
    page = 1,
    limit = 20,
    company,
    category,
    paymentMethod,
    gpayAccount,
    startDate,
    endDate,
    search,
  } = query;

  const filter = { isDeleted: { $ne: true } };

  if (company && company !== "all") {
    filter.company = company.toLowerCase().trim();
  }

  if (category && category !== "all") {
    filter.category = category.trim();
  }

  if (paymentMethod && paymentMethod !== "all") {
    filter.paymentMethod = paymentMethod.toLowerCase().trim();
  }

  if (gpayAccount && gpayAccount !== "all") {
    filter.gpayAccount = gpayAccount.toLowerCase().trim();
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      filter.date.$gte = parseISTStartOfDay(startDate);
    }
    if (endDate) {
      filter.date.$lte = parseISTEndOfDay(endDate);
    }
  }

  if (search && search.trim()) {
    const sanitizedSearch = escapeRegex(search.trim());
    const searchRegex = new RegExp(sanitizedSearch, "i");
    filter.$or = [
      { remark: searchRegex },
      { category: searchRegex },
      { createdByName: searchRegex },
      { paymentMethod: searchRegex },
      { gpayAccount: searchRegex },
      { otherAccount: searchRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      limit: limitNum,
    },
  };
};

/**
 * Calculate statistical KPIs for expenses
 */
export const getExpenseStatistics = async (query = {}) => {
  const filter = { isDeleted: { $ne: true } };

  if (query.company && query.company !== "all") {
    filter.company = query.company.toLowerCase().trim();
  }

  if (query.paymentMethod && query.paymentMethod !== "all") {
    filter.paymentMethod = query.paymentMethod.toLowerCase().trim();
  }

  if (query.gpayAccount && query.gpayAccount !== "all") {
    filter.gpayAccount = query.gpayAccount.toLowerCase().trim();
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const [allTimeStats, thisMonthStats, todayStats, companyStats, categoryStats] = await Promise.all([
    // All-time total
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),

    // This month's total
    Expense.aggregate([
      {
        $match: {
          ...filter,
          date: { $gte: startOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),

    // Today's total
    Expense.aggregate([
      {
        $match: {
          ...filter,
          date: { $gte: startOfDay },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),

    // Breakdown by company
    Expense.aggregate([
      { $match: { isDeleted: { $ne: true } } },
      { $group: { _id: "$company", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),

    // Top categories breakdown
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const byCompany = {
    trycode: 0,
    nexus: 0,
  };

  companyStats.forEach((c) => {
    if (c._id) byCompany[c._id] = c.total;
  });

  return {
    totalAmount: allTimeStats[0]?.total || 0,
    totalCount: allTimeStats[0]?.count || 0,
    currentMonthTotal: thisMonthStats[0]?.total || 0,
    todayTotal: todayStats[0]?.total || 0,
    byCompany,
    byCategory: categoryStats.map((cat) => ({
      category: cat._id,
      total: cat.total,
      count: cat.count,
    })),
  };
};

/**
 * Update an existing expense with audit tracking & SuperAdmin notification
 */
// export const updateExpenseRecord = async (id, updateData, user) => {
//   const expense = await Expense.findOne({ _id: id, isDeleted: { $ne: true } });
//   if (!expense) {
//     throw new Error("Expense record not found or already deleted");
//   }

//   const oldData = expense.toObject();

//   if (updateData.date) expense.date = normalizeISTDate(updateData.date);
//   if (updateData.category) expense.category = updateData.category.trim();
//   if (updateData.company) expense.company = updateData.company.trim().toLowerCase();
//   if (updateData.amount !== undefined) expense.amount = Number(updateData.amount);
//   if (updateData.paymentMethod !== undefined) {
//     expense.paymentMethod = updateData.paymentMethod;
//     if (updateData.paymentMethod === "gpay") {
//       if (updateData.gpayAccount !== undefined) expense.gpayAccount = updateData.gpayAccount;
//       if (updateData.otherAccount !== undefined) {
//         expense.otherAccount = expense.gpayAccount === "other" ? updateData.otherAccount.trim() : "";
//       }
//     } else {
//       expense.gpayAccount = "";
//       expense.otherAccount = "";
//     }
//   } else if (expense.paymentMethod === "gpay") {
//     if (updateData.gpayAccount !== undefined) expense.gpayAccount = updateData.gpayAccount;
//     if (updateData.otherAccount !== undefined) {
//       expense.otherAccount = expense.gpayAccount === "other" ? updateData.otherAccount.trim() : "";
//     }
//   }
//   if (updateData.remark !== undefined) expense.remark = updateData.remark.trim();

//   // Compute exact field-level differences
//   const changes = getChangedFields(oldData, expense.toObject());

//   if (Object.keys(changes).length > 0) {
//     expense.editHistory = expense.editHistory || [];
//     expense.editHistory.push({
//       editedBy: user._id,
//       editedByName: user.name || "Admin",
//       editedByEmail: user.email || "",
//       editedByRole: user.role || "admin",
//       action: "update",
//       changes,
//       timestamp: new Date(),
//     });

//     await expense.save();

//     // Notify SuperAdmins
//     try {
//       const changedFieldNames = Object.keys(changes).join(", ");
//       await notifySuperAdmins({
//         title: "Expense Record Edited",
//         message: `${user.name || "Admin"} (${user.role}) edited expense #${expense._id.toString().slice(-6)} [${expense.category} - ₹${expense.amount}]: Changed ${changedFieldNames}.`,
//         type: "audit",
//         link: "/superadmin",
//       });
//     } catch (notifErr) {
//       console.error("Error dispatching expense edit notification:", notifErr);
//     }
//   }

//   return expense;
// };

/**
 * Update an existing expense with audit tracking,
 * Credit Liability Ledger synchronization & SuperAdmin notification.
 */
export const updateExpenseRecord = async (id, updateData, user) => {
  const expense = await Expense.findOne({
    _id: id,
    isDeleted: { $ne: true },
  });

  if (!expense) {
    throw new Error("Expense record not found or already deleted");
  }

  const oldData = expense.toObject();

  // Identify linked Credit repayment.
  let linkedCredit = null;
  let linkedRepayment = null;

  if (expense.category === "Loan Payment") {
    linkedCredit = await Credit.findOne({
      "repaymentHistory.expenseId": expense._id,
    });

    if (!linkedCredit) {
      throw new Error(
        "Linked Credit record not found for this Loan Payment."
      );
    }

    linkedRepayment = linkedCredit.repaymentHistory.find(
      (r) => String(r.expenseId) === String(expense._id)
    );

    if (!linkedRepayment) {
      throw new Error("Linked repayment history entry not found.");
    }

    // Prevent changing the institution of a linked repayment.
    if (
      updateData.company &&
      updateData.company.trim().toLowerCase() !== linkedCredit.institution
    ) {
      throw new Error(
        "Company cannot be changed for a linked Loan Payment."
      );
    }

    // Prevent changing a linked Loan Payment into another category.
    if (
      updateData.category &&
      updateData.category.trim() !== "Loan Payment"
    ) {
      throw new Error(
        "Linked Loan Payment category cannot be changed."
      );
    }
  }

  // Update Expense fields.
  if (updateData.date) {
    expense.date = normalizeISTDate(updateData.date);
  }

  if (updateData.category) {
    expense.category = updateData.category.trim();
  }

  if (updateData.company) {
    expense.company = updateData.company.trim().toLowerCase();
  }

  if (updateData.amount !== undefined) {
    const newAmount = Number(updateData.amount);

    if (!Number.isFinite(newAmount) || newAmount <= 0) {
      throw new Error("Expense amount must be greater than zero.");
    }

    expense.amount = newAmount;
  }

  if (updateData.paymentMethod !== undefined) {
    expense.paymentMethod = updateData.paymentMethod;

    if (updateData.paymentMethod === "gpay") {
      if (updateData.gpayAccount !== undefined) {
        expense.gpayAccount = updateData.gpayAccount;
      }

      if (updateData.otherAccount !== undefined) {
        expense.otherAccount =
          expense.gpayAccount === "other"
            ? updateData.otherAccount.trim()
            : "";
      }
    } else {
      expense.gpayAccount = "";
      expense.otherAccount = "";
    }
  } else if (expense.paymentMethod === "gpay") {
    if (updateData.gpayAccount !== undefined) {
      expense.gpayAccount = updateData.gpayAccount;
    }

    if (updateData.otherAccount !== undefined) {
      expense.otherAccount =
        expense.gpayAccount === "other"
          ? updateData.otherAccount.trim()
          : "";
    }
  }

  if (updateData.remark !== undefined) {
    expense.remark = updateData.remark.trim();
  }

  // Calculate exact field-level differences.
  const changes = getChangedFields(oldData, expense.toObject());

  if (Object.keys(changes).length > 0) {

   // Synchronize linked Credit repayment.
if (linkedCredit && linkedRepayment) {
  const newRepaymentAmount = Number(expense.amount);

  // Update repayment entry.
  linkedRepayment.amount = newRepaymentAmount;
  linkedRepayment.repaymentDate = expense.date;
  linkedRepayment.paymentMethod = expense.paymentMethod;
  linkedRepayment.gpayAccount = expense.gpayAccount || "";
  linkedRepayment.otherAccount = expense.otherAccount || "";

  // Recalculate total repayment from repayment history.
  const newTotalRepaid = linkedCredit.repaymentHistory.reduce(
    (total, repayment) =>
      total + Number(repayment.amount || 0),
    0
  );

  // Validate before saving linked records.
  if (newTotalRepaid > Number(linkedCredit.borrowedAmount)) {
    throw new Error(
      "Total repayments cannot exceed the borrowed amount."
    );
  }

  linkedCredit.totalRepaid = Number(newTotalRepaid.toFixed(2));

  linkedCredit.balance = Number(
    (
      Number(linkedCredit.borrowedAmount) -
      linkedCredit.totalRepaid
    ).toFixed(2)
  );

  linkedCredit.status =
    linkedCredit.balance === 0
      ? "settled"
      : linkedCredit.totalRepaid > 0
        ? "partially_repaid"
        : "active";

  // Sync linked Payment record.
  if (linkedRepayment.paymentId) {
    const linkedPayment = await Payment.findOne({
      _id: linkedRepayment.paymentId,
      isDeleted: { $ne: true },
    });

    if (!linkedPayment) {
      throw new Error("Linked repayment Payment record not found.");
    }

    linkedPayment.paidAmount = newRepaymentAmount;
    linkedPayment.fees = newRepaymentAmount;
    linkedPayment.paymentDate = expense.date;
    linkedPayment.paymentMethod = expense.paymentMethod;
    linkedPayment.gpayAccount = expense.gpayAccount || "";
    linkedPayment.otherAccount = expense.otherAccount || "";

    await linkedPayment.save();
  }

  await linkedCredit.save();
}

    // Save Expense edit history.
    expense.editHistory = expense.editHistory || [];

    expense.editHistory.push({
      editedBy: user._id,
      editedByName: user.name || "Admin",
      editedByEmail: user.email || "",
      editedByRole: user.role || "admin",
      action: "update",
      changes,
      timestamp: new Date(),
    });

    await expense.save();

    // Notify SuperAdmins.
    try {
      const changedFieldNames = Object.keys(changes).join(", ");

      await notifySuperAdmins({
        title: "Expense Record Edited",
        message: `${user.name || "Admin"} (${user.role}) edited expense #${expense._id.toString().slice(-6)} [${expense.category} - ₹${expense.amount}]: Changed ${changedFieldNames}.`,
        type: "audit",
        link: "/superadmin",
      });
    } catch (notifErr) {
      console.error(
        "Error dispatching expense edit notification:",
        notifErr
      );
    }
  }

  return expense;
};

/**
 * Soft delete an expense with audit log,
 * Credit repayment synchronization & SuperAdmin notification.
 */
export const deleteExpenseRecord = async (id, user, reason) => {

   const trimmedReason = (reason || "").trim();

  if (trimmedReason.length < 4) {
    throw new Error(
      "Delete reason is required (minimum 4 characters)."
    );
  }
  const expense = await Expense.findOne({
    _id: id,
    isDeleted: { $ne: true },
  });

  if (!expense) {
    throw new Error("Expense record not found or already deleted");
  }

 let linkedCredit = null;
let linkedRepayment = null;
const deletionTime = new Date();

// Find linked Credit for Loan Payment.
if (expense.category === "Loan Payment") {
  linkedCredit = await Credit.findOne({
    "repaymentHistory.expenseId": expense._id,
  });

  if (linkedCredit) {
    // Find the exact repayment entry.
    linkedRepayment = linkedCredit.repaymentHistory.find(
      (repayment) =>
        String(repayment.expenseId) === String(expense._id)
    );

    // Soft delete the linked Payment entry.
    if (linkedRepayment?.paymentId) {
      const linkedPayment = await Payment.findOne({
        _id: linkedRepayment.paymentId,
        isDeleted: { $ne: true },
      });

      if (linkedPayment) {
        linkedPayment.isDeleted = true;
        linkedPayment.deletedAt = deletionTime;
        await linkedPayment.save();
      }
    }

    // Remove only this repayment from Credit history.
    linkedCredit.repaymentHistory =
      linkedCredit.repaymentHistory.filter(
        (repayment) =>
          String(repayment.expenseId) !== String(expense._id)
      );

    // Recalculate total repayment.
    const newTotalRepaid =
      linkedCredit.repaymentHistory.reduce(
        (total, repayment) =>
          total + Number(repayment.amount || 0),
        0
      );

    linkedCredit.totalRepaid = Number(
      newTotalRepaid.toFixed(2)
    );

    // Recalculate pending balance.
    linkedCredit.balance = Number(
      (
        Number(linkedCredit.borrowedAmount) -
        linkedCredit.totalRepaid
      ).toFixed(2)
    );

    // Update Credit status.
    linkedCredit.status =
      linkedCredit.balance === 0
        ? "settled"
        : linkedCredit.totalRepaid > 0
          ? "partially_repaid"
          : "active";

    await linkedCredit.save();
  }
}

  // Soft delete Expense.
  expense.isDeleted = true;
  // expense.deletedAt = new Date();
  expense.deletedAt = deletionTime;
  expense.deletedBy = user._id;
  expense.deletedByName = user.name || "Admin";
  expense.deletedByRole = user.role || "admin";

  // Preserve Expense audit history.
  expense.editHistory = expense.editHistory || [];

  expense.editHistory.push({
    editedBy: user._id,
    editedByName: user.name || "Admin",
    editedByEmail: user.email || "",
    editedByRole: user.role || "admin",
    action: "delete",
    reason: trimmedReason,
    changes: {
      status: {
        from: "active",
        to: "deleted",
      },
      deletedAmount: {
        from: expense.amount,
        to: 0,
      },
      category: {
        from: expense.category,
        to: expense.category,
      },
      company: {
        from: expense.company,
        to: expense.company,
      },
       deleteReason: {
        from: "",
        to: trimmedReason,
      },
    },
    timestamp: new Date(),
  });

  await expense.save();

  // Notify SuperAdmins.
  try {
    await notifySuperAdmins({
      title: "Expense Record Deleted",
      message: `${user.name || "Admin"} (${user.role}) deleted expense #${expense._id.toString().slice(-6)} of ₹${expense.amount} [${expense.category} - ${expense.company?.toUpperCase()}].Reason: ${trimmedReason}`,
      type: "audit",
      link: "/superadmin",
    });
  } catch (notifErr) {
    console.error(
      "Error dispatching expense delete notification:",
      notifErr
    );
  }

  return expense;
};

/**
 * Fetch unified financial cash flow overview (Income from Payments + Expenses)
 */
export const getFinancialOverviewData = async (query = {}) => {
  const {
    company = "all",
    startDate,
    endDate,
    type = "all",
    search = "",
    paymentMethod,
    gpayAccount,
    page = 1,
    limit = 20,
  } = query;

  // 1. Build Base Filters
  // const paymentDateFilter = {};
 const paymentDateFilter = {
  isDeleted: { $ne: true },
  $or: [
    { category: { $ne: "credit" } },
    { category: "credit", subCategory: { $ne: "Credit Repayment" } },
  ],
};
  const expenseDateFilter = { isDeleted: { $ne: true } };

  if (company && company !== "all") {
    paymentDateFilter.institution = company.toLowerCase().trim();
    expenseDateFilter.company = company.toLowerCase().trim();
  }

  if (paymentMethod && paymentMethod !== "all") {
    const pm = paymentMethod.toLowerCase().trim();
    if (pm === "nsib" || pm === "tsib" || pm === "other") {
      paymentDateFilter.paymentMethod = "gpay";
      expenseDateFilter.paymentMethod = "gpay";
      if (pm === "nsib") {
        paymentDateFilter.$or = [
          { gpayAccount: "nsib" },
          { gpayAccount: { $in: ["", null] }, institution: "nexus" }
        ];
        expenseDateFilter.$or = [
          { gpayAccount: "nsib" },
          { gpayAccount: { $in: ["", null] }, company: "nexus" }
        ];
      } else if (pm === "tsib") {
        paymentDateFilter.$or = [
          { gpayAccount: "tsib" },
          { gpayAccount: { $in: ["", null] }, institution: { $in: ["trycode", "", null] } }
        ];
        expenseDateFilter.$or = [
          { gpayAccount: "tsib" },
          { gpayAccount: { $in: ["", null] }, company: { $in: ["trycode", "", null] } }
        ];
      } else if (pm === "other") {
        paymentDateFilter.gpayAccount = "other";
        expenseDateFilter.gpayAccount = "other";
      }
    } else {
      paymentDateFilter.paymentMethod = pm;
      expenseDateFilter.paymentMethod = pm;
    }
  }

  if (gpayAccount && gpayAccount !== "all") {
    const ga = gpayAccount.toLowerCase().trim();
    if (ga === "nsib") {
      paymentDateFilter.$or = [
        { gpayAccount: "nsib" },
        { gpayAccount: { $in: ["", null] }, institution: "nexus" }
      ];
      expenseDateFilter.$or = [
        { gpayAccount: "nsib" },
        { gpayAccount: { $in: ["", null] }, company: "nexus" }
      ];
    } else if (ga === "tsib") {
      paymentDateFilter.$or = [
        { gpayAccount: "tsib" },
        { gpayAccount: { $in: ["", null] }, institution: { $in: ["trycode", "", null] } }
      ];
      expenseDateFilter.$or = [
        { gpayAccount: "tsib" },
        { gpayAccount: { $in: ["", null] }, company: { $in: ["trycode", "", null] } }
      ];
    } else {
      paymentDateFilter.gpayAccount = ga;
      expenseDateFilter.gpayAccount = ga;
    }
  }

  if (startDate || endDate) {
    const pRange = {};
    const eRange = {};
    if (startDate) {
      const s = parseISTStartOfDay(startDate);
      pRange.$gte = s;
      eRange.$gte = s;
    }
    if (endDate) {
      const e = parseISTEndOfDay(endDate);
      pRange.$lte = e;
      eRange.$lte = e;
    }
    paymentDateFilter.paymentDate = pRange;
    expenseDateFilter.date = eRange;
  }

  // 1b. Build Refund Date Filter
  const refundDateFilter = { isDeleted: { $ne: true } };
  if (company && company !== "all") {
    refundDateFilter.institution = company.toLowerCase().trim();
  }
  if (paymentMethod && paymentMethod !== "all") {
    const pm = paymentMethod.toLowerCase().trim();
    if (pm === "nsib" || pm === "tsib" || pm === "other") {
      refundDateFilter.paymentMethod = { $in: ["gpay", "bank"] };
      refundDateFilter.gpayAccount = pm;
    } else {
      refundDateFilter.paymentMethod = pm;
    }
  }
  if (gpayAccount && gpayAccount !== "all") {
    refundDateFilter.gpayAccount = gpayAccount.toLowerCase().trim();
  }
  if (startDate || endDate) {
    refundDateFilter.refundDate = {};
    if (startDate) {
      refundDateFilter.refundDate.$gte = parseISTStartOfDay(startDate);
    }
    if (endDate) {
      refundDateFilter.refundDate.$lte = parseISTEndOfDay(endDate);
    }
  }

  // 1c. Build Transfer Date Filter
  const transferDateFilter = { isDeleted: { $ne: true } };
  if (company && company !== "all") {
    transferDateFilter.institution = company.toLowerCase().trim();
  }
  if (paymentMethod && paymentMethod !== "all") {
    const pm = paymentMethod.toLowerCase().trim();
    if (pm === "nsib" || pm === "tsib" || pm === "other" || pm === "cash") {
      transferDateFilter.$or = [{ fromAccount: pm }, { toAccount: pm }];
    } else if (pm === "gpay" || pm === "bank") {
      transferDateFilter.$or = [
        { fromAccount: { $in: ["nsib", "tsib", "bank", "other"] } },
        { toAccount: { $in: ["nsib", "tsib", "bank", "other"] } },
      ];
    }
  }
  if (gpayAccount && gpayAccount !== "all") {
    const ga = gpayAccount.toLowerCase().trim();
    if (ga === "nsib" || ga === "tsib" || ga === "other") {
      transferDateFilter.$or = [{ fromAccount: ga }, { toAccount: ga }];
    }
  }
  if (startDate || endDate) {
    transferDateFilter.transferDate = {};
    if (startDate) {
      transferDateFilter.transferDate.$gte = parseISTStartOfDay(startDate);
    }
    if (endDate) {
      transferDateFilter.transferDate.$lte = parseISTEndOfDay(endDate);
    }
  }

  // 1d. Attach Search Filter Safely
  const attachOrCondition = (filterObj, orArray) => {
    if (!orArray || orArray.length === 0) return;
    if (filterObj.$or) {
      const existingOr = filterObj.$or;
      delete filterObj.$or;
      if (!filterObj.$and) filterObj.$and = [];
      filterObj.$and.push({ $or: existingOr }, { $or: orArray });
    } else if (filterObj.$and) {
      filterObj.$and.push({ $or: orArray });
    } else {
      filterObj.$or = orArray;
    }
  };

  if (search && search.trim()) {
    const sRegex = new RegExp(escapeRegex(search.trim()), "i");
    attachOrCondition(paymentDateFilter, [
      { memberName: sRegex },
      { remarks: sRegex },
      { category: sRegex },
      { staffname: sRegex },
    ]);
    attachOrCondition(expenseDateFilter, [
      { remark: sRegex },
      { category: sRegex },
      { createdByName: sRegex },
    ]);
    attachOrCondition(refundDateFilter, [
      { memberName: sRegex },
      { reason: sRegex },
      { remarks: sRegex },
      { refundedByName: sRegex },
      { category: sRegex },
    ]);
    attachOrCondition(transferDateFilter, [
      { remarks: sRegex },
      { transferredBy: sRegex },
      { fromAccount: sRegex },
      { toAccount: sRegex },
    ]);
  }

  // 2. Fetch Aggregated Statistics
  const now = new Date();
  const startOfMonth = getStartOfISTMonth(now);
  const startOfDay = getStartOfISTDay(now);

  const [
    incomeAllTime,
    incomeThisMonth,
    incomeToday,
    incomeByCompany,
    expenseAllTime,
    expenseThisMonth,
    expenseToday,
    expenseByCompany,
    paymentByAccount,
    expenseByAccount,
    transfersByAccount,
    refundAllTime,
    refundThisMonth,
    refundToday,
    refundByCompany,
    refundsByAccount,
  ] = await Promise.all([
    // Payments
    Payment.aggregate([
      { $match: paymentDateFilter },
      { $group: { _id: null, total: { $sum: "$paidAmount" }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { ...paymentDateFilter, paymentDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$paidAmount" } } },
    ]),
    Payment.aggregate([
      { $match: { ...paymentDateFilter, paymentDate: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: "$paidAmount" } } },
    ]),
    Payment.aggregate([
      { $match: paymentDateFilter },
      { $group: { _id: { $toLower: { $ifNull: ["$institution", "trycode"] } }, total: { $sum: "$paidAmount" } } },
    ]),

    // Expenses
    Expense.aggregate([
      { $match: expenseDateFilter },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      { $match: { ...expenseDateFilter, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.aggregate([
      { $match: { ...expenseDateFilter, date: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.aggregate([
      { $match: expenseDateFilter },
      { $group: { _id: { $toLower: { $ifNull: ["$company", "trycode"] } }, total: { $sum: "$amount" } } },
    ]),

    // Account Balance aggregations (Payments, Expenses, Transfers) - Filtered
    Payment.aggregate([
      { $match: paymentDateFilter },
      {
        $group: {
          _id: {
            method: { $toLower: { $ifNull: ["$paymentMethod", "cash"] } },
            gpay: { $toLower: { $ifNull: ["$gpayAccount", ""] } },
            inst: { $toLower: { $ifNull: ["$institution", "trycode"] } },
          },
          total: { $sum: "$paidAmount" },
        },
      },
    ]),
    Expense.aggregate([
      { $match: expenseDateFilter },
      {
        $group: {
          _id: {
            method: { $toLower: { $ifNull: ["$paymentMethod", "cash"] } },
            gpay: { $toLower: { $ifNull: ["$gpayAccount", ""] } },
            comp: { $toLower: { $ifNull: ["$company", "trycode"] } },
          },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transfer.aggregate([
      { $match: transferDateFilter },
      {
        $group: {
          _id: {
            from: { $toLower: { $ifNull: ["$fromAccount", ""] } },
            to: { $toLower: { $ifNull: ["$toAccount", ""] } },
          },
          total: { $sum: "$amount" },
        },
      },
    ]),

    // Refunds aggregations - Filtered
    Refund.aggregate([
      { $match: refundDateFilter },
      { $group: { _id: null, total: { $sum: "$refundAmount" }, count: { $sum: 1 } } },
    ]),
    Refund.aggregate([
      { $match: { ...refundDateFilter, refundDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$refundAmount" } } },
    ]),
    Refund.aggregate([
      { $match: { ...refundDateFilter, refundDate: { $gte: startOfDay } } },
      { $group: { _id: null, total: { $sum: "$refundAmount" } } },
    ]),
    Refund.aggregate([
      { $match: refundDateFilter },
      { $group: { _id: { $toLower: { $ifNull: ["$institution", "trycode"] } }, total: { $sum: "$refundAmount" } } },
    ]),
    Refund.aggregate([
      { $match: refundDateFilter },
      {
        $group: {
          _id: {
            method: { $toLower: { $ifNull: ["$paymentMethod", "cash"] } },
            gpay: { $toLower: { $ifNull: ["$gpayAccount", ""] } },
            inst: { $toLower: { $ifNull: ["$institution", "trycode"] } },
          },
          total: { $sum: "$refundAmount" },
        },
      },
    ]),
  ]);

  const totalIncome = incomeAllTime[0]?.total || 0;
  const totalExpense = expenseAllTime[0]?.total || 0;
  const totalRefund = refundAllTime[0]?.total || 0;
  const netBalance = totalIncome - totalExpense - totalRefund;

  const trycodeIncome = incomeByCompany.find((c) => (c._id || "").toLowerCase() === "trycode")?.total || 0;
  const trycodeExpense = expenseByCompany.find((c) => (c._id || "").toLowerCase() === "trycode")?.total || 0;
  const trycodeRefund = refundByCompany.find((c) => (c._id || "").toLowerCase() === "trycode")?.total || 0;

  const nexusIncome = incomeByCompany.find((c) => (c._id || "").toLowerCase() === "nexus")?.total || 0;
  const nexusExpense = expenseByCompany.find((c) => (c._id || "").toLowerCase() === "nexus")?.total || 0;
  const nexusRefund = refundByCompany.find((c) => (c._id || "").toLowerCase() === "nexus")?.total || 0;

  // Real-time Account Balance Math (Income - Expense +/- Transfers - Refunds)
  let cashBalance = 0;
  let nsibBalance = 0;
  let tsibBalance = 0;
  let otherBalance = 0;

  paymentByAccount.forEach((p) => {
    const m = (p._id?.method || "").toLowerCase();
    const g = (p._id?.gpay || "").toLowerCase();
    const inst = (p._id?.inst || "").toLowerCase();
    const amt = p.total || 0;

    if (m === "cash") {
      cashBalance += amt;
    } else if (m === "gpay" || m === "bank") {
      if (g === "nsib" || (!g && inst === "nexus")) {
        nsibBalance += amt;
      } else if (g === "tsib" || (!g && inst !== "nexus")) {
        tsibBalance += amt;
      } else {
        otherBalance += amt;
      }
    } else {
      otherBalance += amt;
    }
  });

  expenseByAccount.forEach((e) => {
    const m = (e._id?.method || "").toLowerCase();
    const g = (e._id?.gpay || "").toLowerCase();
    const comp = (e._id?.comp || "").toLowerCase();
    const amt = e.total || 0;

    if (m === "cash") {
      cashBalance -= amt;
    } else if (m === "gpay" || m === "bank") {
      if (g === "nsib" || (!g && comp === "nexus")) {
        nsibBalance -= amt;
      } else if (g === "tsib" || (!g && comp !== "nexus")) {
        tsibBalance -= amt;
      } else {
        otherBalance -= amt;
      }
    } else {
      otherBalance -= amt;
    }
  });

  transfersByAccount.forEach((t) => {
    const from = (t._id?.from || "").toLowerCase();
    const to = (t._id?.to || "").toLowerCase();
    const amt = t.total || 0;

    if (from === "cash") cashBalance -= amt;
    else if (from === "nsib") nsibBalance -= amt;
    else if (from === "tsib") tsibBalance -= amt;
    else otherBalance -= amt;

    if (to === "cash") cashBalance += amt;
    else if (to === "nsib") nsibBalance += amt;
    else if (to === "tsib") tsibBalance += amt;
    else otherBalance += amt;
  });

  refundsByAccount.forEach((r) => {
    const m = (r._id?.method || "").toLowerCase();
    const g = (r._id?.gpay || "").toLowerCase();
    const inst = (r._id?.inst || "").toLowerCase();
    const amt = r.total || 0;

    if (m === "cash") {
      cashBalance -= amt;
    } else if (m === "gpay" || m === "bank") {
      if (g === "nsib" || (!g && inst === "nexus")) {
        nsibBalance -= amt;
      } else if (g === "tsib" || (!g && inst !== "nexus")) {
        tsibBalance -= amt;
      } else {
        otherBalance -= amt;
      }
    } else {
      otherBalance -= amt;
    }
  });

  let totalTransferred = 0;
  let cashToBankTransferred = 0;
  transfersByAccount.forEach((t) => {
    const from = (t._id?.from || "").toLowerCase();
    const to = (t._id?.to || "").toLowerCase();
    const amt = t.total || 0;
    totalTransferred += amt;
    if (from === "cash" && ["nsib", "tsib", "bank"].includes(to)) {
      cashToBankTransferred += amt;
    }
  });

  const summary = {
    totalIncome,
    totalExpense,
    totalRefund,
    netBalance,
    transfers: {
      totalAmount: totalTransferred,
      cashToBank: cashToBankTransferred,
    },
    accountBalances: {
      cash: cashBalance,
      nsib: nsibBalance,
      tsib: tsibBalance,
      other: otherBalance,
    },
    thisMonth: {
      income: incomeThisMonth[0]?.total || 0,
      expense: expenseThisMonth[0]?.total || 0,
      refund: refundThisMonth[0]?.total || 0,
      net: (incomeThisMonth[0]?.total || 0) - (expenseThisMonth[0]?.total || 0) - (refundThisMonth[0]?.total || 0),
    },
    today: {
      income: incomeToday[0]?.total || 0,
      expense: expenseToday[0]?.total || 0,
      refund: refundToday[0]?.total || 0,
      net: (incomeToday[0]?.total || 0) - (expenseToday[0]?.total || 0) - (refundToday[0]?.total || 0),
    },
    byCompany: {
      trycode: {
        income: trycodeIncome,
        expense: trycodeExpense,
        refund: trycodeRefund,
        net: trycodeIncome - trycodeExpense - trycodeRefund,
      },
      nexus: {
        income: nexusIncome,
        expense: nexusExpense,
        refund: nexusRefund,
        net: nexusIncome - nexusExpense - nexusRefund,
      },
    },
  };

  // 3. Fetch Combined Transactions (Filtered & Sorted)
  const transactions = [];

  // Fetch Income Payments if type !== 'expense' && type !== 'transfer'
  if (type !== "expense" && type !== "transfer") {
    const pFilter = { ...paymentDateFilter };
    const payments = await Payment.find(pFilter)
      .sort({ paymentDate: -1 })
      .limit(1000)
      .lean();

    payments.forEach((p) => {
      transactions.push({
        id: p._id,
        date: p.paymentDate || p._id.getTimestamp(),
        type: "income",
        category: p.category === "credit" ? "Loan / Borrowing" : (p.category ? `Fee / ${p.category}` : "Fee Collection"),
        company: p.institution?.toLowerCase() || "trycode",
        amount: p.paidAmount || 0,
        paymentMethod: p.paymentMethod || "cash",
        gpayAccount: p.gpayAccount || (p.paymentMethod === "gpay" || p.paymentMethod === "bank" ? (p.institution?.toLowerCase() === "nexus" ? "nsib" : "tsib") : ""),
        otherAccount: p.otherAccount || "",
        remark: p.remarks || (p.memberName ? `Received from ${p.memberName}` : ""),
        partyName: p.memberName || "",
        recordedBy: p.staffname || "Staff",
        createdAt: p.createdAt || p.addedDate || (p._id && typeof p._id.getTimestamp === 'function' ? p._id.getTimestamp() : p.paymentDate),
      });
    });
  }

  // Fetch Expenses if type !== 'income' && type !== 'transfer'
  if (type !== "income" && type !== "transfer") {
    const eFilter = { ...expenseDateFilter };
    const expenses = await Expense.find(eFilter)
      .sort({ date: -1 })
      .limit(1000)
      .lean();

    expenses.forEach((e) => {
      transactions.push({
        id: e._id,
        date: e.date,
        type: "expense",
        category: e.category,
        company: e.company?.toLowerCase() || "trycode",
        amount: e.amount || 0,
        paymentMethod: e.paymentMethod || "cash",
        gpayAccount: e.gpayAccount || (e.paymentMethod === "gpay" ? (e.company?.toLowerCase() === "nexus" ? "nsib" : "tsib") : ""),
        otherAccount: e.otherAccount || "",
        remark: e.remark || "",
        partyName: e.category === "Loan Payment" && e.remark ? (e.remark.match(/\((.*?)\)/)?.[1] || "Loan Repayment") : "",
        recordedBy: e.createdByName || "Staff",
        createdAt: e.createdAt || (e._id && typeof e._id.getTimestamp === 'function' ? e._id.getTimestamp() : e.date),
      });
    });
  }

  // Fetch Internal Transfers if type !== 'income' && type !== 'expense'
  if (type !== "income" && type !== "expense") {
    const tFilter = { ...transferDateFilter };
    const transfers = await Transfer.find(tFilter)
      .sort({ transferDate: -1 })
      .limit(1000)
      .lean();

    transfers.forEach((t) => {
      transactions.push({
        id: t._id,
        date: t.transferDate || t.createdAt,
        type: "transfer",
        category: `Transfer (${t.fromAccount.toUpperCase()} ➔ ${t.toAccount.toUpperCase()})`,
        company: t.institution?.toLowerCase() || "trycode",
        amount: t.amount || 0,
        paymentMethod: `${t.fromAccount} ➔ ${t.toAccount}`,
        fromAccount: t.fromAccount,
        toAccount: t.toAccount,
        fromOtherDetails: t.fromOtherDetails || "",
        toOtherDetails: t.toOtherDetails || "",
        formattedPathway: `${t.fromAccount.toUpperCase()} ➔ ${t.toAccount.toUpperCase()}`,
        gpayAccount: t.toAccount === "nsib" ? "nsib" : (t.toAccount === "tsib" ? "tsib" : ""),
        otherAccount: t.toOtherDetails || "",
        remark: t.remarks || `Internal Transfer: ${t.fromAccount.toUpperCase()} to ${t.toAccount.toUpperCase()}`,
        partyName: `Internal Transfer`,
        recordedBy: t.transferredBy || "Staff",
        createdAt: t.createdAt || (t._id && typeof t._id.getTimestamp === 'function' ? t._id.getTimestamp() : t.transferDate),
      });
    });
  }

  // Fetch Refunds if type !== 'income' && type !== 'expense' && type !== 'transfer'
  if (type !== "income" && type !== "expense" && type !== "transfer") {
    const rFilter = { ...refundDateFilter };
    const refunds = await Refund.find(rFilter)
      .sort({ refundDate: -1 })
      .limit(1000)
      .lean();

    refunds.forEach((r) => {
      transactions.push({
        id: r._id,
        date: r.refundDate || r.createdAt,
        type: "refund",
        category: r.category ? `Refund / ${r.category}` : "Fee Refund",
        company: r.institution?.toLowerCase() || "trycode",
        amount: r.refundAmount || 0,
        paymentMethod: r.paymentMethod || "cash",
        gpayAccount: r.gpayAccount || (r.paymentMethod === "gpay" || r.paymentMethod === "bank" ? (r.institution?.toLowerCase() === "nexus" ? "nsib" : "tsib") : ""),
        otherAccount: r.otherAccount || "",
        remark: r.reason ? `Refund: ${r.reason}` : "Payment Refund",
        partyName: r.memberName || "",
        recordedBy: r.refundedByName || "Staff",
        paymentId: r.paymentId,
        createdAt: r.createdAt || r.refundDate,
      });
    });
  }

  // Sort combined transactions descending by date with tie-breaker
  transactions.sort((a, b) => {
    const timeA = new Date(a.date).getTime();
    const timeB = new Date(b.date).getTime();
    if (timeA !== timeB) return timeB - timeA;
    const createA = new Date(a.createdAt || a.date).getTime();
    const createB = new Date(b.createdAt || b.date).getTime();
    return createB - createA;
  });

  // Pagination
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const total = transactions.length;
  const paginatedTransactions = transactions.slice(
    (pageNum - 1) * limitNum,
    pageNum * limitNum
  );

  return {
    summary,
    transactions: paginatedTransactions,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      limit: limitNum,
    },
  };
};
