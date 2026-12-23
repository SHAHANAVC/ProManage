import Payment from "../models/Payment.js";
import Student from "../models/Student.js";
import Credit from "../models/Credit.js";
import { getChangedFields } from "../utils/getChangedFields.js";
import { recordPaymentTransaction, calculateClientExpectedTotal } from "../services/paymentService.js";
import { notifySuperAdmins } from "./notificationController.js";
import { parseISTStartOfDay, parseISTEndOfDay, normalizeISTDate } from "../utils/dateUtils.js";
import Expense from "../models/Expense.js";

// In-memory cache to prevent duplicate multi-click submissions (within 3 seconds)
const recentPaymentSubmissions = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of recentPaymentSubmissions.entries()) {
    if (now - timestamp > 10000) {
      recentPaymentSubmissions.delete(key);
    }
  }
}, 10000).unref();

export const recordPayment = async (req, res) => {
  try {
    const { id, paidAmount, paymentMethod, category, payerName, memberName } = req.body;

    const isThirdParty = category === "third_party";
    if (!isThirdParty && (!id || !paidAmount || !paymentMethod)) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    if (isThirdParty && (!paidAmount || !paymentMethod || (!payerName?.trim() && !memberName?.trim()))) {
      return res.status(400).json({ success: false, message: "Missing required fields for third party income" });
    }

    // Prevent double-click / rapid duplicate submissions
    const identityKey = id || payerName || memberName || "third_party";
    const submissionKey = `${req.user?._id || req.body.staffemail || "user"}_${identityKey}_${paidAmount}_${category || ""}`;
    const now = Date.now();
    if (recentPaymentSubmissions.has(submissionKey) && now - recentPaymentSubmissions.get(submissionKey) < 3000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate payment submission detected. Please wait a moment.",
      });
    }
    recentPaymentSubmissions.set(submissionKey, now);

    // Guarantee that staff name is the authenticated user's actual name
    const staffname = req.user?.name || req.body.staffname || "Staff";
    const staffemail = req.user?.email || req.body.staffemail || "";

    const result = await recordPaymentTransaction({
      ...req.body,
      staffname,
      staffemail,
    });

    const targetDesc = isThirdParty 
      ? (result.payment?.memberName || payerName || 'Third Party Income') 
      : (result.payment?.formId || result.payment?.groupNo || req.body.id || 'Client');
    const methodDesc = paymentMethod === "split" && req.body.splitDetails 
      ? `Split: ₹${req.body.splitDetails.cashAmount} Cash + ₹${req.body.splitDetails.onlineAmount} ${(req.body.splitDetails.onlineMethod || 'online').toUpperCase()}`
      : paymentMethod;

    await notifySuperAdmins({
      title: isThirdParty ? `Income Recorded: ₹${paidAmount} 💰` : `Payment Recorded: ₹${paidAmount} 💰`,
      message: `${staffname} recorded ${isThirdParty ? 'income' : 'payment'} of ₹${paidAmount} (${methodDesc}) for ${targetDesc}`,
      type: "payment",
      link: isThirdParty ? "/admin/payment" : "/admin/students",
      excludeUser: req.user?._id

    });

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment: result.payment,
      payments: result.payments,
      paymentInfo: result.paymentInfo,
      registrationPaymentInfo: result.paymentInfo,
    });
  } catch (error) {
    console.error("Payment recording error:", error);
    res.status(500).json({ success: false, message: error.message || "Server Error" });
  }
};

// Deterministic sort helpers: Ascending (oldest to newest) & Descending (newest to oldest)
export const sortPaymentsAscending = (a, b) => {
  const dateA = new Date(a.paymentDate).toISOString().slice(0, 10);
  const dateB = new Date(b.paymentDate).toISOString().slice(0, 10);
  if (dateA !== dateB) return dateA.localeCompare(dateB);

  const timeA = new Date(a.createdAt || a.addedDate || a.paymentDate).getTime();
  const timeB = new Date(b.createdAt || b.addedDate || b.paymentDate).getTime();
  if (timeA !== timeB) return timeA - timeB;

  return String(a._id || '').localeCompare(String(b._id || ''));
};

export const sortPaymentsDescending = (a, b) => {
  const dateA = new Date(a.paymentDate).toISOString().slice(0, 10);
  const dateB = new Date(b.paymentDate).toISOString().slice(0, 10);
  if (dateB !== dateA) return dateB.localeCompare(dateA);

  const timeA = new Date(a.createdAt || a.addedDate || a.paymentDate).getTime();
  const timeB = new Date(b.createdAt || b.addedDate || b.paymentDate).getTime();
  if (timeB !== timeA) return timeB - timeA;

  return String(b._id || '').localeCompare(String(a._id || ''));
};

export const getAllPayments = async (req, res) => {
  console.log('📥 Received payment fetch request');
  console.log('Query Params:', req.query);
  
  try {
    const { startDate, endDate, page, limit, clientId, category } = req.query;
    const filter = {
  isDeleted: { $ne: true }
};

    if (clientId) {
      filter.clientId = clientId;
    }

    if (category) {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.paymentDate = {};
      
      if (startDate) {
        filter.paymentDate.$gte = parseISTStartOfDay(startDate);
      }

      if (endDate) {
        filter.paymentDate.$lte = parseISTEndOfDay(endDate);
      }
    }

    console.log("Filter:", filter);

    const payments = await Payment.find(filter).sort({ paymentDate: -1, createdAt: -1, _id: -1 }).lean();
    console.log("Payments found:", payments.length);

    // Fetch linked Credit records
const creditIds = payments
  .filter(p => p.category === "credit" && p.creditId)
  .map(p => p.creditId);

const credits = creditIds.length
  ? await Credit.find({ creditId: { $in: creditIds } }).lean()
  : [];

const creditMap = {};
credits.forEach(credit => {
  creditMap[credit.creditId] = credit;
});

    if (!payments.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: []
      });
    }

    // Ensure intra-day sequence is deterministically sorted newest first
    payments.sort(sortPaymentsDescending);

    // Enhance payments with fees and balance if missing
    const formIds = payments.filter(p => p.formId).map(p => p.formId);
    const groupNos = payments.filter(p => p.groupNo).map(p => p.groupNo);

    let students = [];
    if (formIds.length > 0 || groupNos.length > 0) {
      const orConditions = [];
      if (formIds.length > 0) orConditions.push({ formId: { $in: formIds } });
      if (groupNos.length > 0) orConditions.push({ groupNo: { $in: groupNos } });
      
      students = await Student.find({ $or: orConditions });
    }

    const studentMap = {};
    students.forEach(student => {
      if (student.formId) studentMap[student.formId.toLowerCase()] = student;
      if (student.groupNo) studentMap[student.groupNo.toLowerCase()] = student;
    });

    // Fetch ALL payments for these student formIds/groupNos to calculate exact running balances
    let allRelatedPayments = [];
    if (formIds.length > 0 || groupNos.length > 0) {
      const orConditions = [];
      if (formIds.length > 0) orConditions.push({ formId: { $in: formIds } });
      if (groupNos.length > 0) orConditions.push({ groupNo: { $in: groupNos } });
      
     allRelatedPayments = await Payment.find({
  $and: [
    { $or: orConditions },
    { isDeleted: { $ne: true } }
  ]
}).sort({ paymentDate: 1, createdAt: 1, _id: 1 });
    }

    // Group all payments by student key (formId/groupNo) or clientId
    const paymentsByStudent = {};
    allRelatedPayments.forEach(p => {
      const key = p.clientId ? p.clientId.toString() : (p.formId || p.groupNo || "").toLowerCase();
      if (!paymentsByStudent[key]) {
        paymentsByStudent[key] = [];
      }
      paymentsByStudent[key].push(p);
    });

    // Also fetch clients for these payments
    const clientIds = payments.filter(p => p.clientId).map(p => p.clientId);
    let clients = [];
    if (clientIds.length > 0) {
      const Client = await import('../models/Client.js').then(m => m.default).catch(e => null);
      if (Client) {
        clients = await Client.find({ _id: { $in: clientIds } });
      }
    }
    const clientMap = {};
    clients.forEach(c => clientMap[c._id.toString()] = c);

    // Fetch all related client payments
    if (clientIds.length > 0) {
const allClientPayments = await Payment.find({
  clientId: { $in: clientIds },
  isDeleted: { $ne: true }
}).sort({ paymentDate: 1, createdAt: 1, _id: 1 });
      allClientPayments.forEach(p => {
        const key = p.clientId.toString();
        if (!paymentsByStudent[key]) paymentsByStudent[key] = [];
        // Only push if not already in array (just in case)
        if (!paymentsByStudent[key].find(existing => existing._id.toString() === p._id.toString())) {
          paymentsByStudent[key].push(p);
        }
      });
    }

    // Sort every group in strict chronological ascending order before computing running balance
    Object.keys(paymentsByStudent).forEach(k => {
      paymentsByStudent[k].sort(sortPaymentsAscending);
    });

    // Calculate chronological running balance for each payment
    const computedBalances = {};
    const computedFees = {};
    Object.keys(paymentsByStudent).forEach(key => {
      const student = studentMap[key];
      const client = clientMap[key];
      const firstPayment = paymentsByStudent[key][0];
      
      let totalFees = 25000;
      if (student) {
        totalFees = student.fees;
      } else if (client) {
        totalFees = client.billingType === "monthly" ? calculateClientExpectedTotal(client) : (client.projectCost || 0);
      } else if (firstPayment && firstPayment.fees) {
        totalFees = firstPayment.fees;
      }

      let remaining = totalFees;
      
      paymentsByStudent[key].forEach(p => {
        remaining = Math.max(remaining - (p.paidAmount || 0) - (p.discount || 0), 0);
        
        computedBalances[p._id.toString()] = remaining;
        computedFees[p._id.toString()] = totalFees;
      });
    });

    const enhancedPayments = payments.map(p => {
      const paymentObj = typeof p.toObject === 'function' ? p.toObject() : { ...p };
      const pIdStr = paymentObj._id.toString();
      // Attach linked Credit details
if (paymentObj.category === "credit") {
  const credit = creditMap[paymentObj.creditId];

  if (credit) {
    paymentObj.status = credit.status;
    paymentObj.creditBalance = credit.balance;
    paymentObj.creditBorrowedAmount = credit.borrowedAmount;
    paymentObj.creditTotalRepaid = credit.totalRepaid;
    paymentObj.lenderName = credit.lenderName;

    // Individual repayment records
    paymentObj.creditRepayments = credit.repaymentHistory || [];
  }
}
      const key = paymentObj.clientId ? paymentObj.clientId.toString() : (paymentObj.formId || paymentObj.groupNo || "").toLowerCase();
      const student = studentMap[key];
      const client = clientMap[key];
      
      if (paymentObj.category === "third_party") {
        paymentObj.fees = paymentObj.paidAmount;
        paymentObj.balance = 0;
      } else {
        paymentObj.fees = computedFees[pIdStr] !== undefined ? computedFees[pIdStr] : (paymentObj.fees || 0);
        paymentObj.balance = computedBalances[pIdStr] !== undefined ? computedBalances[pIdStr] : (paymentObj.balance || 0);
      }
      
      if (!paymentObj.memberName || paymentObj.memberName === "N/A") {
        if (student) {
          paymentObj.memberName = student.category === "project"
            ? (student.groupMembers?.[0]?.name || "N/A")
            : (student.name || "N/A");
        } else if (client) {
          paymentObj.memberName = client.clientName || "N/A";
        }
      }
      
      if (student) {
        paymentObj.projectStatus = student.projectStatus || "N/A";
        paymentObj.completionPercentage = student.completionPercentage || 0;
        paymentObj.projectName = student.projectName || student.course || "N/A";
        paymentObj.college = student.college || student.qualification || "N/A";
        paymentObj.phoneNumber = student.category === "project"
          ? (student.groupMembers?.[0]?.phone || student.phone || "N/A")
          : (student.phone || "N/A");
      } else if (client) {
        paymentObj.projectStatus = client.status || "N/A";
        paymentObj.projectName = client.projectName || "N/A";
        paymentObj.college = "N/A";
        paymentObj.phoneNumber = client.phoneNumber || "N/A";
      } else {
        paymentObj.projectStatus = "N/A";
        paymentObj.projectName = "N/A";
        paymentObj.college = "N/A";
        paymentObj.phoneNumber = "N/A";
      }

      return paymentObj;
    });

    if (page || limit) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      const startIndex = (pageNum - 1) * limitNum;
      const paginatedData = enhancedPayments.slice(startIndex, startIndex + limitNum);

      return res.status(200).json({
        success: true,
        count: paginatedData.length,
        total: enhancedPayments.length,
        totalPages: Math.ceil(enhancedPayments.length / limitNum),
        currentPage: pageNum,
        data: paginatedData
      });
    }

    return res.status(200).json({
      success: true,
      count: enhancedPayments.length,
      data: enhancedPayments
    });

  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const recalculateTargetPaymentInfo = async ({ formId, groupNo, clientId, category }) => {
  try {
    if (category === 'client' || clientId) {
      const Client = await import('../models/Client.js').then(m => m.default).catch(() => null);
      if (!Client || !clientId) return;

      const clientRecord = await Client.findById(clientId);
      if (!clientRecord) return;

      const payments = await Payment.find({ clientId , isDeleted: { $ne: true } });
      const totalPaid = payments.reduce((sum, p) => sum + Math.max(0, (p.paidAmount || 0) - (p.refundedAmount || 0)), 0);
      const totalDiscount = payments.reduce((sum, p) => sum + (p.discount || 0), 0);

      let balance = 0;
      if (clientRecord.billingType === "monthly") {
        const expectedTotal = calculateClientExpectedTotal(clientRecord);
        balance = Math.max(0, expectedTotal - totalPaid - totalDiscount);
      } else {
        balance = Math.max(0, (clientRecord.projectCost || 0) - totalPaid - totalDiscount);
      }

      clientRecord.paymentInfo = {
        totalPaid,
        totalDiscount,
        balance,
        lastPaymentDate: payments.length ? [...payments].sort(sortPaymentsDescending)[0].paymentDate : null
      };
      await clientRecord.save();
    } else if (formId || groupNo) {
      const student = await Student.findOne({
        $or: [
          ...(formId ? [{ formId }] : []),
          ...(groupNo ? [{ groupNo }] : [])
        ]
      });

      if (!student) return;

      const filterConditions = [];
      if (student.formId) filterConditions.push({ formId: student.formId });
      if (student.groupNo) filterConditions.push({ groupNo: student.groupNo });

      const payments = filterConditions.length ? await Payment.find({ $and: [
        { $or: filterConditions },
        { isDeleted: { $ne: true } }
      ] }) : [];
      const totalPaid = payments.reduce((sum, p) => sum + Math.max(0, (p.paidAmount || 0) - (p.refundedAmount || 0)), 0);
      const totalDiscount = payments.reduce((sum, p) => sum + (p.discount || 0), 0);
      const balance = Math.max((student.fees || 0) - totalPaid - totalDiscount, 0);

      student.paymentInfo = {
        totalPaid,
        totalDiscount,
        balance,
        lastPaymentDate: payments.length ? [...payments].sort(sortPaymentsDescending)[0].paymentDate : null
      };

      if (totalPaid + totalDiscount < (student.fees || 0)) {
        student.paymentStatus = "pending";
      } else {
        student.paymentStatus = "completed";
      }

      await student.save();
    }
  } catch (err) {
    console.error("Error recalculating target payment info:", err);
  }
};

export const updatePayment = async (req, res) => {
  try {
    const userRole = (req.user?.role || "").toLowerCase();
    if (!req.user || !["superadmin", "admin"].includes(userRole)) {
      return res.status(403).json({ message: "Access denied. Only Super Admin and Admin can edit payments." });
    }

    const { id } = req.params;
    const {
      paidAmount,
      paymentMethod,
      gpayAccount,
      otherAccount,
      discount,
      discountReason,
      remarks,
      editReason,
      reason,
      memberName,
      memberEmail,
      formId,
      groupNo,
      clientId,
      category,
      institution,
      paymentDate
    } = req.body;

    if (!paidAmount || Number(paidAmount) <= 0 || !paymentMethod) {
      return res.status(400).json({ message: "Valid paid amount and payment method are required." });
    }

    const trimmedEditReason = String(editReason ?? reason ?? "").trim();
    if (!trimmedEditReason || trimmedEditReason.length < 3) {
      return res.status(400).json({ message: "Edit remark / reason is mandatory (at least 3 characters)." });
    }

    const discountVal = discount ? Number(discount) : 0;
    if (discountVal > 0 && !discountReason) {
      return res.status(400).json({ message: "Discount reason is mandatory when discount is applied" });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ message: "Payment record not found." });
    }

    const oldTarget = {
      formId: payment.formId,
      groupNo: payment.groupNo,
      clientId: payment.clientId ? payment.clientId.toString() : null,
      category: payment.category
    };

    const oldData = payment.toObject();

    payment.paidAmount = Number(paidAmount);
    payment.paymentMethod = paymentMethod;
    if (paymentMethod === "gpay") {
      if (gpayAccount !== undefined) payment.gpayAccount = gpayAccount;
      if (otherAccount !== undefined) payment.otherAccount = gpayAccount === "other" ? (otherAccount || "").trim() : "";
    } else {
      payment.gpayAccount = "";
      payment.otherAccount = "";
    }
    payment.discount = discountVal;
    payment.discountReason = discountReason || "";
    payment.remarks = remarks || "";
    if (memberName) payment.memberName = memberName;
    if (memberEmail) payment.memberEmail = memberEmail;
    if (institution) payment.institution = institution;
    if (category) payment.category = category;
    if (paymentDate) {
      const existingISTDate = payment.paymentDate
        ? new Date(payment.paymentDate).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
        : "";
      if (String(paymentDate).trim() !== existingISTDate) {
        payment.paymentDate = normalizeISTDate(paymentDate);
      }
    }

    if (clientId !== undefined) payment.clientId = clientId || null;
    if (formId !== undefined) payment.formId = formId || "";
    if (groupNo !== undefined) payment.groupNo = groupNo || "";

    if (payment.category === "third_party") {
      payment.fees = Number(paidAmount);
      payment.balance = 0;
    }

    const changes = getChangedFields(oldData, payment.toObject());
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ success: false, message: "No changes were made to update." });
    }

    payment.editHistory = payment.editHistory || [];
    payment.editHistory.push({
      editedBy: req.user._id || req.user.id,
      editedByName: req.user.name || (userRole === "admin" ? "Admin" : "SuperAdmin"),
      editedByEmail: req.user.email || "",
      editedByRole: req.user.role || "",
      reason: trimmedEditReason,
      changes,
      action: "update",
      timestamp: new Date()
    });

    await payment.save();

    const newTarget = {
      formId: payment.formId,
      groupNo: payment.groupNo,
      clientId: payment.clientId ? payment.clientId.toString() : null,
      category: payment.category
    };

    await recalculateTargetPaymentInfo(newTarget);

    const targetChanged = (oldTarget.clientId !== newTarget.clientId) ||
      (oldTarget.formId !== newTarget.formId) ||
      (oldTarget.groupNo !== newTarget.groupNo);

    if (targetChanged) {
      await recalculateTargetPaymentInfo(oldTarget);
    }

    // Notify SuperAdmins about payment update along with editor and reason
    await notifySuperAdmins({
      title: `Payment Updated: ₹${paidAmount} 💳`,
      message: `${req.user?.name || 'Admin'} (${req.user?.role || userRole}) updated payment #${id} (New Amount: ₹${paidAmount}, Method: ${paymentMethod}) for ${payment.formId || payment.groupNo || payment.memberName || 'Client'}. Remark: "${trimmedEditReason}"`,
      type: "payment",
      link: "edit-logs",
      excludeUser: req.user?._id

    });

    return res.status(200).json({
      success: true,
      message: "Payment updated successfully",
      payment
    });

  } catch (error) {
    console.error("Error updating payment:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};



export const deletePayment = async (req, res) => {
  try {
    const userRole = (req.user?.role || "").toLowerCase();

    if (!req.user || !["superadmin", "admin"].includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only Super Admin can delete payments."
      });
    }

    const { id } = req.params;
    const reason = String(req.body?.reason || "").trim();

    if (reason.length < 4) {
      return res.status(400).json({
        success: false,
        message: "Deletion reason is mandatory (minimum 4 characters)."
      });
    }

    const payment = await Payment.findById(id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found."
      });
    }

    if (payment.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "Payment is already deleted."
      });
    }

    if (
      (payment.refundedAmount && payment.refundedAmount > 0) ||
      (payment.refundHistory && payment.refundHistory.length > 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a payment that has processed refunds. Please revert active refunds first."
      });
    }

    const deletedAt = new Date();

    const targetInfo = {
      formId: payment.formId,
      groupNo: payment.groupNo,
      clientId: payment.clientId
        ? payment.clientId.toString()
        : null,
      category: payment.category
    };

    const deletedAmount = payment.paidAmount;
    const targetDesc =
      payment.formId || payment.groupNo || payment.memberName || "Client";

    // Credit deletion details for audit log.
    let creditDeletionDetails = null;

    // Only process linked Credit records.
    if (payment.category === "credit") {
      const creditConditions = [
        { incomePaymentId: payment._id }
      ];

      if (payment.creditId) {
        creditConditions.push({ creditId: payment.creditId });
      }

      const credit = await Credit.findOne({
        $or: creditConditions
      });

      if (!credit) {
        return res.status(404).json({
          success: false,
          message: "Linked Credit record not found. Payment was not deleted."
        });
      }

    const repaymentHistory = credit.repaymentHistory || [];

const expenseIds = [
  ...new Set(
    repaymentHistory
      .map((item) => item.expenseId?.toString())
      .filter(Boolean)
  ),
];

// Find both new and old repayment Expense records.
const repaymentExpenses = await Expense.find({
  $or: [
    { creditId: credit.creditId },
    { _id: { $in: expenseIds } },
  ],
  isDeleted: { $ne: true },
});
      creditDeletionDetails = {
        creditId: credit.creditId,
        lenderName: credit.lenderName,
        borrowedAmount: credit.borrowedAmount,
        totalRepaid: credit.totalRepaid,
        balance: credit.balance,
         status: credit.status,
        repaymentCount: repaymentHistory.length,
        repaymentExpenseIds: expenseIds.map(id => id.toString())
      };

    // Soft-delete repayment Expenses without creating individual audit logs.
await Expense.updateMany(
  {
    _id: { $in: repaymentExpenses.map(expense => expense._id) },
    isDeleted: { $ne: true },
  },
  {
    $set: {
      isDeleted: true,
      deletedAt,
      deletedBy: req.user._id || req.user.id,
      deletedByName: req.user.name || "SuperAdmin",
      deletedByRole: req.user.role || "superAdmin",
    },
  }
);

      // Keep Credit record and reset only repayment details.
      credit.totalRepaid = 0;
      credit.balance = credit.borrowedAmount;
      credit.status = "active";
      credit.repaymentHistory = [];
      credit.lastRepaymentSequence = 0;


      await credit.save();

      // Store before/after values for audit log.
      creditDeletionDetails.newTotalRepaid = 0;
      creditDeletionDetails.newBalance = credit.borrowedAmount;
      creditDeletionDetails.newStatus = "active";

      // Save one consolidated deletion audit log in the original Payment.
const changes = {
  isDeleted: {
    from: false,
    to: false
  },
  deletedAt: {
    from: null,
    to: deletedAt
  },
  creditRecord: {
    from: {
      borrowedAmount: creditDeletionDetails.borrowedAmount,
      totalRepaid: creditDeletionDetails.totalRepaid,
      balance: creditDeletionDetails.balance,
    },
    to: {
      borrowedAmount: creditDeletionDetails.borrowedAmount,
      totalRepaid: 0,
      balance: credit.borrowedAmount,
    }
  },
  repaymentExpenses: {
    from: repaymentExpenses.length,
    to: 0
  }
};

payment.editHistory = payment.editHistory || [];

payment.editHistory.push({
  editedBy: req.user._id || req.user.id,
  editedByName: req.user.name || "SuperAdmin",
  editedByEmail: req.user.email || "",
  editedByRole: req.user.role || "superAdmin",
  reason,
  changes,
  action: "delete",
  timestamp: deletedAt
});

await payment.save();
    }

    // Soft-delete only non-credit payments.
// Keep original Borrowing Payment active.
if (payment.category !== "credit") {
  payment.isDeleted = true;
  payment.deletedAt = deletedAt;

  payment.editHistory = payment.editHistory || [];

  const changes = {
    isDeleted: {
      from: false,
      to: true
    },
    deletedAt: {
      from: null,
      to: deletedAt
    }
  };

  payment.editHistory.push({
    editedBy: req.user._id || req.user.id,
    editedByName: req.user.name || "SuperAdmin",
    editedByEmail: req.user.email || "",
    editedByRole: req.user.role || "",
    reason,
    changes,
    action: "delete",
    timestamp: deletedAt
  });

  await payment.save();
}
    // Recalculate only Student / Client payment information.
    await recalculateTargetPaymentInfo(targetInfo);

    // Notify SuperAdmins.
    const creditMessage = creditDeletionDetails
  ? ` Credit ID: ${creditDeletionDetails.creditId}, Lender: ${creditDeletionDetails.lenderName}, Borrowed: ₹${creditDeletionDetails.borrowedAmount}, Previous Repaid: ₹${creditDeletionDetails.totalRepaid}. Repayment details reset; Credit record retained.`
  : "";

    await notifySuperAdmins({
      title: `Payment Deleted: ₹${deletedAmount} ⚠️`,
      message: `${req.user?.name || "SuperAdmin"} deleted payment #${id} of ₹${deletedAmount} for ${targetDesc}.${creditMessage} Reason: ${reason}`,
      type: "payment",
      link: "edit-logs",
      excludeUser: req.user?._id
    });

    return res.status(200).json({
  success: true,
  message: creditDeletionDetails
    ? "Credit payment deleted and repayment details reset successfully."
    : "Payment deleted successfully",
  creditDeleted: false,
  repaymentReset: Boolean(creditDeletionDetails)
});

  } catch (error) {
    console.error("Error deleting payment:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



