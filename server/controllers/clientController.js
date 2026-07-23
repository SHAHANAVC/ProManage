import Client from "../models/Client.js";

// @desc    Create a new client
// @route   POST /api/clients
// @access  Admin, SuperAdmin
export const createClient = async (req, res) => {
  try {
    const { clientName, projectName, type, joiningDate, expectedCompletionDate, phoneNumber, companyAddress, assignedTo, projectCost } = req.body;
    
    const client = new Client({
      clientName,
      projectName,
      type,
      joiningDate,
      expectedCompletionDate,
      phoneNumber,
      companyAddress,
      assignedTo: assignedTo || null,
      projectCost: projectCost ? Number(projectCost) : 0,
      paymentInfo: {
        totalPaid: 0,
        totalDiscount: 0,
        balance: projectCost ? Number(projectCost) : 0
      }
    });

    const createdClient = await client.save();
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
    let query = {};
    if (req.user && (req.user.role === 'staff' || req.user.role === 'administrative')) {
      query.assignedTo = req.user._id;
    }

    const clients = await Client.find(query).populate('assignedTo', 'name email role');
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

    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'superAdmin');
    const isAssignedStaff = req.user && (client.assignedTo && client.assignedTo.toString() === req.user._id.toString());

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
      client.assignedTo = req.body.assignedTo !== undefined ? req.body.assignedTo : client.assignedTo;
      
      if (req.body.projectCost !== undefined) {
        const oldCost = client.projectCost;
        client.projectCost = Number(req.body.projectCost);
        // Adjust balance if cost changes
        client.paymentInfo.balance = Math.max(client.projectCost - (client.paymentInfo.totalPaid || 0) - (client.paymentInfo.totalDiscount || 0), 0);
      }
    }
    
    // Both can update status
    if (req.body.status) {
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
