// import Payment from "../models/Payment.js";
import Payment from "../models/Payment.js";
import Student from "../models/Student.js";



 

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

    // Find registration by formId or groupNo
    const registration = await Student.findOne({
      $or: [{ formId: id }, { groupNo: id }]
    });
    console.log(registration,'------------------------');

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    let memberEmail = null;
    let memberName = null;
    let fees = 0;
    let balance = 0;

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
      balance = registration.projectStatus === "dropped" ? 0 : Math.max(registration.fees - totalPaidSoFar - totalDiscountSoFar, 0);
    }
   // 🧩 CASE 2: Non-project categories (Internship, Academic Internship, KTU, etc.)
    else if (registration.category !== "project") {
      memberEmail = registration.email;
      memberName = registration.name;

      const totalPaid = (registration.paymentInfo?.totalPaid || 0) + paidAmount;
      const totalDiscount = (registration.paymentInfo?.totalDiscount || 0) + discountVal;
      const internshipBalance = registration.projectStatus === "dropped" ? 0 : Math.max(registration.fees - totalPaid - totalDiscount, 0);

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
    const regBalance = registration.projectStatus === "dropped" ? 0 : Math.max(registration.fees - totalPaid - totalDiscount, 0);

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
      registration.projectStatus = "completed";
      registration.completionPercentage = 100;
      
      if (!registration.progressHistory) {
        registration.progressHistory = [];
      }
      registration.progressHistory.push({
        percentage: 100,
        message: "Full payment received. Status automatically marked as completed.",
        date: new Date(),
        updatedBy: staffname || "System"
      });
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
    const { startDate, endDate } = req.query;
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

    const payments = await Payment.find(filter).sort({ paymentDate: -1 });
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

    // Group all payments by student key (formId/groupNo)
    const paymentsByStudent = {};
    allRelatedPayments.forEach(p => {
      const key = (p.formId || p.groupNo || "").toLowerCase();
      if (!paymentsByStudent[key]) {
        paymentsByStudent[key] = [];
      }
      paymentsByStudent[key].push(p);
    });

    // Calculate chronological running balance for each payment
    const computedBalances = {};
    const computedFees = {};
    Object.keys(paymentsByStudent).forEach(key => {
      const student = studentMap[key];
      const totalFees = student ? student.fees : 25000; // fallback if student not found
      
      let remaining = student?.projectStatus === "dropped" ? 0 : totalFees;
      paymentsByStudent[key].forEach(p => {
        remaining = student?.projectStatus === "dropped" ? 0 : Math.max(remaining - p.paidAmount - (p.discount || 0), 0);
        computedBalances[p._id.toString()] = remaining;
        computedFees[p._id.toString()] = totalFees;
      });
    });

    const enhancedPayments = payments.map(p => {
      const paymentObj = p.toObject();
      const pIdStr = paymentObj._id.toString();
      const key = (paymentObj.formId || paymentObj.groupNo || "").toLowerCase();
      const student = studentMap[key];
      
      paymentObj.fees = computedFees[pIdStr] !== undefined ? computedFees[pIdStr] : (paymentObj.fees || 25000);
      paymentObj.balance = computedBalances[pIdStr] !== undefined ? computedBalances[pIdStr] : (paymentObj.balance || 0);
      
      if (!paymentObj.memberName || paymentObj.memberName === "N/A") {
        if (student) {
          paymentObj.memberName = student.category === "project"
            ? (student.groupMembers?.[0]?.name || "N/A")
            : (student.name || "N/A");
        }
      }

      return paymentObj;
    });

    res.status(200).json({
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
