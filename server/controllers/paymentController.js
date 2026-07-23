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
       const clientBalance = clientRecord.status === "Dropped" ? 0 : Math.max(clientRecord.projectCost - totalPaid - totalDiscount, 0);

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
      
      let totalFees = 25000;
      let remaining = 25000;

      if (student) {
        totalFees = student.fees;
        remaining = student.projectStatus === "dropped" ? 0 : totalFees;
      } else if (client) {
        totalFees = client.projectCost || 0;
        remaining = client.status === "Dropped" ? 0 : totalFees;
      }
      
      paymentsByStudent[key].forEach(p => {
        if (student) remaining = student.projectStatus === "dropped" ? 0 : Math.max(remaining - p.paidAmount - (p.discount || 0), 0);
        else if (client) remaining = client.status === "Dropped" ? 0 : Math.max(remaining - p.paidAmount - (p.discount || 0), 0);
        
        computedBalances[p._id.toString()] = remaining;
        computedFees[p._id.toString()] = totalFees;
      });
    });

    const enhancedPayments = payments.map(p => {
      const paymentObj = p.toObject();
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
