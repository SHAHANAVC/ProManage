import Student from "../models/Student.js";
import Counter from "../models/Counter.js";
import { escapeRegex } from "../utils/sanitize.js";

// POST /api/ktu/register
export const registerStudent = async (req, res) => {
    try {
        const {
            name, email, department, semester, college, phone, gender,
            technologyPreferred, preferredDate, laptopAvailable,
            examRegistrationNumber, internshipOption, academicYear, batchYear
        } = req.body;

        // Basic validation
        if (!name || !department || !semester || !college || !phone || !technologyPreferred || !preferredDate || !examRegistrationNumber || !internshipOption) {
            return res.status(400).json({ success: false, message: "All fields are required." });
        }

        // Phone validation
        const cleanPhone = String(phone).trim();
        if (!/^[6-9]\d{9}$/.test(cleanPhone) && !/^\d{10}$/.test(cleanPhone)) {
            return res.status(400).json({ success: false, message: "Please provide a valid 10-digit mobile number." });
        }

        // Email validation (if provided or required)
        const cleanEmail = email ? String(email).trim().toLowerCase() : "";
        if (cleanEmail && !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
            return res.status(400).json({ success: false, message: "Please provide a valid email address." });
        }

        const currentYear = new Date().getFullYear();
        const sequenceKey = `KTU-${currentYear}`;
        const prefix = `KTU-${currentYear}-`;

        let isUnique = false;
        let formId = "";

        while (!isUnique) {
            const nextNumber = await Counter.getNextSequence(sequenceKey);
            formId = `${prefix}${String(nextNumber).padStart(3, '0')}`;
            const existing = await Student.findOne({ formId }).select("_id").lean();
            if (!existing) {
                isUnique = true;
            } else {
                const highestDoc = await Student.findOne({
                    formId: { $regex: `^${prefix}\\d+$` }
                }).sort({ formId: -1 }).select("formId").lean();

                if (highestDoc && highestDoc.formId) {
                    const numPart = parseInt(highestDoc.formId.replace(prefix, ""), 10);
                    if (!isNaN(numPart) && numPart >= nextNumber) {
                        await Counter.findByIdAndUpdate(sequenceKey, { $max: { seq: numPart } }, { upsert: true });
                    }
                }
            }
        }

        const finalBatch = (academicYear || batchYear || "").trim();

        const newStudent = new Student({
            formId,
            institution: "nexus",
            category: "internship",
            registrationStatus: "pending",
            fees: 0,
            dateOfJoining: preferredDate,
            
            name,
            email: cleanEmail,
            department,
            semester,
            college,
            phone: cleanPhone,
            gender: gender ? String(gender).toLowerCase() : "male",
            technologyPreferred,
            preferredDate,
            laptopAvailable: laptopAvailable !== undefined ? Boolean(laptopAvailable) : false,
            examRegistrationNumber,
            internshipOption,
            academicYear: finalBatch,
            batchYear: finalBatch,
            paymentInfo: {
                totalPaid: 0,
                balance: 0 // Will be set equal to fees upon approval
            }
        });

        await newStudent.save();

        res.status(201).json({ success: true, formId, message: "Registration successful" });

    } catch (error) {
        console.error("Error in KTU Registration:", error);
        res.status(500).json({ success: false, message: "Server error during registration." });
    }
};

// GET /api/ktu/registrations
export const getRegistrations = async (req, res) => {
    try {
        const {
            status, search, page, limit,
            college, department, semester, academicYear, batchYear, internshipOption
        } = req.query;

        const query = {
            institution: "nexus",
            category: "internship",
            formId: /^KTU/,
            isDeleted: { $ne: true }
        };

        if (status && status !== 'All' && status !== 'all') {
            query.registrationStatus = status.toLowerCase();
        }

        if (internshipOption && internshipOption !== 'All' && internshipOption !== 'all') {
            query.internshipOption = internshipOption;
        }

        if (college && college !== 'All' && college !== 'all') {
            query.college = { $regex: new RegExp(escapeRegex(college.trim()), 'i') };
        }

        if (department && department !== 'All' && department !== 'all') {
            query.department = { $regex: new RegExp(escapeRegex(department.trim()), 'i') };
        }

        if (semester && semester !== 'All' && semester !== 'all') {
            query.semester = semester;
        }

        const targetBatch = academicYear || batchYear;
        if (targetBatch && targetBatch !== 'All' && targetBatch !== 'all') {
            query.$and = query.$and || [];
            query.$and.push({
                $or: [
                    { academicYear: targetBatch },
                    { batchYear: targetBatch }
                ]
            });
        }

        if (search && search.trim()) {
            const safeSearch = escapeRegex(search.trim());
            const searchConditions = [
                { name: { $regex: safeSearch, $options: 'i' } },
                { college: { $regex: safeSearch, $options: 'i' } },
                { phone: { $regex: safeSearch, $options: 'i' } },
                { examRegistrationNumber: { $regex: safeSearch, $options: 'i' } },
                { formId: { $regex: safeSearch, $options: 'i' } },
                { department: { $regex: safeSearch, $options: 'i' } }
            ];
            if (query.$and) {
                query.$and.push({ $or: searchConditions });
            } else {
                query.$or = searchConditions;
            }
        }

        let queryExec = Student.find(query).sort({ createdAt: -1 });

        if (limit && limit !== 'all' && limit !== '0') {
            const pageNum = parseInt(page) || 1;
            const limitNum = parseInt(limit);
            const skip = (pageNum - 1) * limitNum;
            queryExec = queryExec.skip(skip).limit(limitNum);
        }

        const registrations = await queryExec;
        const totalCount = await Student.countDocuments(query);

        res.status(200).json({ success: true, registrations, totalCount });

    } catch (error) {
        console.error("Error fetching KTU registrations:", error);
        res.status(500).json({ success: false, message: "Server error fetching registrations." });
    }
};

// GET /api/ktu/registrations/:id
export const getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id)
            .populate('assignedStaff.staffId', 'name')
            .populate('approvedBy', 'name');

        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        res.status(200).json({ success: true, student });
    } catch (error) {
        console.error("Error fetching student details:", error);
        res.status(500).json({ success: false, message: "Server error fetching student details." });
    }
};

// PATCH /api/ktu/registrations/:id
export const updateStudentDetails = async (req, res) => {
    try {
        const allowedFields = [
            "name", "email", "gender", "department", "semester", "college", "phone",
            "technologyPreferred", "preferredDate", "laptopAvailable",
            "examRegistrationNumber", "internshipOption", "academicYear", "batchYear"
        ];

        const incomingData = req.body;
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const changes = {};
        let hasChanges = false;

        allowedFields.forEach(field => {
            if (incomingData[field] !== undefined) {
                // handle date comparison
                if (field === 'preferredDate') {
                    const incomingDate = new Date(incomingData[field]).getTime();
                    const existingDate = student[field] ? new Date(student[field]).getTime() : null;
                    if (incomingDate !== existingDate) {
                        changes[field] = { from: student[field], to: incomingData[field] };
                        student[field] = incomingData[field];
                        hasChanges = true;
                    }
                } else if (incomingData[field] !== student[field]) {
                    changes[field] = { from: student[field], to: incomingData[field] };
                    student[field] = incomingData[field];
                    hasChanges = true;
                }
            }
        });

        if (!hasChanges) {
            return res.status(200).json({ success: true, message: "No changes detected", student });
        }

        student.history.push({
            updatedBy: req.user ? (req.user.name || req.user._id) : "Admin",
            updatedAt: Date.now(),
            changes
        });

        await student.save();

        res.status(200).json({ success: true, message: "Student details updated successfully", student });

    } catch (error) {
        console.error("Error updating student details:", error);
        res.status(500).json({ success: false, message: "Server error updating student details." });
    }
};

// PATCH /api/ktu/registrations/:id/status
export const updateStatus = async (req, res) => {
    try {
        const { status, rejectionReason, fees, dateOfJoining } = req.body;
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        // Role check can be enforced here or in middleware. Assuming req.user.role exists from auth middleware.
        const userRole = req.user?.role;
        
        if (userRole === "admin" && student.registrationStatus !== "pending") {
             return res.status(403).json({ success: false, message: "Admin can only update status of pending registrations." });
        }

        const changes = {};

        if (status === "approved") {
            if (fees === undefined || !dateOfJoining) {
                return res.status(400).json({ success: false, message: "Fees and dateOfJoining are required for approval." });
            }

            changes.registrationStatus = { from: student.registrationStatus, to: "approved" };
            
            student.registrationStatus = "approved";
            student.fees = fees;
            student.dateOfJoining = dateOfJoining;
            student.approvedBy = req.user._id;
            student.approvedAt = Date.now();
            
            // Initial balance
            student.paymentInfo = student.paymentInfo || {};
            student.paymentInfo.balance = fees;

        } else if (status === "rejected") {
            if (!rejectionReason) {
                return res.status(400).json({ success: false, message: "rejectionReason is required for rejection." });
            }

            changes.registrationStatus = { from: student.registrationStatus, to: "rejected" };
            
            student.registrationStatus = "rejected";
            student.rejectionReason = rejectionReason;

        } else if (status === "pending" && (userRole === "superAdmin" || userRole === "superadmin")) {
            changes.registrationStatus = { from: student.registrationStatus, to: "pending" };
            student.registrationStatus = "pending";
        } else {
             return res.status(400).json({ success: false, message: "Invalid status update requested." });
        }

        student.history.push({
            updatedBy: req.user ? (req.user.name || req.user._id) : "Admin",
            updatedAt: Date.now(),
            changes
        });

        await student.save();

        res.status(200).json({ success: true, message: `Registration status updated to ${status}`, student });

    } catch (error) {
        console.error("Error updating status:", error);
        res.status(500).json({ success: false, message: "Server error updating status." });
    }
};

// POST /api/ktu/registrations/:id/payment
export const addPayment = async (req, res) => {
    try {
        const { amount, paymentMethod } = req.body;
        
        if (!amount || amount <= 0) {
            return res.status(400).json({ success: false, message: "Valid amount is required." });
        }

        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        if (student.registrationStatus !== "approved") {
            return res.status(400).json({ success: false, message: "Payment can only be added for approved registrations." });
        }

        student.paymentInfo = student.paymentInfo || { totalPaid: 0, balance: student.fees || 0 };

        if (amount > student.paymentInfo.balance) {
            return res.status(400).json({ success: false, message: "Amount exceeds the remaining balance." });
        }

        student.paymentInfo.totalPaid += Number(amount);
        student.paymentInfo.balance = student.fees - student.paymentInfo.totalPaid;
        student.paymentInfo.lastPaymentDate = Date.now();

        student.history.push({
            updatedBy: req.user ? (req.user.name || req.user._id) : "Admin",
            updatedAt: Date.now(),
            changes: {
                payment: {
                    amountPaid: amount,
                    paymentMethod: paymentMethod,
                    newBalance: student.paymentInfo.balance
                }
            }
        });

        await student.save();

        res.status(200).json({ success: true, message: "Payment added successfully", paymentInfo: student.paymentInfo });

    } catch (error) {
        console.error("Error adding payment:", error);
        res.status(500).json({ success: false, message: "Server error adding payment." });
    }
};

// GET /api/ktu/by-college?college=...&department=...&search=...
export const getStudentsByCollege = async (req, res) => {
    try {
        const { college, department, search } = req.query;

        // Base filter: Only online/KTU registered students (not regular direct students)
        const query = {
            registrationStatus: { $ne: "rejected" },
            $or: [
                { formId: { $regex: /^KTU-/i } },
                { examRegistrationNumber: { $exists: true, $ne: "" } }
            ]
        };

        if (college && college.trim()) {
            query.college = { $regex: new RegExp(college.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
        }

        if (department && department.trim()) {
            query.department = { $regex: new RegExp(department.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
        }

        if (search && search.trim()) {
            const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            query.$and = [
                {
                    $or: [
                        { name: searchRegex },
                        { examRegistrationNumber: searchRegex },
                        { phone: searchRegex },
                        { formId: searchRegex }
                    ]
                }
            ];
        }

        const students = await Student.find(query)
            .select("formId name phone email college department semester examRegistrationNumber technologyPreferred preferredDate registrationStatus createdAt fees")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: students
        });
    } catch (error) {
        console.error("Error fetching students by college:", error);
        res.status(500).json({ success: false, message: "Server error fetching students by college." });
    }
};


