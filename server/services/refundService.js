import mongoose from "mongoose";
import Refund from "../models/Refund.js";
import Payment from "../models/Payment.js";
import { escapeRegex } from "../utils/sanitize.js";
import { parseISTStartOfDay, parseISTEndOfDay, normalizeISTDate } from "../utils/dateUtils.js";
import { recalculateTargetPaymentInfo } from "../controllers/paymentController.js";
import { notifySuperAdmins } from "../controllers/notificationController.js";

/**
 * Process a refund transaction atomically
 */
export const processRefundTransaction = async ({ paymentId, refundData, user }) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    const err = new Error("Payment record not found");
    err.statusCode = 404;
    throw err;
  }

  const refundAmount = Number(refundData.refundAmount);
  if (!refundAmount || refundAmount <= 0) {
    const err = new Error("Refund amount must be greater than 0");
    err.statusCode = 400;
    throw err;
  }

  const currentRefunded = Number(payment.refundedAmount) || 0;
  const maxRefundable = Math.max(0, (payment.paidAmount || 0) - currentRefunded);

  if (refundAmount > maxRefundable) {
    const err = new Error(
      `Cannot refund ₹${refundAmount.toLocaleString("en-IN")}. Maximum refundable amount for this payment is ₹${maxRefundable.toLocaleString("en-IN")}.`
    );
    err.statusCode = 400;
    throw err;
  }

  const session = await mongoose.startSession();
  let useTransaction = true;
  try {
    session.startTransaction();
  } catch (e) {
    useTransaction = false;
  }

  let refundDoc;
  try {
    const isGpayOrBank = refundData.paymentMethod === "gpay" || refundData.paymentMethod === "bank";

    refundDoc = new Refund({
      paymentId: payment._id,
      formId: payment.formId || "",
      groupNo: payment.groupNo || "",
      clientId: payment.clientId || null,
      category: payment.category || "",
      institution: payment.institution || "trycode",
      memberName: payment.memberName || "",
      memberEmail: payment.memberEmail || "",
      refundAmount,
      paymentMethod: refundData.paymentMethod,
      gpayAccount: isGpayOrBank ? (refundData.gpayAccount || (payment.institution === "nexus" ? "nsib" : "tsib")) : "",
      otherAccount: isGpayOrBank && refundData.gpayAccount === "other" ? (refundData.otherAccount || "").trim() : "",
      reason: refundData.reason.trim(),
      remarks: refundData.remarks ? refundData.remarks.trim() : "",
      refundDate: refundData.refundDate ? normalizeISTDate(refundData.refundDate) : new Date(),
      refundedBy: user._id || user.id,
      refundedByName: user.name || "Administrative Staff",
      refundedByRole: user.role || "administrative",
      refundedByEmail: user.email || "",
    });

    await refundDoc.save({ session: useTransaction ? session : undefined });

    const newRefundedTotal = currentRefunded + refundAmount;
    payment.refundedAmount = newRefundedTotal;
    payment.refundStatus = newRefundedTotal >= payment.paidAmount ? "full" : "partial";

    payment.refundHistory = payment.refundHistory || [];
    payment.refundHistory.push({
      refundId: refundDoc._id,
      refundAmount,
      paymentMethod: refundData.paymentMethod,
      gpayAccount: isGpayOrBank ? (refundData.gpayAccount || "") : "",
      otherAccount: isGpayOrBank && refundData.gpayAccount === "other" ? (refundData.otherAccount || "").trim() : "",
      reason: refundData.reason.trim(),
      remarks: refundData.remarks ? refundData.remarks.trim() : "",
      refundDate: refundDoc.refundDate,
      refundedBy: user._id || user.id,
      refundedByName: user.name || "Administrative Staff",
      refundedByEmail: user.email || "",
      refundedByRole: user.role || "administrative",
      createdAt: new Date(),
    });

    await payment.save({ session: useTransaction ? session : undefined });

    if (useTransaction) {
      await session.commitTransaction();
    }
  } catch (error) {
    if (useTransaction) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    session.endSession();
  }

  // Recalculate target student / client balance
  const targetInfo = {
    formId: payment.formId,
    groupNo: payment.groupNo,
    clientId: payment.clientId ? payment.clientId.toString() : null,
    category: payment.category,
  };
  await recalculateTargetPaymentInfo(targetInfo);

  // Notify SuperAdmins
  const targetDesc = payment.memberName || payment.formId || payment.groupNo || "Client";
  await notifySuperAdmins({
    title: `Payment Refunded: ₹${refundAmount.toLocaleString("en-IN")} 🔄`,
    message: `${user.name || "Staff"} issued a refund of ₹${refundAmount.toLocaleString("en-IN")} via ${refundData.paymentMethod.toUpperCase()} for ${targetDesc} (Reason: ${refundData.reason})`,
    type: "payment",
    link: "/admin/payment",
  });

  return {
    success: true,
    message: "Refund processed successfully",
    refund: refundDoc,
    payment,
  };
};

/**
 * Revert a refund transaction atomically
 */
export const revertRefundTransaction = async ({ refundId, user }) => {
  const refund = await Refund.findById(refundId);
  if (!refund || refund.isDeleted) {
    const err = new Error("Refund record not found or already deleted");
    err.statusCode = 404;
    throw err;
  }

  const payment = await Payment.findById(refund.paymentId);

  const session = await mongoose.startSession();
  let useTransaction = true;
  try {
    session.startTransaction();
  } catch (e) {
    useTransaction = false;
  }

  try {
    refund.isDeleted = true;
    refund.deletedAt = new Date();
    refund.deletedBy = user._id || user.id;
    refund.deletedByName = user.name || "SuperAdmin";
    await refund.save({ session: useTransaction ? session : undefined });

    if (payment) {
      const remainingRefunded = Math.max(0, (payment.refundedAmount || 0) - refund.refundAmount);
      payment.refundedAmount = remainingRefunded;
      payment.refundStatus =
        remainingRefunded === 0 ? "none" : remainingRefunded >= payment.paidAmount ? "full" : "partial";

      payment.refundHistory = (payment.refundHistory || []).filter(
        (h) => h.refundId?.toString() !== refund._id.toString()
      );

      await payment.save({ session: useTransaction ? session : undefined });
    }

    if (useTransaction) {
      await session.commitTransaction();
    }
  } catch (error) {
    if (useTransaction) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    session.endSession();
  }

  if (payment) {
    const targetInfo = {
      formId: payment.formId,
      groupNo: payment.groupNo,
      clientId: payment.clientId ? payment.clientId.toString() : null,
      category: payment.category,
    };
    await recalculateTargetPaymentInfo(targetInfo);
  }

  // Notify SuperAdmins
  await notifySuperAdmins({
    title: `Refund Reverted: ₹${refund.refundAmount.toLocaleString("en-IN")} ⚠️`,
    message: `${user.name || "Staff"} reverted refund #${refund._id} of ₹${refund.refundAmount.toLocaleString("en-IN")} for ${refund.memberName || refund.formId || "Client"}`,
    type: "payment",
    link: "/admin/payment",
  });

  return {
    success: true,
    message: "Refund reverted successfully",
  };
};

/**
 * Fetch paginated and filtered refund records
 */
export const getRefundsList = async (query = {}) => {
  const {
    page = 1,
    limit = 20,
    institution,
    paymentMethod,
    startDate,
    endDate,
    search,
  } = query;

  const filter = { isDeleted: { $ne: true } };

  if (institution && institution !== "all") {
    filter.institution = institution.toLowerCase().trim();
  }

  if (paymentMethod && paymentMethod !== "all") {
    filter.paymentMethod = paymentMethod.toLowerCase().trim();
  }

  if (startDate || endDate) {
    filter.refundDate = {};
    if (startDate) {
      const s = parseISTStartOfDay(startDate);
      if (s) filter.refundDate.$gte = s;
    }
    if (endDate) {
      const e = parseISTEndOfDay(endDate);
      if (e) filter.refundDate.$lte = e;
    }
    if (Object.keys(filter.refundDate).length === 0) {
      delete filter.refundDate;
    }
  }

  if (search && search.trim()) {
    const sanitizedSearch = escapeRegex(search.trim());
    const searchRegex = new RegExp(sanitizedSearch, "i");
    filter.$or = [
      { memberName: searchRegex },
      { memberEmail: searchRegex },
      { formId: searchRegex },
      { groupNo: searchRegex },
      { reason: searchRegex },
      { remarks: searchRegex },
      { refundedByName: searchRegex },
      { otherAccount: searchRegex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, parseInt(limit, 10));
  const skip = (pageNum - 1) * limitNum;

  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .sort({ refundDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Refund.countDocuments(filter),
  ]);

  return {
    refunds,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  };
};

/**
 * Fetch refunds for a specific payment
 */
export const getRefundsByPaymentId = async (paymentId) => {
  return await Refund.find({ paymentId, isDeleted: { $ne: true } })
    .sort({ refundDate: -1 })
    .lean();
};
