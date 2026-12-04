import Staff from "../models/staff.js";
import Student from "../models/Student.js";
import { getChangedFields } from "../utils/getChangedFields.js";
import { escapeRegex } from "../utils/sanitize.js";
import { notifySuperAdmins } from "./notificationController.js";
import {
  toTitleCase,
  formatStudentPayload,
  createStudent as createStudentService,
} from "../services/studentService.js";

// 🟢 Create new student (internship or project) with atomic sequence generation
export const createStudent = async (req, res) => {
  try {
    const savedStudent = await createStudentService(req.body);

    // Notify SuperAdmins
    await notifySuperAdmins({
      title: `New Student Registered: ${savedStudent.name || savedStudent.formId} 🎓`,
      message: `${req.user?.name || 'Staff'} registered student "${savedStudent.name || ''}" (${savedStudent.formId}) - ${(savedStudent.category || 'internship').toUpperCase()}`,
      type: "student",
      link: "/admin/students",
      excludeUser: req.user?._id
    });

    res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: { formId: savedStudent.formId },
    });
  } catch (err) {
    console.error("❌ Error creating student:", err);
    res.status(500).json({ success: false, message: err.message || "Server Error" });
  }
};

export const getStudents = async (req, res) => {
  try {
    const { category, institution, search, page, limit } = req.query;
    const filter = { isDeleted: { $ne: true } };
    if (category) filter.category = category;
    if (institution) filter.institution = institution;

    const { role, _id } = req.user || {};
    if (role === "staff") {
      filter["assignedStaff.staffId"] = _id;
    }

    // Exclude KTU internships from general student list
    filter.formId = { $not: /^KTU-/ };

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { formId: { $regex: safeSearch, $options: "i" } },
        { college: { $regex: safeSearch, $options: "i" } },
        { phone: { $regex: safeSearch, $options: "i" } },
        { examRegistrationNumber: { $regex: safeSearch, $options: "i" } },
      ];
    }

    let query = Student.find(filter)
      .populate({ path: "assignedStaff.staffId", select: "name email phone phoneNumber role" })
      .sort({ createdAt: -1 });

    if (page || limit) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      const skip = (pageNum - 1) * limitNum;

      const total = await Student.countDocuments(filter);
      const students = await query.skip(skip).limit(limitNum).lean();

      return res.status(200).json({
        success: true,
        count: students.length,
        total,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        data: students,
      });
    }

        const students = await query.lean();

        res.status(200).json({
            success: true,
            count: students.length,
            data: students,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// ... (existing getStudentById and updateStudent) ...

// ✅ Update Project Progress (Student Status & Staff Status)
export const updateProjectProgress = async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            percentage, 
            studentPercentage, 
            status, 
            message, 
            studentMessage, 
            staffPercentage, 
            staffCompletionPercentage, 
            staffMessage, 
            staffStatusMessage 
        } = req.body;
        const { name, _id } = req.user;

        const student = await Student.findById(id);
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        // Authorization check: Staff/TL must be assigned to this student
        const isAssigned = student.assignedStaff.some(
            (s) => s.staffId.toString() === _id.toString()
        );
        const isAdmin = ["admin", "superAdmin", "teamlead"].includes(req.user.role);

        if (!isAssigned && !isAdmin) {
            return res.status(403).json({ success: false, message: "Not authorized to update this project" });
        }

        // Update Overall Project Status
        if (status) {
            student.projectStatus = status;
            if (student.paymentInfo) {
                const totalPaid = student.paymentInfo.totalPaid || 0;
                const totalDiscount = student.paymentInfo.totalDiscount || 0;
                student.paymentInfo.balance = Math.max(0, (student.fees || 0) - totalPaid - totalDiscount);
            }
        }

        // 1. Update Student Status / Progress
        const targetStudentPct = studentPercentage !== undefined ? studentPercentage : percentage;
        const targetStudentMsg = (studentMessage !== undefined ? studentMessage : message)?.trim();

        // 2. Update Staff Status / Progress
        const targetStaffPct = staffPercentage !== undefined ? staffPercentage : staffCompletionPercentage;
        const targetStaffMsg = (staffMessage !== undefined ? staffMessage : staffStatusMessage)?.trim();

        // Require status message when updating
        if (!targetStudentMsg && !targetStaffMsg) {
            return res.status(400).json({ 
                success: false, 
                message: "Status message is required! Please enter a progress update message." 
            });
        }

        if (targetStudentPct !== undefined) {
            student.completionPercentage = targetStudentPct;
        }
        if (targetStudentMsg) {
            student.progressHistory.push({
                message: targetStudentMsg,
                percentage: targetStudentPct ?? student.completionPercentage,
                updatedBy: name,
                updatedAt: new Date(),
            });
        }

        if (targetStaffPct !== undefined) {
            student.staffCompletionPercentage = targetStaffPct;
        }
        if (targetStaffMsg) {
            if (!student.staffProgressHistory) student.staffProgressHistory = [];
            student.staffProgressHistory.push({
                message: targetStaffMsg,
                percentage: targetStaffPct ?? student.staffCompletionPercentage,
                updatedBy: name,
                updatedAt: new Date(),
            });
        }

        await student.save();

        res.status(200).json({
            success: true,
            message: "Project progress updated successfully",
            data: student,
        });
    } catch (err) {
        console.error("❌ Error updating project progress:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};


export const getStudentsByStaff = async (req, res) => {
    try {
        const staffId = req.user._id;
        const { page, limit } = req.query;
        const filter = { "assignedStaff.staffId": staffId };

        let query = Student.find(filter)
            .populate({ path: "assignedStaff.staffId", select: "name email phone phoneNumber role" })
            .sort({ createdAt: -1 });

        if (page || limit) {
            const pageNum = parseInt(page, 10) || 1;
            const limitNum = parseInt(limit, 10) || 10;
            const skip = (pageNum - 1) * limitNum;

            const total = await Student.countDocuments(filter);
            const students = await query.skip(skip).limit(limitNum);

            return res.status(200).json({
                success: true,
                count: students.length,
                total,
                totalPages: Math.ceil(total / limitNum),
                currentPage: pageNum,
                data: students,
            });
        }

        const students = await query;

        res.status(200).json({
            success: true,
            count: students.length,
            data: students,
        });
    } catch (err) {
        console.error("❌ Error fetching staff students:", err);
        res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
};

// 🟠 Get student by ID
export const getStudentById = async (req, res) => {
    try {
        const { id } = req.params;
        const student = await Student.findById(id);
        if (!student)
            return res
                .status(404)
                .json({ success: false, message: "Student not found" });

        res.status(200).json({ success: true, data: student });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// 🔵 Update student (with history)
export const updateStudent = async (req, res) => {
    try {
        console.log(req.body);

        const { id } = req.params;
        console.log(id);

        const updatedData = formatStudentPayload(req.body);

        const existing = await Student.findById(id);
        if (!existing)
            return res
                .status(404)
                .json({ success: false, message: "Student not found" });

        const oldData = existing.toObject();

        console.log("Tracking changes for student update:", { oldData, updatedData });
        const changes = getChangedFields(oldData, updatedData);

        if (Object.keys(changes).length === 0) {
            return res
                .status(200)
                .json({
                    success: true,
                    message: "No changes detected",
                    data: existing,
                });
        }

        // Handle payment status update logic
        const currentStatus = updatedData.projectStatus !== undefined ? updatedData.projectStatus : existing.projectStatus;

        if (currentStatus === "dropped") {
            updatedData.paymentInfo = {
                ...(existing.paymentInfo ? existing.paymentInfo.toObject() : {}),
                ...(updatedData.paymentInfo || {})
            };
            updatedData.paymentInfo.balance = 0;
        } else if (updatedData.paymentInfo || updatedData.fees !== undefined) {
            const newFees = updatedData.fees !== undefined ? Number(updatedData.fees) : existing.fees;
            const newTotalPaid = updatedData.paymentInfo?.totalPaid !== undefined 
                ? Number(updatedData.paymentInfo.totalPaid) 
                : (existing.paymentInfo?.totalPaid || 0);
            const newTotalDiscount = updatedData.paymentInfo?.totalDiscount !== undefined
                ? Number(updatedData.paymentInfo.totalDiscount)
                : (existing.paymentInfo?.totalDiscount || 0);

            updatedData.paymentStatus = (newTotalPaid + newTotalDiscount >= newFees && newFees > 0) ? "completed" : "pending";
            
            updatedData.paymentInfo = {
                ...(existing.paymentInfo ? existing.paymentInfo.toObject() : {}),
                ...(updatedData.paymentInfo || {})
            };
            updatedData.paymentInfo.balance = Math.max(0, newFees - newTotalPaid - newTotalDiscount);
        } else if (updatedData.projectStatus !== undefined && existing.projectStatus === "dropped") {
            // Status changed from dropped to something else
            const fees = existing.fees || 0;
            const totalPaid = existing.paymentInfo?.totalPaid || 0;
            const totalDiscount = existing.paymentInfo?.totalDiscount || 0;
            updatedData.paymentInfo = {
                ...(existing.paymentInfo ? existing.paymentInfo.toObject() : {}),
                balance: Math.max(0, fees - totalPaid - totalDiscount)
            };
        }

        const updated = await Student.findByIdAndUpdate(
            id,
            {
                $set: updatedData,
                $push: {
                    history: {
                        updatedBy: req.user?.name || req.user?.email || "superadmin",
                        updatedByName: req.user?.name || req.user?.email || "superadmin",
                        updatedByEmail: req.user?.email || "",
                        updatedAt: new Date(),
                        changes,
                    },
                },
            },
            { new: true, runValidators: true }
        );

        // Notify SuperAdmins about student edit
        const changeSummary = changes && changes.length > 0
            ? changes.map(c => `${c.field}: ${c.oldValue !== undefined ? c.oldValue : 'none'} → ${c.newValue}`).join(", ")
            : "Details updated";

        await notifySuperAdmins({
            title: `Student Updated: ${updated.name || updated.formId} 🎓`,
            message: `${req.user?.name || req.user?.email || 'Staff'} updated student "${updated.name}" (${updated.formId}). Changes: ${changeSummary}`,
            type: "student",
            link: "/admin/students",
            excludeUser: req.user?._id
        });

        res.status(200).json({
            success: true,
            message: "Student updated successfully",
            data: updated,
        });
    } catch (err) {
        console.error("❌ Error updating student:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// 🔴 Delete student (Soft delete with mandatory reason, audit history & SuperAdmin notification)
export const deleteStudent = async (req, res) => {
    try {
        const { id } = req.params;
        const reason = (req.body?.reason || req.query?.reason || "").trim();

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: "A reason for deleting the student is mandatory."
            });
        }

        const student = await Student.findOne({ _id: id, isDeleted: { $ne: true } });
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found or already deleted"
            });
        }

        const staffId = req.user?._id || req.user?.id;
        const staffName = req.user?.name || "Staff";
        const staffEmail = req.user?.email || "";
        const staffRole = req.user?.role || "admin";

        // Soft delete metadata
        student.isDeleted = true;
        student.deletedAt = new Date();
        student.deletedBy = staffId;
        student.deletedByName = staffName;
        student.deletedByEmail = staffEmail;
        student.deletedByRole = staffRole;
        student.deleteReason = reason;

        // Record in audit trail / history
        student.history = student.history || [];
        student.history.push({
            updatedBy: staffId ? String(staffId) : (staffEmail || staffName),
            updatedByName: staffName,
            updatedByEmail: staffEmail,
            updatedAt: new Date(),
            action: "delete",
            reason: reason,
            changes: {
                status: { from: "active", to: "deleted" },
                reason: { from: "None", to: reason },
                studentName: { from: student.name || "N/A", to: student.name || "N/A" },
                formId: { from: student.formId || student.groupNo || "N/A", to: student.formId || student.groupNo || "N/A" },
                category: { from: (student.category || "").toUpperCase(), to: (student.category || "").toUpperCase() },
                course: { from: student.course || student.technology || student.domain || "N/A", to: student.course || student.technology || student.domain || "N/A" },
                college: { from: student.college || "N/A", to: student.college || "N/A" },
                phone: { from: student.phone || "N/A", to: student.phone || "N/A" },
            }
        });

        await student.save();

        // Notify SuperAdmins about student deletion with the reason
        try {
            await notifySuperAdmins({
                title: `Student Deleted: ${student.name || student.formId} 🗑️`,
                message: `${staffName} (${staffRole}) deleted student "${student.name || ''}" (${student.formId || student.groupNo || ''}). Reason: "${reason}"`,
                type: "student",
                link: "/superadmin/edit-logs",
                excludeUser: req.user?._id
            });
        } catch (notifErr) {
            console.error("Error dispatching student delete notification:", notifErr);
        }

        res.status(200).json({
            success: true,
            message: `Student "${student.name}" deleted successfully. Reason logged in audit trail.`
        });
    } catch (err) {
        console.error("❌ Error deleting student:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

// for payment

// export const getstudentNamesById = async (req, res) => {
//   console.log(req.query);

//   try {
//     const { id } = req.query;

//     if (!id) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide an ID",
//       });
//     }

//     // Search for either formId or groupNo
//     const registrations = await Student.find(
//       {
//         $or: [{ formId: id }, { groupNo: id }],
//       },
//       {
//         name: 1,
//         groupMembers: 1,
//         groupNo: 1,
//         formId: 1,
//         category: 1,
//         paymentInfo: 1,
//         college: 1,
//         fees: 1,
//         category: 1,
//         _id: 0,
//       }
//     );

//     if (!registrations || registrations.length === 0) {
//       return res.status(404).json({
//         success: false,
//         message: "No registration found for the given ID",
//       });
//     }

//     // Format response
//     const formatted = registrations.map((reg) => ({
//       formId: reg.formId,
//       groupNo: reg.groupNo,
//       type: reg.category,
//       studentName: reg.name,
//       fees: reg.fees,
//       balance: reg.paymentInfo.balance,
//       college: reg.college,
//       category: reg.category,
//       groupMembers: reg.groupMembers || [],
//     }));

//     res.status(200).json({
//       success: true,
//       data: formatted,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({
//       success: false,
//       message: "Server Error",
//     });
//   }
// };

export const getstudentNamesById = async (req, res) => {
    console.log("🔍 Query Params:", req.query);

    try {
        const { id } = req.query;
        const trimmedId = id.trim();

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Please provide an ID (formId)",
            });
        }

        // ✅ Search by formId (case-insensitive) or phone
        const students = await Student.find(
            { $or: [ { formId: { $regex: new RegExp(`^${trimmedId}$`, "i") } }, { phone: trimmedId }, { "groupMembers.phone": trimmedId } ] }
        );

        console.log("📦 Students found:", students.length);

        if (!students || students.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No student found for the given formId",
            });
        }

        const formatted = students.map((stu) => ({
            _id: stu._id,
            formId: stu.formId,
            institution: stu.institution,
            category: stu.category,
            phone: stu.phone || null,
            name: stu.name || null,
            studentName:
                stu.category !== "project"
                    ? (stu.name || "N/A")
                    : stu.groupMembers?.[0]?.name || "N/A",
            projectName: stu.projectName || null,
            technology: stu.technology || stu.course || stu.technologyPreferred || null,
            course: stu.course || stu.technology || stu.technologyPreferred || null,
            college: stu.college || null,
            department: stu.department || null,
            gender: stu.gender || "male",
            fees: stu.fees,
            balance: stu.paymentInfo?.balance ?? 0,
            paymentStatus: stu.paymentStatus || "pending",
            groupMembers: stu.groupMembers || [],
            preferredDuration: stu.preferredDuration || null,
            duration: stu.preferredDuration || null,
            dateOfJoining: stu.dateOfJoining || null,
            regNumber: stu.regNumber || stu.examRegistrationNumber || null,
        }));

        res.status(200).json({
            success: true,
            data: formatted,
        });
    } catch (err) {
        console.error("❌ Error fetching student by ID:", err);
        res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
};
export const updateProjectStatus = async (req, res) => {
    console.log(req.body, "rrrrrrrrrrrrrrrrrrrrrr");

    try {
        const { id } = req.params; // Student ID (MongoDB _id or formId)
        console.log(id);

        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: "Please provide a new project status",
            });
        }

        // ✅ Validate allowed status values (optional but recommended)
        const allowedStatuses = ["joined", "not started", "ongoing", "completed", "dropped", "assigned"];
        if (!allowedStatuses.includes(status.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: `Invalid project status. Allowed: ${allowedStatuses.join(
                    ", "
                )}`,
            });
        }

        const studentObj = await Student.findById(id);
        if (!studentObj) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        const fees = studentObj.fees || 0;
        const totalPaid = studentObj.paymentInfo?.totalPaid || 0;
        const totalDiscount = studentObj.paymentInfo?.totalDiscount || 0;
        const updateObj = { 
          projectStatus: status,
          "paymentInfo.balance": Math.max(0, fees - totalPaid - totalDiscount)
        };

        // ✅ Find and update project status
        const updated = await Student.findOneAndUpdate(
            { _id: id },
            {
                $set: updateObj,
            },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Project status updated successfully",
            data: {
                formId: updated.formId,
                projectStatus: updated.status,
            },
        });
    } catch (err) {
        console.error("❌ Error updating project status:", err);
        res.status(500).json({
            success: false,
            message: "Server Error",
        });
    }
};

// routes/studentRoutes.js
export const assignStaffToStudent = async (req, res) => {
    console.log(req.body);

    try {
        const { studentId, staffIds } = req.body;

        if (!studentId || !staffIds || !Array.isArray(staffIds)) {
            return res.status(400).json({
                success: false,
                message: "Student ID and staff IDs array are required"
            });
        }

        // Find the student
        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        // Get staff details
        const staffMembers = await Staff.find({
            _id: { $in: staffIds }
        });

        if (staffMembers.length !== staffIds.length) {
            return res.status(404).json({
                success: false,
                message: "Some staff members not found"
            });
        }

        // Prepare staff assignment data
        const staffAssignments = staffMembers.map(staff => ({
            staffId: staff._id,
            staffName: staff.name,
            staffPhone: staff.phone || staff.phoneNumber || "",
            staffRole: staff.role || "staff",
            staffEmployeeId: staff.employeeId,
            assignedBy: req.user?.email || "system",
            assignedAt: new Date()
        }));

        // Update student with assigned staff (without altering projectStatus)
        const updatedStudent = await Student.findByIdAndUpdate(
            studentId,
            {
                $set: {
                    assignedStaff: staffAssignments
                }
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: "Staff assigned successfully",
            data: updatedStudent
        });

    } catch (err) {
        console.error("❌ Error assigning staff:", err);
        res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
};


// routes/studentRoutes.js
