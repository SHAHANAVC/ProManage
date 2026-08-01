import Client from "../models/Client.js";
import { createNotificationInternal } from "./notificationController.js";

// @desc    Create a new client
// @route   POST /api/clients
// @access  Admin, SuperAdmin
export const createClient = async (req, res) => {
  try {
    const { clientName, projectName, type, joiningDate, expectedCompletionDate, phoneNumber, companyAddress, assignedTo, projectCost } = req.body;
    
    const assignedStaffIds = Array.isArray(assignedTo) ? assignedTo.filter(Boolean) : (assignedTo ? [assignedTo] : []);

    const client = new Client({
      clientName,
      projectName,
      type,
      joiningDate,
      expectedCompletionDate,
      phoneNumber,
      companyAddress,
      assignedTo: assignedStaffIds,
      projectCost: projectCost ? Number(projectCost) : 0,
      paymentInfo: {
        totalPaid: 0,
        totalDiscount: 0,
        balance: projectCost ? Number(projectCost) : 0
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
      client.phoneNumber = req.body.phoneNumber || client.phoneNumber;
      client.companyAddress = req.body.companyAddress !== undefined ? req.body.companyAddress : client.companyAddress;
      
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
      
      if (req.body.projectCost !== undefined) {
        client.projectCost = Number(req.body.projectCost);
        // Adjust balance if cost changes
        client.paymentInfo.balance = Math.max(client.projectCost - (client.paymentInfo.totalPaid || 0) - (client.paymentInfo.totalDiscount || 0), 0);
      }
    }
    
    // Only Admin / SuperAdmin can update project status
    if (req.body.status && ['admin', 'superAdmin'].includes(req.user?.role)) {
       client.status = req.body.status;
    }

    if (req.body.note) {
       client.notes.push({
          text: req.body.note,
          addedBy: req.user._id
       });
    }

    const updatedClient = await client.save();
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

    await client.deleteOne();
    res.json({ message: "Client removed" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
