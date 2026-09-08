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

/**
 * Records a payment with transactional integrity
 */
export const recordPaymentTransaction = async (paymentData) => {
  const {
    id,
    groupMember,
    paidAmount,
    paymentMethod,
    staffname,
    staffemail,
    discount = 0,
    discountReason,
    remarks,
    category,
    gpayAccount = "",
    otherAccount = "",
  } = paymentData;

  const discountVal = Number(discount) || 0;

  // Check if transactions are supported (replica set environment)
  const session = await mongoose.startSession();
  let useTransaction = true;

  try {
    session.startTransaction();
  } catch {
    useTransaction = false;
    await session.endSession();
  }

  try {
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

      const payment = await Payment.create(
        [
          {
            category: "client",
            institution: "trycode",
            clientId: clientRecord._id,
            memberEmail: clientRecord.phoneNumber,
            memberName: clientRecord.clientName,
            paidAmount: Number(paidAmount),
            paymentMethod,
            gpayAccount: paymentMethod === "gpay" ? (gpayAccount || "tsib") : "",
            otherAccount: paymentMethod === "gpay" && gpayAccount === "other" ? (otherAccount || "").trim() : "",
            discount: discountVal,
            discountReason,
            remarks,
            staffname,
            staffemail,
            fees: clientRecord.projectCost,
            balance: clientBalance,
          },
        ],
        { session: useTransaction ? session : undefined }
      );

      if (useTransaction) {
        await session.commitTransaction();
      }

      return { payment: payment[0], paymentInfo: clientRecord.paymentInfo };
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

    const payment = await Payment.create(
      [
        {
          category: registration.category,
          institution: registration.institution,
          formId: registration.formId,
          groupNo: registration.groupNo,
          memberEmail,
          memberName,
          paidAmount: Number(paidAmount),
          paymentMethod,
          gpayAccount: paymentMethod === "gpay" ? (gpayAccount || (registration.institution === "nexus" ? "nsib" : "tsib")) : "",
          otherAccount: paymentMethod === "gpay" && gpayAccount === "other" ? (otherAccount || "").trim() : "",
          discount: discountVal,
          discountReason,
          remarks,
          staffname,
          staffemail,
          fees,
          balance,
        },
      ],
      { session: useTransaction ? session : undefined }
    );

    if (useTransaction) {
      await session.commitTransaction();
    }

    return { payment: payment[0], paymentInfo: registration.paymentInfo };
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
