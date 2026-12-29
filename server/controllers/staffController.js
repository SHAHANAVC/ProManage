import Staff from "../models/staff.js";
import Student from "../models/Student.js";
import Payment from "../models/Payment.js";
import Task from "../models/Task.js";
import Client from "../models/Client.js";
import Expense from "../models/Expense.js";
import bcrypt from "bcrypt";
import { getChangedFields } from "../utils/getChangedFields.js";
import Credit from "../models/Credit.js";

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
      role,
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: "Required fields missing" });
    }

    if (role === "superAdmin" && req.user?.role !== "superAdmin") {
      return res.status(403).json({ message: "You are not authorized to assign the superAdmin role" });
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

    const newStaff = new Staff({
      name,
      email,
      password,
      address,
      phone,
      dob,
      qualification,
      dateOfJoining,
      department,
      designation,
      emergencyContact,
      status: status || "active",
      role: role || "staff",
    });

    await newStaff.save();

    res.status(201).json({
      success: true,
      message: "Staff registered successfully",
      staff: {
        _id: newStaff._id,
        name: newStaff.name,
        email: newStaff.email,
        role: newStaff.role,
        department: newStaff.department,
        designation: newStaff.designation,
        phone: newStaff.phone,
        status: newStaff.status,
      }
    });
  } catch (err) {
    console.error("Staff registration error:", err);
    res.status(500).json({ success: false, message: err.message || "Server error" });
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

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const staff = await Staff.findById(id).select("+password");
    if (!staff) return res.status(404).json({ message: "Staff not found" });

    // Prevent normal staff from changing other staff's password
    if (req.user && req.user.role !== "superAdmin" && req.user._id?.toString() !== staff._id?.toString()) {
      return res.status(403).json({ message: "You are not authorized to change this password" });
    }

    // Verify current password using model method
    const isMatch = await staff.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Set new password (pre-save hook will hash it)
    staff.password = newPassword;
    await staff.save();

    res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


export const AllStaffData = async (req, res) => {
  // console.log(req.params);
  const { staffID } = req.params
  console.log(staffID);
  try {
    const StaffDetails = await Staff.findById(staffID)
    // console.log(StaffDetails);
    if (!StaffDetails) return res.status(404).json({ message: "Staff not found" });
    res.status(200).json({ message: "Details fetched successfully", StaffDetails });

  }
  catch (e) {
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
            targetId: staff.employeeId ? `Emp ID: ${staff.employeeId}` : "",
            editedBy: edit.editedBy?.name || edit.editedBy?.email || "Unknown",
            editedByEmail: edit.editedBy?.email || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // Process Student edit histories (including soft-deletions)
    students.forEach(student => {
      if (student.history) {
        student.history.forEach(edit => {
          const isDelete = edit.action === "delete";
          const displayId = student.formId
            ? `Form ID: ${student.formId}`
            : (student.groupNo ? `Group: ${student.groupNo}` : "");

          logs.push({
            id: edit._id,
            timestamp: edit.updatedAt || new Date(),
            type: "student",
            action: edit.action || "update",
            targetName: `${isDelete ? '[DELETED] ' : ''}${student.name || student.projectName || 'Unnamed Student'}${student.category ? ` (${student.category.toUpperCase()})` : ''}`,
            targetId: displayId,
            editedBy: edit.updatedByName || edit.updatedBy || "Unknown",
            editedByEmail: edit.updatedByEmail || ((edit.updatedBy && typeof edit.updatedBy === 'string' && edit.updatedBy.includes("@")) ? edit.updatedBy : ""),
            reason: edit.reason || (isDelete ? student.deleteReason : "") || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // Process Payment edit histories
    payments.forEach(payment => {
      if (payment.editHistory) {
        payment.editHistory.forEach(edit => {
          const displayId = payment.formId
            ? `Form ID: ${payment.formId}`
            : payment.groupNo
              ? `Group No: ${payment.groupNo}`
              : "";

          logs.push({
            id: edit._id,
            timestamp: edit.timestamp || new Date(),
            type: "payment",
            action: edit.action || "update",
            targetName: payment.memberName || "Unknown",
            targetId: displayId,
            editedBy: edit.editedByName || "Unknown",
            editedByEmail: edit.editedByEmail || "",
            editedByRole: edit.editedByRole || "",
            reason: edit.reason || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // 4. Fetch all tasks that have editHistory
    const tasks = await Task.find({ "editHistory.0": { $exists: true } });

    // Process Task edit histories
    tasks.forEach(task => {
      if (task.editHistory) {
        task.editHistory.forEach(edit => {
          logs.push({
            id: edit._id,
            timestamp: edit.timestamp || new Date(),
            type: "task",
            targetName: task.title,
            targetId: "",
            editedBy: edit.editedByName || "Unknown",
            editedByEmail: edit.editedByEmail || "",
            changes: edit.changes || {}
          });
        });
      }
    });

    // 5. Fetch all expenses that have editHistory (including soft-deleted ones)
    const expenses = await Expense.find({ "editHistory.0": { $exists: true } });

    // Process Expense edit/delete histories
    expenses.forEach(expense => {
      if (expense.editHistory) {
        expense.editHistory.forEach(edit => {
          const isDelete = edit.action === "delete";
          logs.push({
            id: edit._id,
            timestamp: edit.timestamp || new Date(),
            type: "expense",
            action: edit.action || "update",
            targetName: `${isDelete ? '[DELETED] ' : ''}${expense.category} (₹${expense.amount}) - ${expense.company?.toUpperCase()}`,
            targetId: `Exp: #${expense._id.toString().slice(-6)}`,
            editedBy: edit.editedByName || "Unknown",
            editedByEmail: edit.editedByEmail || "",
            editedByRole: edit.editedByRole || "",
            reason: edit.reason || "",
            changes: edit.changes || {}
          });
        });
      }
    });


  
    // Process Credit and Repayment edit/delete histories
    const credits = await Credit.find({
      "editHistory.0": { $exists: true },
    });

    credits.forEach((credit) => {
      if (credit.editHistory?.length) {
        credit.editHistory.forEach((edit) => {
          const isDelete = edit.action === "delete";
          const isRepayment = edit.recordType === "repayment";

          logs.push({
            id: edit._id,

            // Use the actual saved history timestamp
            timestamp: edit.editedAt || null,

            type: isRepayment ? "repayment" : "credit",
            action: edit.action || "update",

            targetName: isRepayment
              ? `Repayment - ${credit.lenderName} (${credit.creditId})`
              : `${isDelete ? "[DELETED] " : ""}${credit.lenderName} (₹${credit.borrowedAmount}) - ${credit.institution?.toUpperCase()}`,

            targetId: `Credit: #${credit.creditId}`,

            editedBy: edit.editedByName || "Unknown",
            editedByEmail: edit.editedByEmail || "",
            editedByRole: edit.editedByRole || "",

            reason: edit.reason || "",
            changes: edit.changes || {},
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

// ✅ Get Daily Staff Activity & Updates Overview (Tasks, Projects, Clients, Students)
export const getDailyStaffUpdates = async (req, res) => {
  try {
    const { staffId, date } = req.query;

    let filterByDate = true;
    let startOfDay, endOfDay;

    if (date === 'all') {
      filterByDate = false;
    } else {
      let year, month, day;
      if (date && date.includes('-')) {
        const parts = date.split('-');
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        day = parseInt(parts[2], 10);
      } else {
        const now = new Date();
        year = now.getFullYear();
        month = now.getMonth();
        day = now.getDate();
      }

      startOfDay = new Date(year, month, day, 0, 0, 0, 0);
      endOfDay = new Date(year, month, day, 23, 59, 59, 999);
    }

    // Lookup staff details if staffId is provided
    let targetStaffName = "";
    if (staffId) {
      const staffDoc = await Staff.findById(staffId);
      if (staffDoc) {
        targetStaffName = staffDoc.name;
      }
    }

    const updates = [];

    // 1. Fetch Task Progress Updates
    let taskFilter = {};
    if (staffId) {
      taskFilter = { assignedTo: staffId };
    }

    const tasks = await Task.find(taskFilter)
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email")
      .populate("progressUpdates.updatedBy", "name email");

    tasks.forEach(task => {
      if (task.progressUpdates && task.progressUpdates.length > 0) {
        task.progressUpdates.forEach(update => {
          const updateDate = new Date(update.date);
          if (!filterByDate || (updateDate >= startOfDay && updateDate <= endOfDay)) {
            const author = update.updatedBy || task.assignedTo;
            updates.push({
              id: update._id ? update._id.toString() : `${task._id}-${updateDate.getTime()}`,
              taskId: task._id,
              category: "task",
              categoryLabel: "Task Progress",
              title: task.title,
              message: update.message,
              status: update.status,
              staffName: update.updatedByName || author?.name || "Staff Member",
              staffId: author?._id || author,
              staffEmail: author?.email || "",
              timestamp: update.date,
              isEdited: update.isEdited || false,
              editedAt: update.editedAt,
            });
          }
        });
      }
    });

    // 2. Fetch Client Project Notes / Updates
    const clients = await Client.find()
      .populate("notes.addedBy", "name email");

    clients.forEach(client => {
      if (client.notes && client.notes.length > 0) {
        client.notes.forEach(note => {
          const noteDate = new Date(note.date);
          const authorId = note.addedBy?._id?.toString() || note.addedBy?.toString();
          const authorName = note.addedBy?.name || "";

          const isStaffMatch = !staffId ||
            authorId === staffId ||
            (targetStaffName && authorName.toLowerCase() === targetStaffName.toLowerCase());

          if (!filterByDate || (noteDate >= startOfDay && noteDate <= endOfDay)) {
            if (isStaffMatch) {
              updates.push({
                id: note._id || `${client._id}-${noteDate.getTime()}`,
                category: "client_project",
                categoryLabel: "Client Project",
                title: `${client.clientName} (${client.projectName})`,
                message: note.text,
                status: client.status,
                staffName: note.addedBy?.name || "Staff Member",
                staffId: note.addedBy?._id || authorId,
                staffEmail: note.addedBy?.email || "",
                timestamp: note.date
              });
            }
          }
        });
      }
    });

    // 3. Fetch Student Project & Internship Progress Updates
    const students = await Student.find({
      $or: [
        { "progressHistory.0": { $exists: true } },
        { "staffProgressHistory.0": { $exists: true } },
        { "history.0": { $exists: true } }
      ]
    });

    students.forEach(student => {
      // Helper to check if student update editor matches selected staff
      const checkStaffMatch = (editorName) => {
        if (!staffId) return true;
        if (!editorName) return false;
        if (targetStaffName && editorName.toLowerCase().trim() === targetStaffName.toLowerCase().trim()) return true;
        return editorName.toLowerCase().includes(staffId.toLowerCase()) || editorName === staffId;
      };

      // Process progressHistory (Student Progress updates)
      if (student.progressHistory && student.progressHistory.length > 0) {
        student.progressHistory.forEach(hist => {
          const histDate = new Date(hist.updatedAt || student.updatedAt);
          if (!filterByDate || (histDate >= startOfDay && histDate <= endOfDay)) {
            const editorName = hist.updatedBy || "Staff Member";

            if (checkStaffMatch(editorName)) {
              const displayTitle = student.category === "project"
                ? (student.projectName || student.name || student.formId)
                : `${student.name || student.formId} (${student.course || student.technologyPreferred || 'Internship'})`;

              updates.push({
                id: hist._id || `${student._id}-ph-${histDate.getTime()}`,
                category: student.category === "project" ? "academic_project" : "internship",
                categoryLabel: student.category === "project" ? "Student Progress Update" : "Internship Update",
                title: displayTitle,
                message: hist.message ? `${hist.message} (${hist.percentage || 0}% Complete)` : `${hist.percentage || 0}% Progress updated`,
                status: `${hist.percentage || 0}%`,
                staffName: editorName,
                staffId: editorName,
                staffEmail: "",
                timestamp: histDate
              });
            }
          }
        });
      }

      // Process staffProgressHistory (Staff Guidance Updates)
      if (student.staffProgressHistory && student.staffProgressHistory.length > 0) {
        student.staffProgressHistory.forEach(hist => {
          const histDate = new Date(hist.updatedAt || student.updatedAt);
          if (!filterByDate || (histDate >= startOfDay && histDate <= endOfDay)) {
            const editorName = hist.updatedBy || "Staff Member";

            if (checkStaffMatch(editorName)) {
              const displayTitle = student.category === "project"
                ? (student.projectName || student.name || student.formId)
                : `${student.name || student.formId} (${student.course || student.technologyPreferred || 'Internship'})`;

              updates.push({
                id: hist._id || `${student._id}-sph-${histDate.getTime()}`,
                category: student.category === "project" ? "academic_project" : "internship",
                categoryLabel: student.category === "project" ? "Staff Progress Update" : "Internship Guidance",
                title: displayTitle,
                message: hist.message ? `${hist.message} (${hist.percentage || 0}% Complete)` : `${hist.percentage || 0}% Guidance updated`,
                status: `${hist.percentage || 0}%`,
                staffName: editorName,
                staffId: editorName,
                staffEmail: "",
                timestamp: histDate
              });
            }
          }
        });
      }

      // Process structural edit history
      if (student.history && student.history.length > 0) {
        student.history.forEach(hist => {
          const histDate = new Date(hist.updatedAt || hist.timestamp || student.updatedAt);
          if (!filterByDate || (histDate >= startOfDay && histDate <= endOfDay)) {
            const editorName = hist.updatedByName || hist.updatedBy || "Staff Member";
            const editorEmail = hist.updatedByEmail || "";

            if (checkStaffMatch(editorName)) {
              updates.push({
                id: hist._id || `${student._id}-h-${histDate.getTime()}`,
                category: student.category === "project" ? "academic_project" : "internship",
                categoryLabel: student.category === "project" ? "Academic Project" : "Internship",
                title: `${student.name || 'Student'} (${student.formId || student.category})`,
                message: hist.changes ? `Updated fields: ${Object.keys(hist.changes).join(", ")}` : "Student details updated",
                status: student.projectStatus || student.paymentStatus || "Updated",
                staffName: editorName,
                staffEmail: editorEmail,
                timestamp: histDate
              });
            }
          }
        });
      }
    });

    // Sort chronologically (newest updates first)
    updates.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({
      success: true,
      date: filterByDate ? startOfDay.toISOString().split("T")[0] : "all",
      totalUpdates: updates.length,
      updates
    });

  } catch (err) {
    console.error("Error fetching daily staff updates:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



