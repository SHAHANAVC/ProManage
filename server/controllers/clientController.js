import Client from "../models/Client.js";
import { createNotificationInternal, notifySuperAdmins } from "./notificationController.js";
import { calculateClientExpectedTotal } from "../services/paymentService.js";

// @desc    Create a new client
// @route   POST /api/clients
// @access  Admin, SuperAdmin
export const createClient = async (req, res) => {
  try {
    const {
      clientName,
      projectName,
      type,
      joiningDate,
      expectedCompletionDate,
      phoneNumber,
      email,
      gstNumber,
      companyAddress,
      assignedTo,
      billingType = "one_time",
      monthlyAmount = 0,
      billingCycleDay = 1,
      projectCost = 0
    } = req.body;

    if (!phoneNumber || !/^\d{10}$/.test(String(phoneNumber).trim())) {
      return res.status(400).json({ success: false, message: "A valid 10-digit phone number is required" });
    }
    
    const assignedStaffIds = Array.isArray(assignedTo) ? assignedTo.filter(Boolean) : (assignedTo ? [assignedTo] : []);
    const isMonthly = billingType === "monthly";
    const monthlyVal = Number(monthlyAmount) || Number(projectCost) || 0;
    const costVal = isMonthly ? monthlyVal : (Number(projectCost) || 0);

    const initialRateHistory = isMonthly && monthlyVal > 0 ? [
      {
        amount: monthlyVal,
        effectiveFrom: new Date(joiningDate || Date.now()),
        changedAt: new Date(),
      }
    ] : [];

    const initialBalance = isMonthly
      ? calculateClientExpectedTotal({
          billingType: "monthly",
          monthlyAmount: monthlyVal,
          joiningDate,
          rateHistory: initialRateHistory,
        })
      : costVal;

    const client = new Client({
      clientName,
      projectName,
      type,
      joiningDate,
      expectedCompletionDate,
      phoneNumber,
      email: email ? email.trim().toLowerCase() : "",
      gstNumber: gstNumber ? gstNumber.trim().toUpperCase() : "",
      companyAddress,
      assignedTo: assignedStaffIds,
      billingType: isMonthly ? "monthly" : "one_time",
      monthlyAmount: monthlyVal,
      billingCycleDay: Number(billingCycleDay) || 1,
      projectCost: costVal,
      rateHistory: initialRateHistory,
      paymentInfo: {
        totalPaid: 0,
        totalDiscount: 0,
        balance: initialBalance
      }
    });

    const createdClient = await client.save();

    // Trigger Notification for each assigned staff member
    for (const staffId of assignedStaffIds) {
      await createNotificationInternal({
        recipient: staffId,
        title: "New Live Project Assigned 🏢",
        message: `You have been assigned to client project: "${projectName}" (${clientName})`,
        type: 'client',
        link: 'clients'
      });
    }

    // Notify SuperAdmins about new client registration
    await notifySuperAdmins({
      title: "New Client Registered 🏢",
      message: `${req.user?.name || 'Staff'} registered new client "${clientName}" (${projectName})${email ? ` - Email: ${email}` : ''}`,
      type: "client",
      link: "clients",
      excludeUser: req.user?._id
    });

    res.status(201).json(createdClient);
  } catch (error) {
    res.status(400).json({ message: "Invalid client data", error: error.message });
  }
};

// @desc    Get all clients
// @route   GET /api/clients
// @access  Admin, SuperAdmin, Staff, Administrative
export const getClients = async (req, res) => {
  try {
    let filter = {};
    if (req.query.assignedTo) {
      filter.assignedTo = req.query.assignedTo;
    } else if (req.user && req.user.role !== 'admin' && req.user.role !== 'superAdmin' && req.user.role !== 'teamlead') {
      filter.assignedTo = req.user._id;
    }

    const { page, limit } = req.query;

    let dbQuery = Client.find(filter)
      .sort({ createdAt: -1 })
      .populate('assignedTo', 'name email role')
      .populate('notes.addedBy', 'name email role');

    if (page || limit) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      const skip = (pageNum - 1) * limitNum;

      const total = await Client.countDocuments(filter);
      const clients = await dbQuery.skip(skip).limit(limitNum).lean();

      return res.json({
        success: true,
        count: clients.length,
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        data: clients
      });
    }

    const clients = await dbQuery.lean();
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update client details
// @route   PUT /api/clients/:id
// @access  Admin, SuperAdmin, Staff, Administrative
export const updateClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'superAdmin' || req.user.role === 'teamlead');
    const isAssignedStaff = req.user && client.assignedTo && client.assignedTo.some(id => {
      const staffIdStr = typeof id === 'object' && id._id ? id._id.toString() : id.toString();
      return staffIdStr === req.user._id.toString();
    });

    if (!isAdmin && !isAssignedStaff) {
       return res.status(403).json({ message: "Not authorized to update this client" });
    }

    if (isAdmin) {
      client.clientName = req.body.clientName || client.clientName;
      client.projectName = req.body.projectName || client.projectName;
      client.type = req.body.type || client.type;
      client.joiningDate = req.body.joiningDate || client.joiningDate;
      client.expectedCompletionDate = req.body.expectedCompletionDate !== undefined ? req.body.expectedCompletionDate : client.expectedCompletionDate;
      if (req.body.phoneNumber !== undefined) {
        if (!/^\d{10}$/.test(String(req.body.phoneNumber).trim())) {
          return res.status(400).json({ success: false, message: "A valid 10-digit phone number is required" });
        }
        client.phoneNumber = String(req.body.phoneNumber).trim();
      }
      client.email = req.body.email !== undefined ? req.body.email.trim().toLowerCase() : client.email;
      if (req.body.gstNumber !== undefined) client.gstNumber = req.body.gstNumber ? req.body.gstNumber.trim().toUpperCase() : "";
      client.companyAddress = req.body.companyAddress !== undefined ? req.body.companyAddress : client.companyAddress;
      
      if (req.body.billingType !== undefined) {
        client.billingType = req.body.billingType === "monthly" ? "monthly" : "one_time";
      }
      if (req.body.monthlyAmount !== undefined) {
        const newMonthlyAmount = Number(req.body.monthlyAmount) || 0;
        if (newMonthlyAmount !== client.monthlyAmount) {
          if (!client.rateHistory) client.rateHistory = [];
          const now = new Date();
          const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

          // If rateHistory is empty, seed it with the original rate first
          if (client.rateHistory.length === 0 && (client.monthlyAmount > 0 || client.projectCost > 0)) {
            const origRate = client.monthlyAmount || client.projectCost || 0;
            const origStart = new Date(client.joiningDate || client.createdAt || startOfCurrentMonth);
            client.rateHistory.push({
              amount: origRate,
              effectiveFrom: new Date(origStart.getFullYear(), origStart.getMonth(), 1),
              changedAt: client.createdAt || now
            });
          }

          // If last entry was already in current month, modify it in-place instead of creating duplicate
          const lastEntry = client.rateHistory.length > 0 ? client.rateHistory[client.rateHistory.length - 1] : null;
          if (lastEntry) {
            const lastEntryDate = new Date(lastEntry.effectiveFrom);
            if (lastEntryDate.getFullYear() === now.getFullYear() && lastEntryDate.getMonth() === now.getMonth()) {
              lastEntry.amount = newMonthlyAmount;
              lastEntry.changedAt = now;
            } else {
              client.rateHistory.push({
                amount: newMonthlyAmount,
                effectiveFrom: startOfCurrentMonth,
                changedAt: now
              });
            }
          } else {
            client.rateHistory.push({
              amount: newMonthlyAmount,
              effectiveFrom: startOfCurrentMonth,
              changedAt: now
            });
          }

          client.monthlyAmount = newMonthlyAmount;
        }
      }
      if (req.body.billingCycleDay !== undefined) {
        client.billingCycleDay = Number(req.body.billingCycleDay) || 1;
      }

      if (req.body.assignedTo !== undefined) {
        const oldStaffIds = (client.assignedTo || []).map(id => typeof id === 'object' && id._id ? id._id.toString() : id.toString());
        const newStaffIds = Array.isArray(req.body.assignedTo) ? req.body.assignedTo.filter(Boolean) : (req.body.assignedTo ? [req.body.assignedTo] : []);
        
        client.assignedTo = newStaffIds;

        // Notify newly assigned staff
        const newlyAssigned = newStaffIds.filter(id => !oldStaffIds.includes(id.toString()));
        for (const staffId of newlyAssigned) {
          await createNotificationInternal({
            recipient: staffId,
            title: "New Live Project Assigned 🏢",
            message: `You have been assigned to client project: "${client.projectName}" (${client.clientName})`,
            type: 'client',
            link: 'clients'
          });
        }
      }
      
      if (req.body.status) client.status = req.body.status;
      if (req.body.projectCost !== undefined) {
        client.projectCost = Number(req.body.projectCost);
      }

      // Recalculate client balance
      const totalPaid = client.paymentInfo?.totalPaid || 0;
      const totalDiscount = client.paymentInfo?.totalDiscount || 0;

      if (client.billingType === "monthly") {
        const expectedTotal = calculateClientExpectedTotal(client);
        client.paymentInfo.balance = Math.max(0, expectedTotal - totalPaid - totalDiscount);
      } else {
        client.paymentInfo.balance = Math.max(0, (client.projectCost || 0) - totalPaid - totalDiscount);
      }
    }

    if (req.body.notes) {
      client.notes = req.body.notes;
    } else if (req.body.note) {
       client.notes.push({
          text: req.body.note,
          addedBy: req.user._id
       });
    }

    const updatedClient = await client.save();

    // Notify SuperAdmins about client update
    await notifySuperAdmins({
      title: "Client Details Updated 🏢",
      message: `${req.user?.name || 'Staff'} updated details for client "${updatedClient.clientName}" (${updatedClient.projectName})`,
      type: "client",
      link: "clients",
      excludeUser: req.user?._id
    });

    res.json(updatedClient);
  } catch (error) {
    res.status(400).json({ message: "Invalid data", error: error.message });
  }
};

// @desc    Delete client
// @route   DELETE /api/clients/:id
// @access  Admin, SuperAdmin
export const deleteClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: "Client not found" });
    }

    const clientName = client.clientName;
    const projectName = client.projectName;

    await Client.findByIdAndDelete(req.params.id);

    // Notify SuperAdmins about client deletion
    await notifySuperAdmins({
      title: "Client Deleted 🗑️",
      message: `${req.user?.name || 'Staff'} deleted client "${clientName}" (${projectName})`,
      type: "client",
      link: "clients",
      excludeUser: req.user?._id
    });

    res.json({ message: "Client removed successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
