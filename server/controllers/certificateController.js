import Certificate from "../models/Certificate.js";
import Student from "../models/Student.js";
import { escapeRegex } from "../utils/sanitize.js";

/**
 * Record a newly generated certificate in MongoDB
 * POST /api/certificates/generate
 */
export const recordCertificate = async (req, res) => {
    try {
        const {
            studentId,
            formId,
            category,
            certificateType,
            studentName,
            regNumber,
            gender,
            department,
            duration,
            theme,
            institution,
            certificateId
        } = req.body;

        if (!studentId || !formId || !studentName) {
            return res.status(400).json({
                success: false,
                message: "studentId, formId, and studentName are required"
            });
        }

        // Verify student exists
        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student record not found for studentId"
            });
        }

        // Generate unique certificate ID if not provided
        let uniqueCertId = certificateId;
        if (!uniqueCertId) {
            const count = await Certificate.countDocuments({ formId });
            const suffix = certificateType === "group" ? `GRP-${count + 1}` : String(count + 1).padStart(3, "0");
            uniqueCertId = `CERT-${formId.toUpperCase()}-${suffix}`;
        }

        // Check if certificate with this ID already exists
        let existing = await Certificate.findOne({ certificateId: uniqueCertId });
        if (existing) {
            // Update existing certificate record
            existing.studentName = studentName;
            existing.regNumber = regNumber || "";
            existing.gender = gender || "male";
            existing.department = department || "";
            existing.duration = duration || "";
            existing.theme = theme || "nexus";
            existing.institution = institution || student.institution || "nexus";
            existing.certificateType = certificateType || "individual";
            existing.issueDate = new Date();
            existing.year = new Date().getFullYear();
            if (req.user?._id) existing.generatedBy = req.user._id;
            await existing.save();

            const populated = await Certificate.findById(existing._id)
                .populate("studentId", "name formId college department projectName technology course category groupMembers institution")
                .populate("generatedBy", "name email role");

            return res.status(200).json({
                success: true,
                message: "Certificate updated successfully",
                data: populated
            });
        }

        const newCert = await Certificate.create({
            certificateId: uniqueCertId,
            studentId,
            formId: formId.toUpperCase(),
            category: category || student.category || "project",
            certificateType: certificateType || "individual",
            studentName,
            regNumber: regNumber || "",
            gender: gender || "male",
            department: department || student.department || "",
            duration: duration || student.preferredDuration || "",
            theme: theme || "nexus",
            institution: institution || student.institution || "nexus",
            issueDate: new Date(),
            year: new Date().getFullYear(),
            generatedBy: req.user?._id
        });

        const populatedCert = await Certificate.findById(newCert._id)
            .populate("studentId", "name formId college department projectName technology course category groupMembers institution")
            .populate("generatedBy", "name email role");

        return res.status(201).json({
            success: true,
            message: "Certificate recorded successfully",
            data: populatedCert
        });
    } catch (err) {
        console.error("Error recording certificate:", err);
        return res.status(500).json({
            success: false,
            message: err.message || "Failed to record certificate"
        });
    }
};

/**
 * Get Certificate Issuance History for Admin & SuperAdmin
 * GET /api/certificates/history
 */
export const getCertificateHistory = async (req, res) => {
    try {
        const { formId, search, institution, page = 1, limit = 50 } = req.query;

        const query = {};

        if (formId) {
            query.formId = formId.toUpperCase().trim();
        }

        if (institution && institution !== "all") {
            query.institution = institution.toLowerCase().trim();
        }

        if (search && search.trim()) {
            const sanitized = escapeRegex(search.trim());
            query.$or = [
                { formId: { $regex: sanitized, $options: "i" } },
                { certificateId: { $regex: sanitized, $options: "i" } },
                { studentName: { $regex: sanitized, $options: "i" } },
                { regNumber: { $regex: sanitized, $options: "i" } },
                { department: { $regex: sanitized, $options: "i" } }
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [certificates, total] = await Promise.all([
            Certificate.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
                .populate("studentId", "name formId college department projectName technology course category groupMembers institution")
                .populate("generatedBy", "name email role"),
            Certificate.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            data: certificates,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (err) {
        console.error("Error fetching certificate history:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch certificate history"
        });
    }
};

/**
 * Public Verification Endpoint for scanned QR code
 * GET /api/certificates/verify/:certificateId
 */
export const verifyCertificate = async (req, res) => {
    try {
        const { certificateId } = req.params;

        if (!certificateId) {
            return res.status(400).json({
                success: false,
                message: "Certificate ID is required"
            });
        }

        if (Certificate.db.readyState === 0) {
            return res.status(404).json({
                success: false,
                message: "Certificate not found or invalid"
            });
        }

        const cert = await Certificate.findOne({ certificateId: certificateId.trim() })
            .populate("studentId", "name formId college department projectName technology course category groupMembers institution");

        if (!cert) {
            return res.status(404).json({
                success: false,
                message: "Certificate not found or invalid"
            });
        }

        return res.status(200).json({
            success: true,
            verified: true,
            data: {
                certificateId: cert.certificateId,
                formId: cert.formId,
                year: cert.year || (cert.issueDate ? new Date(cert.issueDate).getFullYear() : null),
                issueDate: cert.issueDate,
                studentName: cert.studentName,
                regNumber: cert.regNumber,
                certificateType: cert.certificateType,
                department: cert.department,
                duration: cert.duration,
                institution: cert.institution,
                category: cert.category,
                student: cert.studentId
            }
        });
    } catch (err) {
        console.error("Error verifying certificate:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to verify certificate"
        });
    }
};
