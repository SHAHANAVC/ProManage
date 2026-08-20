// import Payment from "../models/Payment.js";
import Payment from "../models/Payment.js";
import Student from "../models/Student.js";
import { getChangedFields } from "../utils/getChangedFields.js";



 

export const recordPayment = async (req, res) => {
  console.log(req.body);
  
  try {
    const { id, groupMember, paidAmount, paymentMethod ,staffname,staffemail, discount, discountReason, remarks} = req.body;

    if (!id || !paidAmount || !paymentMethod) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const discountVal = discount ? Number(discount) : 0;
    if (discountVal > 0 && !discountReason) {
      return res.status(400).json({ message: "Discount reason is mandatory when discount is applied" });
    }

    let fees = 0;
    let balance = 0;
    let memberEmail = null;
    let memberName = null;
    
    // 🧩 CASE 1: Client Payments
    if (req.body.category === 'client') {
       const client = await import('../models/Client.js').then(m => m.default).catch(e => null);
       if (!client) return res.status(500).json({ message: "Client model not found" });
       
       const clientRecord = await client.findById(id);
       if (!clientRecord) return res.status(404).json({ message: "Client not found" });
       
       memberEmail = clientRecord.phoneNumber; // Or store email if client has it
       memberName = clientRecord.clientName;
       
       const totalPaid = (clientRecord.paymentInfo?.totalPaid || 0) + paidAmount;
       const totalDiscount = (clientRecord.paymentInfo?.totalDiscount || 0) + discountVal;
       const clientBalance = Math.max(clientRecord.projectCost - totalPaid - totalDiscount, 0);

       fees = clientRecord.projectCost;
       balance = clientBalance;
       
       // Update Client Payment Info
       clientRecord.paymentInfo = {
          totalPaid,
          totalDiscount,
          balance: clientBalance,
          lastPaymentDate: new Date()
       };
       await clientRecord.save();
       
       // Create Payment record
       const payment = await Payment.create({
          category: 'client',
          institution: 'trycode', // or pass it
          clientId: clientRecord._id,
          memberEmail,
          memberName,
          paidAmount,
          paymentMethod,
          discount: discountVal,
          discountReason,
          remarks,
          staffname,
          staffemail,
          fees,
          balance
       });
       
       return res.status(201).json({
          message: "Payment recorded successfully",
          payment,
          paymentInfo: clientRecord.paymentInfo
       });
    }

    // Find registration by formId or groupNo (for non-client payments)
    const registration = await Student.findOne({
      $or: [{ formId: id }, { groupNo: id }]
    });
    console.log(registration,'------------------------');

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    // If project payment and groupMember ID is provided
    if (registration.category === "project" && groupMember) {
      const member = registration.groupMembers.find(m => m._id.toString() === groupMember);
      if (!member) return res.status(404).json({ message: "Group member not found" });

      memberEmail = member.email;
      memberName = member.name;

      // Use total project fees (not split per member)
      fees = registration.fees;
      const totalPaidSoFar = (registration.paymentInfo?.totalPaid || 0) + paidAmount;
      const totalDiscountSoFar = (registration.paymentInfo?.totalDiscount || 0) + discountVal;
      balance = Math.max(registration.fees - totalPaidSoFar - totalDiscountSoFar, 0);
    }
   // 🧩 CASE 2: Non-project categories (Internship, Academic Internship, KTU, etc.)
    else if (registration.category !== "project") {
      memberEmail = registration.email;
      memberName = registration.name;

      const totalPaid = (registration.paymentInfo?.totalPaid || 0) + paidAmount;
      const totalDiscount = (registration.paymentInfo?.totalDiscount || 0) + discountVal;
      const internshipBalance = Math.max(registration.fees - totalPaid - totalDiscount, 0);

      fees = registration.fees;
      balance = internshipBalance;
    }
    // Create Payment record using info from registration/member
    const payment = await Payment.create({
      category: registration.category,
      institution: registration.institution,
      formId: registration.formId,
      groupNo: registration.groupNo,
      memberEmail,
      memberName,
      paidAmount,
      paymentMethod,
      discount: discountVal,
      discountReason,
      remarks,
      staffname,
      staffemail,
      fees,
      balance
    });

    // Update overall registration payment info
    const totalPaid = (registration.paymentInfo?.totalPaid || 0) + paidAmount;
    const totalDiscount = (registration.paymentInfo?.totalDiscount || 0) + discountVal;
    const regBalance = Math.max(registration.fees - totalPaid - totalDiscount, 0);

    registration.paymentInfo = {
      totalPaid,
      totalDiscount,
      balance: regBalance,
      lastPaymentDate: new Date()
    };
    if (totalPaid + totalDiscount < registration.fees) {
      registration.paymentStatus = "pending";
    } else {
      registration.paymentStatus = "completed";
    }
    await registration.save();
    res.status(201).json({
      message: "Payment recorded successfully",
      payment,
      registrationPaymentInfo: registration.paymentInfo,
      groupMembers: registration.groupMembers
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

export const getAllPayments = async (req, res) => {
  console.log('📥 Received payment fetch request');
  console.log('Query Params:', req.query);
  
  try {
    const { startDate, endDate, page, limit } = req.query;
    const filter = {};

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
      const balance = Math.max((clientRecord.projectCost || 0) - totalPaid - totalDiscount, 0);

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

    await Payment.findByIdAndDelete(id);

    await recalculateTargetPaymentInfo(targetInfo);

    return res.status(200).json({
      success: true,
      message: "Payment deleted successfully"
    });

  } catch (error) {
    console.error("Error deleting payment:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

