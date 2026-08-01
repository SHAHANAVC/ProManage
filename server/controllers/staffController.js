import Staff from "../models/staff.js";
import Student from "../models/Student.js";
import Payment from "../models/Payment.js";
import bcrypt from "bcrypt";
import { getChangedFields } from "../utils/getChangedFields.js";

export const registerStaff = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      address,
      phone,
      qualification,
      dateOfJoining,
      department,
      designation,
      emergencyContact,
      status,
      dob,
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: "Required fields missing" });
    }

    // Check for existing email/phone
    const existing = await Staff.findOne({ $or: [{ email }, { phone }] });
    if (existing)
      return res.status(400).json({ message: "Email or phone already exists" });

    // // Generate employeeId like 0001, 0002
    // const lastStaff = await Staff.findOne({}).sort({ createdAt: -1 });
    // let employeeId = "0001";

    // if (lastStaff && lastStaff.employeeId) {
    //   const lastId = parseInt(lastStaff.employeeId, 10);
    //   const newId = isNaN(lastId) ? 1 : lastId + 1;
    //   employeeId = newId.toString().padStart(4, "0");
    // }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const newStaff = new Staff({
      
      name,
      email,
      password: hashedPassword,
      address,
      phone,
      dob,
      qualification,
      dateOfJoining,
      department,
      designation,
      emergencyContact,
      status: status || "active",
    });

    await newStaff.save();

    res.status(201).json({ 
      message: "Staff registered successfully", 
      staff: newStaff 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getAllStaff = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const filter = { role: { $ne: "superAdmin" } };
    let dbQuery = Staff.find(filter).sort({ createdAt: -1 });

    if (page || limit) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      const skip = (pageNum - 1) * limitNum;

      const total = await Staff.countDocuments(filter);
      const staffList = await dbQuery.skip(skip).limit(limitNum);

      return res.status(200).json({
        success: true,
        count: staffList.length,
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        staff: staffList
      });
    }

    const staffList = await dbQuery;
    res.status(200).json({ staff: staffList });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateStaffRole = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { role } = req.body;

    // Validate role
    if (!role || !["staff", "admin", "teamlead", "administrative"].includes(role)) {
      return res.status(400).json({ message: "Invalid role. Allowed: 'staff', 'admin', 'teamlead', or 'administrative'" });
    }

    // Prevent changing superAdmin role
    const staff = await Staff.findById(staffId);
    if (!staff) return res.status(404).json({ message: "Staff not found" });
    if (staff.role === "superAdmin") {
      return res.status(403).json({ message: "Cannot change role of superAdmin" });
    }

    staff.role = role;
    await staff.save();

    res.status(200).json({ message: "Role updated successfully", staff });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Staff by ID
export const getStaffById = async (req, res) => {
  try {
    const { id } = req.params;
    const staff = await Staff.findById(id).select("-password");

    if (!staff) {
      return res.status(404).json({ message: "Staff not found" });
    }

    // Prevent normal staff from viewing superAdmin details
    if (staff.role === "superAdmin" && req.user.role !== "superAdmin") {
      return res.status(403).json({ message: "Access denied to SuperAdmin details" });
    }

    res.status(200).json({ success: true, staff });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Update Staff
export const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = { ...req.body };

    // Never allow updating these directly
    delete updatedData.password;
    delete updatedData.employeeId;

    const staff = await Staff.findById(id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });

    if (staff.role === "superAdmin" && req.user.role !== "superAdmin") {
      return res.status(403).json({ message: "You are not authorized to edit SuperAdmin details" });
    }

    const oldData = staff.toObject();
    const changes = getChangedFields(oldData, updatedData);

    // Apply changes to staff document
    Object.assign(staff, updatedData);

    // If there are changes, push to editHistory
    if (Object.keys(changes).length > 0) {
      staff.editHistory = staff.editHistory || [];
      staff.editHistory.push({
        editedBy: req.user?.id,
        changes,
        action: "update",
      });
    }

    await staff.save();
    res.status(200).json({ message: "Staff updated successfully", staff });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete Staff
export const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const staff = await Staff.findById(id);

    if (!staff) return res.status(404).json({ message: "Staff not found" });

    await Staff.findByIdAndDelete(id);
    res.status(200).json({ message: "Staff deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Change Staff Password
export const changeStaffPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;
console.log(req.body);

    // Validate input
    if (!currentPassword || !newPassword ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    

    const staff = await Staff.findById(id);
    if (!staff) return res.status(404).json({ message: "Staff not found" });

    // Prevent normal staff from changing other staff's password
    // if (req.user.role !== "superAdmin" && req.user.id !== staff._id.toString()) {
    //   return res.status(403).json({ message: "You are not authorized to change this password" });
    // }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, staff.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    staff.password = hashedPassword;
    await staff.save();

    res.status(200).json({ message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};


export const AllStaffData = async (req,res)=>{
  // console.log(req.params);
  const {staffID} = req.params
  console.log(staffID);
  try{
    const StaffDetails = await Staff.findById(staffID)
    // console.log(StaffDetails);
   if (!StaffDetails) return res.status(404).json({ message: "Staff not found" });
    res.status(200).json({ message: "Details fetched successfully", StaffDetails });
    
  }
  catch(e){
    console.log(e);
    res.status(500).json({ message: "Server error" });
  }
  
}

export const getAuditLogs = async (req, res) => {
  try {
    if (req.user.role !== "superAdmin") {
      return res.status(403).json({ message: "Access denied. SuperAdmin only." });
    }

    // 1. Fetch all staff members that have editHistory
    const staffs = await Staff.find({ "editHistory.0": { $exists: true } })
      .populate("editHistory.editedBy", "name email");

    // 2. Fetch all students that have history
    const students = await Student.find({ "history.0": { $exists: true } });

    // 3. Fetch all payments that have editHistory
    const payments = await Payment.find({ "editHistory.0": { $exists: true } });

    const logs = [];

    // Process Staff edit histories
    staffs.forEach(staff => {
      if (staff.editHistory) {
        staff.editHistory.forEach(edit => {
          logs.push({
            id: edit._id,
            timestamp: edit.timestamp || new Date(),
            type: "staff",
            targetName: staff.name,
            targetId: staff.employeeId || staff._id,
            editedBy: edit.editedBy?.name || edit.editedBy?.email || "Unknown",
            editedByEmail: edit.editedBy?.email || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // Process Student edit histories
    students.forEach(student => {
      if (student.history) {
        student.history.forEach(edit => {
          logs.push({
            id: edit._id,
            timestamp: edit.updatedAt || new Date(),
            type: "student",
            targetName: student.name,
            targetId: student.formId || student._id,
            editedBy: edit.updatedByName || edit.updatedBy || "Unknown",
            editedByEmail: edit.updatedByEmail || ((edit.updatedBy && typeof edit.updatedBy === 'string' && edit.updatedBy.includes("@")) ? edit.updatedBy : ""),
            changes: edit.changes || {}
          });
        });
      }
    });

    // Process Payment edit histories
    payments.forEach(payment => {
      if (payment.editHistory) {
        payment.editHistory.forEach(edit => {
          logs.push({
            id: edit._id,
            timestamp: edit.timestamp || new Date(),
            type: "payment",
            targetName: payment.memberName || "Unknown",
            targetId: payment._id,
            editedBy: edit.editedByName || "Unknown",
            editedByEmail: edit.editedByEmail || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // Sort chronologically (newest first)
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({ success: true, logs });
  } catch (err) {
    console.error("Error fetching audit logs:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



