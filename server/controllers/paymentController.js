import Payment from "../models/Payment.js";
import Student from "../models/Student.js";
import { getChangedFields } from "../utils/getChangedFields.js";
import { recordPaymentTransaction } from "../services/paymentService.js";
import { notifySuperAdmins } from "./notificationController.js";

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
    const { id, paidAmount, paymentMethod } = req.body;

    if (!id || !paidAmount || !paymentMethod) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    // Prevent double-click / rapid duplicate submissions
    const submissionKey = `${req.user?._id || req.body.staffemail || "user"}_${id}_${paidAmount}_${req.body.category || ""}`;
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

    const targetDesc = result.payment?.formId || result.payment?.groupNo || req.body.id || 'Client';
    await notifySuperAdmins({
      title: `Payment Recorded: ₹${paidAmount} 💰`,
      message: `${staffname} recorded payment of ₹${paidAmount} (${paymentMethod}) for ${targetDesc}`,
      type: "payment",
      link: "/admin/students"
    });

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment: result.payment,
      paymentInfo: result.paymentInfo,
      registrationPaymentInfo: result.paymentInfo,
    });
  } catch (error) {
    console.error("Payment recording error:", error);
    res.status(500).json({ success: false, message: error.message || "Server Error" });
  }
};

export const getAllPayments = async (req, res) => {
  console.log('📥 Received payment fetch request');
  console.log('Query Params:', req.query);
  
  try {
    const { startDate, endDate, page, limit, clientId, category } = req.query;
    const filter = {};

    if (clientId) {
      filter.clientId = clientId;
    }

    if (category) {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.paymentDate = {};
      
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        filter.paymentDate.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.paymentDate.$lte = end;
      }
    }

    console.log("Filter:", filter);

    const payments = await Payment.find(filter).sort({ paymentDate: -1 }).lean();
    console.log("Payments found:", payments.length);

    if (!payments.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: []
      });
    }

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
      
      allRelatedPayments = await Payment.find({ $or: orConditions }).sort({ paymentDate: 1 });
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
      const allClientPayments = await Payment.find({ clientId: { $in: clientIds } }).sort({ paymentDate: 1 });
      allClientPayments.forEach(p => {
        const key = p.clientId.toString();
        if (!paymentsByStudent[key]) paymentsByStudent[key] = [];
        // Only push if not already in array (just in case)
        if (!paymentsByStudent[key].find(existing => existing._id.toString() === p._id.toString())) {
          paymentsByStudent[key].push(p);
        }
      });
      // Re-sort just in case
      Object.keys(paymentsByStudent).forEach(k => {
        paymentsByStudent[k].sort((a, b) => new Date(a.paymentDate) - new Date(b.paymentDate));
      });
    }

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
        totalFees = client.projectCost || 0;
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
      const key = paymentObj.clientId ? paymentObj.clientId.toString() : (paymentObj.formId || paymentObj.groupNo || "").toLowerCase();
      const student = studentMap[key];
      const client = clientMap[key];
      
      paymentObj.fees = computedFees[pIdStr] !== undefined ? computedFees[pIdStr] : (paymentObj.fees || 0);
      paymentObj.balance = computedBalances[pIdStr] !== undefined ? computedBalances[pIdStr] : (paymentObj.balance || 0);
      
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
      } else if (client) {
        paymentObj.projectStatus = client.status || "N/A";
      } else {
        paymentObj.projectStatus = "N/A";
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

      const payments = await Payment.find({ clientId });
      const totalPaid = payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalDiscount = payments.reduce((sum, p) => sum + (p.discount || 0), 0);

      let balance = 0;
      if (clientRecord.billingType === "monthly") {
        const monthlyFee = Number(clientRecord.monthlyAmount) || Number(clientRecord.projectCost) || 0;
        const startDate = new Date(clientRecord.joiningDate || clientRecord.createdAt || Date.now());
        const endDate = clientRecord.status === "Completed" && clientRecord.expectedCompletionDate
          ? new Date(clientRecord.expectedCompletionDate)
          : new Date();
        let months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth()) + 1;
        if (months < 1) months = 1;
        const expectedTotal = monthlyFee * months;
        balance = Math.max(0, expectedTotal - totalPaid - totalDiscount);
      } else {
        balance = Math.max(0, (clientRecord.projectCost || 0) - totalPaid - totalDiscount);
      }

      clientRecord.paymentInfo = {
        totalPaid,
        totalDiscount,
        balance,
        lastPaymentDate: payments.length ? payments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))[0].paymentDate : null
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

      const payments = filterConditions.length ? await Payment.find({ $or: filterConditions }) : [];
      const totalPaid = payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalDiscount = payments.reduce((sum, p) => sum + (p.discount || 0), 0);
      const balance = Math.max((student.fees || 0) - totalPaid - totalDiscount, 0);

      student.paymentInfo = {
        totalPaid,
        totalDiscount,
        balance,
        lastPaymentDate: payments.length ? payments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))[0].paymentDate : null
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
    if (!req.user || (req.user.role !== "superAdmin" && req.user.role !== "superadmin")) {
      return res.status(403).json({ message: "Access denied. Only Super Admin can edit payments." });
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
      memberName,
      memberEmail,
      formId,
      groupNo,
      clientId,
      category,
      institution,
      paymentDate
    } = req.body;

    if (!paidAmount || !paymentMethod) {
      return res.status(400).json({ message: "Paid amount and payment method are required." });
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
    if (paymentDate) payment.paymentDate = new Date(paymentDate);

    if (clientId !== undefined) payment.clientId = clientId || null;
    if (formId !== undefined) payment.formId = formId || "";
    if (groupNo !== undefined) payment.groupNo = groupNo || "";

    const changes = getChangedFields(oldData, payment.toObject());
    if (Object.keys(changes).length > 0) {
      payment.editHistory = payment.editHistory || [];
      payment.editHistory.push({
        editedBy: req.user.id,
        editedByName: req.user.name || "SuperAdmin",
        editedByEmail: req.user.email || "",
        changes,
        action: "update",
        timestamp: new Date()
      });
    }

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

    // Notify SuperAdmins about payment update
    await notifySuperAdmins({
      title: `Payment Updated: ₹${paidAmount} 💳`,
      message: `${req.user?.name || 'Staff'} updated payment #${id} (New Amount: ₹${paidAmount}, Method: ${paymentMethod}) for ${payment.formId || payment.groupNo || 'Client'}`,
      type: "payment",
      link: "/admin/students"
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
    if (!req.user || (req.user.role !== "superAdmin" && req.user.role !== "superadmin")) {
      return res.status(403).json({ message: "Access denied. Only Super Admin can delete payments." });
    }

    const { id } = req.params;
    const payment = await Payment.findById(id);

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found." });
    }

    const targetInfo = {
      formId: payment.formId,
      groupNo: payment.groupNo,
      clientId: payment.clientId ? payment.clientId.toString() : null,
      category: payment.category
    };

    const deletedAmount = payment.paidAmount;
    const targetDesc = payment.formId || payment.groupNo || 'Client';

    await Payment.findByIdAndDelete(id);

    await recalculateTargetPaymentInfo(targetInfo);

    // Notify SuperAdmins about payment deletion
    await notifySuperAdmins({
      title: `Payment Deleted: ₹${deletedAmount} ⚠️`,
      message: `${req.user?.name || 'Staff'} deleted payment #${id} of ₹${deletedAmount} for ${targetDesc}`,
      type: "payment",
      link: "/admin/students"
    });

    return res.status(200).json({
      success: true,
      message: "Payment deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting payment:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

