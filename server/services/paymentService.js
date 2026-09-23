import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Student from "../models/Student.js";
import Client from "../models/Client.js";

/**
 * Calculates the total expected fee for a client, accounting for monthly rate revisions over time.
 */
export const calculateClientExpectedTotal = (clientRecord, asOfDate = new Date()) => {
  if (!clientRecord) return 0;
  if (clientRecord.billingType !== "monthly") {
    return Number(clientRecord.projectCost) || 0;
  }

  const startDate = new Date(clientRecord.joiningDate || clientRecord.createdAt || Date.now());
  const endDate = clientRecord.status === "Completed" && clientRecord.expectedCompletionDate
    ? new Date(clientRecord.expectedCompletionDate)
    : asOfDate;

  const startYear = startDate.getFullYear();
  const startMonth = startDate.getMonth();
  const endYear = endDate.getFullYear();
  const endMonth = endDate.getMonth();

  const totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  const defaultRate = Number(clientRecord.monthlyAmount) || Number(clientRecord.projectCost) || 0;

  if (totalMonths <= 0) {
    return defaultRate;
  }

  const rateHistory = Array.isArray(clientRecord.rateHistory) && clientRecord.rateHistory.length > 0
    ? [...clientRecord.rateHistory].sort((a, b) => new Date(a.effectiveFrom) - new Date(b.effectiveFrom))
    : [];

  if (rateHistory.length === 0) {
    return defaultRate * totalMonths;
  }

  let expectedTotal = 0;
  for (let m = 0; m < totalMonths; m++) {
    const monthDate = new Date(startYear, startMonth + m, 28, 23, 59, 59);
    let monthRate = defaultRate;
    for (const r of rateHistory) {
      if (new Date(r.effectiveFrom) <= monthDate) {
        monthRate = Number(r.amount) || 0;
      } else {
        break;
      }
    }
    expectedTotal += monthRate;
  }

  return expectedTotal;
};

// Normalizes paymentDate to preserve exact current time when today is selected,
// or retains IST hours/minutes for backdated dates to ensure proper time-based sorting
export const normalizePaymentDate = (rawDate) => {
  if (!rawDate) return new Date();
  if (rawDate instanceof Date && !isNaN(rawDate.getTime())) return rawDate;

  if (typeof rawDate === "string") {
    const trimmed = rawDate.trim();
    // Pure YYYY-MM-DD from <input type="date">
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const now = new Date();
      const istToday = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      // If user selected today's date in picker (IST), use exact current timestamp!
      if (trimmed === istToday) {
        return now;
      }
      // If backdated or different date, attach current IST time with +05:30 offset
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

// Helper to prepare payment document(s) for creation (handles single & split modes atomically)
const preparePaymentDocs = ({
  baseData,
  paidAmount,
  paymentMethod,
  gpayAccount,
  otherAccount,
  splitDetails,
  inst
}) => {
  if (paymentMethod === "split" && splitDetails) {
    const cashAmount = Number(splitDetails.cashAmount || 0);
    const onlineAmount = Number(splitDetails.onlineAmount || 0);
    const onlineMethod = splitDetails.onlineMethod || "gpay";
    const onlineGpayAccount = (onlineMethod === "gpay" || onlineMethod === "bank") 
      ? (splitDetails.gpayAccount || (inst === "nexus" ? "nsib" : "tsib")) 
      : "";
    const onlineOtherAccount = (onlineMethod === "gpay" || onlineMethod === "bank") && splitDetails.gpayAccount === "other" 
      ? (splitDetails.otherAccount || "").trim() 
      : "";
    const splitGroupId = `SPLIT_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const baseRemarks = baseData.remarks || "";

    return [
      {
        ...baseData,
        paidAmount: cashAmount,
        paymentMethod: "cash",
        gpayAccount: "",
        otherAccount: "",
        isSplit: true,
        splitGroupId,
        remarks: baseRemarks 
          ? `${baseRemarks} (Split: Cash ₹${cashAmount.toLocaleString("en-IN")})` 
          : `Split: Cash ₹${cashAmount.toLocaleString("en-IN")}`,
      },
      {
        ...baseData,
        paidAmount: onlineAmount,
        paymentMethod: onlineMethod,
        gpayAccount: onlineGpayAccount,
        otherAccount: onlineOtherAccount,
        isSplit: true,
        splitGroupId,
        remarks: baseRemarks 
          ? `${baseRemarks} (Split: ${onlineMethod.toUpperCase()} ₹${onlineAmount.toLocaleString("en-IN")})` 
          : `Split: ${onlineMethod.toUpperCase()} ₹${onlineAmount.toLocaleString("en-IN")}`,
      }
    ];
  }

  return [
    {
      ...baseData,
      paidAmount: Number(paidAmount),
      paymentMethod,
      gpayAccount: (paymentMethod === "gpay" || paymentMethod === "bank") ? (gpayAccount || (inst === "nexus" ? "nsib" : "tsib")) : "",
      otherAccount: (paymentMethod === "gpay" || paymentMethod === "bank") && gpayAccount === "other" ? (otherAccount || "").trim() : "",
      isSplit: false,
      splitGroupId: "",
    }
  ];
};

/**
 * Records a payment with transactional integrity
 */
export const recordPaymentTransaction = async (paymentData) => {
  const {
    id,
    paidAmount,
    paymentMethod,
    gpayAccount,
    otherAccount,
    category,
    discount = 0,
    discountReason,
    remarks,
    groupMember,
    staffname = "Staff",
    staffemail = "",
  } = paymentData;

  const discountVal = Number(discount) || 0;
  const session = await mongoose.startSession();
  let useTransaction = true;

  try {
    session.startTransaction();
  } catch {
    useTransaction = false;
    await session.endSession();
  }

  try {
    // 🧩 CASE 0: Third-Party / Direct Income (No Student or Client ID required)
    if (category === "third_party") {
      const payerDisplayName = paymentData.payerName || paymentData.memberName || "Third Party";
      const payerDisplayContact = paymentData.payerContact || paymentData.memberEmail || "";
      const inst = (paymentData.institution || "trycode").toLowerCase();

      const paymentDocs = preparePaymentDocs({
        baseData: {
          category: "third_party",
          institution: inst,
          memberName: payerDisplayName,
          memberEmail: payerDisplayContact,
          discount: 0,
          remarks: remarks || "",
          subCategory: paymentData.subCategory || "",
          staffname,
          staffemail,
          fees: Number(paidAmount),
          balance: 0,
          paymentDate: normalizePaymentDate(paymentData.paymentDate || paymentData.transactionDate),
          addedDate: new Date(),
        },
        paidAmount,
        paymentMethod,
        gpayAccount,
        otherAccount,
        splitDetails: paymentData.splitDetails,
        inst,
      });

      const payment = await Payment.create(paymentDocs, {
        session: useTransaction ? session : undefined,
        ordered: true,
      });

      if (useTransaction) {
        await session.commitTransaction();
      }

      return {
        payment: payment[0],
        payments: payment,
        paymentInfo: {
          totalPaid: Number(paidAmount),
          balance: 0,
        },
      };
    }

    // 🧩 CASE 1: Client Payments
    if (category === "client") {
      const clientRecord = await Client.findById(id);
      if (!clientRecord) {
        throw new Error("Client not found");
      }

      const totalPaid = (clientRecord.paymentInfo?.totalPaid || 0) + Number(paidAmount);
      const totalDiscount = (clientRecord.paymentInfo?.totalDiscount || 0) + discountVal;
      
      const expectedTotal = calculateClientExpectedTotal(clientRecord);
      const clientBalance = Math.max(0, expectedTotal - totalPaid - totalDiscount);

      clientRecord.paymentInfo = {
        totalPaid,
        totalDiscount,
        balance: clientBalance,
        lastPaymentDate: new Date(),
      };

      await clientRecord.save({ session: useTransaction ? session : undefined });

      const paymentDocs = preparePaymentDocs({
        baseData: {
          category: "client",
          institution: "trycode",
          clientId: clientRecord._id,
          memberEmail: clientRecord.phoneNumber,
          memberName: clientRecord.clientName,
          discount: discountVal,
          discountReason,
          remarks,
          staffname,
          staffemail,
          fees: clientRecord.projectCost,
          balance: clientBalance,
          paymentDate: normalizePaymentDate(paymentData.paymentDate || paymentData.transactionDate),
          addedDate: new Date(),
        },
        paidAmount,
        paymentMethod,
        gpayAccount,
        otherAccount,
        splitDetails: paymentData.splitDetails,
        inst: "trycode",
      });

      const payment = await Payment.create(paymentDocs, {
        session: useTransaction ? session : undefined,
        ordered: true,
      });

      if (useTransaction) {
        await session.commitTransaction();
      }

      return { payment: payment[0], payments: payment, paymentInfo: clientRecord.paymentInfo };
    }

    // 🧩 CASE 2: Student / Registration Payments
    const registration = await Student.findOne({
      $or: [{ formId: id }, { groupNo: id }],
    });

    if (!registration) {
      throw new Error("Registration not found");
    }

    let memberEmail = registration.email;
    let memberName = registration.name;
    let fees = registration.fees || 0;

    if (registration.category === "project" && groupMember) {
      const member = registration.groupMembers?.find((m) => m._id.toString() === groupMember);
      if (member) {
        memberEmail = member.email;
        memberName = member.name;
      }
    }

    const currentTotalPaid = (registration.paymentInfo?.totalPaid || 0) + Number(paidAmount);
    const currentTotalDiscount = (registration.paymentInfo?.totalDiscount || 0) + discountVal;
    const balance = Math.max(fees - currentTotalPaid - currentTotalDiscount, 0);

    registration.paymentInfo = {
      totalPaid: currentTotalPaid,
      totalDiscount: currentTotalDiscount,
      balance,
      lastPaymentDate: new Date(),
    };
    registration.paymentStatus = balance === 0 ? "completed" : "pending";

    await registration.save({ session: useTransaction ? session : undefined });

    const paymentDocs = preparePaymentDocs({
      baseData: {
        category: registration.category,
        institution: registration.institution,
        formId: registration.formId,
        groupNo: registration.groupNo,
        memberEmail,
        memberName,
        discount: discountVal,
        discountReason,
        remarks,
        staffname,
        staffemail,
        fees,
        balance,
        paymentDate: normalizePaymentDate(paymentData.paymentDate || paymentData.transactionDate),
        addedDate: new Date(),
      },
      paidAmount,
      paymentMethod,
      gpayAccount,
      otherAccount,
      splitDetails: paymentData.splitDetails,
      inst: registration.institution,
    });

    const payment = await Payment.create(paymentDocs, {
      session: useTransaction ? session : undefined,
      ordered: true,
    });

    if (useTransaction) {
      await session.commitTransaction();
    }

    return { payment: payment[0], payments: payment, paymentInfo: registration.paymentInfo };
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

export default {
  recordPaymentTransaction,
};
