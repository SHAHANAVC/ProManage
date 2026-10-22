import Certificate from "../models/Certificate.js";
import Student from "../models/Student.js";
import Counter from "../models/Counter.js";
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
            existing.college = student.college || "";
            existing.department = department || student.department || "";
            existing.course = student.course || student.technology || "";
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
            college: student.college || "",
            department: department || student.department || "",
            course: student.course || student.technology || "",
            projectTitle: student.projectName || "",
            gender: gender || "male",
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
 * Bulk record certificates from Excel import
 * POST /api/certificates/bulk-record
 */
export const recordBulkCertificates = async (req, res) => {
    try {
        const { certificates, theme = "trycode", institution = "trycode" } = req.body;

        if (!Array.isArray(certificates) || certificates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "An array of certificates is required"
            });
        }

        const year = new Date().getFullYear();
        const currentYearShort = String(year).slice(-2);
        const prefix = (theme || "trycode").toLowerCase() === "nexus" ? "NEX" : "TRY";
        const sequenceKey = `CERT-${prefix}${currentYearShort}`;

        const savedCertificates = [];

        for (const item of certificates) {
            const studentName = (item.studentName || item.name || "").trim();
            if (!studentName) continue;

            const regNumber = (item.regNumber || "").trim();
            const college = (item.college || "").trim();
            const department = (item.department || "").trim();
            const course = (item.course || "").trim();
            const period = (item.period || "").trim();
            const duration = (item.duration || "60 Hours").trim();
            const projectTitle = (item.projectTitle || "").trim();
            const gender = item.gender === "female" ? "female" : "male";

            // 1. Try to find if student already exists in the database
            let existingStudent = null;
            if (item.studentId) {
                existingStudent = await Student.findById(item.studentId);
            }
            if (!existingStudent && item.formId) {
                existingStudent = await Student.findOne({ formId: item.formId.trim() });
            }
            if (!existingStudent && regNumber) {
                existingStudent = await Student.findOne({
                    $or: [
                        { regNumber: regNumber },
                        { examRegistrationNumber: regNumber }
                    ]
                });
            }
            if (!existingStudent && studentName) {
                existingStudent = await Student.findOne({
                    name: { $regex: new RegExp(`^${escapeRegex(studentName)}$`, "i") },
                    college: college ? { $regex: new RegExp(escapeRegex(college), "i") } : { $exists: true }
                });
            }

            let formId = item.formId ? item.formId.trim() : "";
            let linkedStudentId = item.studentId || null;

            if (existingStudent) {
                formId = existingStudent.formId;
                linkedStudentId = existingStudent._id;
            }

            // If no formId is provided or found, or if it accidentally matched regNumber:
            if (!formId || formId === regNumber) {
                // If template is diploma_ktu or category is ktu or college indicates engineering/KTU
                const isKtu = (item.certTemplate === "diploma_ktu") ||
                              (item.category && item.category.toLowerCase().includes("ktu")) ||
                              (college && (college.toLowerCase().includes("engineering") || college.toLowerCase().includes("awh") || college.toLowerCase().includes("ktu")));
                if (isKtu) {
                    const nextKtuSeq = await Counter.getNextSequence(`KTU-${year}`);
                    formId = `KTU-${year}-${String(nextKtuSeq).padStart(3, "0")}`;
                } else {
                    const nextFormSeq = await Counter.getNextSequence(`FORM-${prefix}${currentYearShort}`);
                    formId = `${prefix}${currentYearShort}-${String(nextFormSeq).padStart(3, "0")}`;
                }
            }

            // Check if certificate with this ID already exists
            let certId = item.certificateId;
            let existing = null;

            if (certId && !certId.startsWith("TEMP-") && !certId.includes("undefined")) {
                existing = await Certificate.findOne({ certificateId: certId.trim() });
            }

            if (existing) {
                existing.studentId = linkedStudentId || existing.studentId;
                existing.formId = formId.toUpperCase();
                existing.studentName = studentName;
                existing.regNumber = regNumber;
                existing.college = college;
                existing.department = department;
                existing.course = course;
                existing.period = period;
                existing.duration = duration;
                existing.projectTitle = projectTitle;
                existing.gender = gender;
                existing.theme = theme;
                existing.institution = institution;
                existing.issueDate = item.issueDate ? new Date(item.issueDate) : new Date();
                existing.year = year;
                if (req.user?._id) existing.generatedBy = req.user._id;
                await existing.save();
                savedCertificates.push(existing);
            } else {
                // Generate atomic sequential Certificate ID
                const nextSeq = await Counter.getNextSequence(sequenceKey);
                const uniqueCertId = `CERT-${prefix}${currentYearShort}-${String(nextSeq).padStart(4, "0")}`;

                const newCert = await Certificate.create({
                    certificateId: uniqueCertId,
                    studentId: linkedStudentId,
                    formId: formId.toUpperCase(),
                    category: item.category || "internship",
                    certificateType: item.certificateType || "individual",
                    studentName,
                    regNumber,
                    college,
                    department,
                    course,
                    period,
                    duration,
                    projectTitle,
                    gender,
                    theme: theme || "trycode",
                    institution: institution || "trycode",
                    issueDate: item.issueDate ? new Date(item.issueDate) : new Date(),
                    year: year,
                    generatedBy: req.user?._id
                });
                savedCertificates.push(newCert);
            }
        }

        return res.status(201).json({
            success: true,
            message: `Successfully recorded ${savedCertificates.length} certificates`,
            data: savedCertificates
        });
    } catch (err) {
        console.error("Bulk record certificates error:", err);
        return res.status(500).json({
            success: false,
            message: err.message || "Failed to record bulk certificates"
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
                { department: { $regex: sanitized, $options: "i" } },
                { college: { $regex: sanitized, $options: "i" } },
                { course: { $regex: sanitized, $options: "i" } }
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

        const studentObj = cert.studentId || {};
        const certData = {
            certificateId: cert.certificateId,
            formId: cert.formId || cert.regNumber || "N/A",
            year: cert.year || (cert.issueDate ? new Date(cert.issueDate).getFullYear() : null),
            issueDate: cert.issueDate,
            studentName: cert.studentName,
            regNumber: cert.regNumber,
            certificateType: cert.certificateType,
            college: cert.college || studentObj.college || "N/A",
            department: cert.department || studentObj.department || "N/A",
            course: cert.course || studentObj.course || studentObj.technology || "N/A",
            duration: cert.duration || "N/A",
            period: cert.period || "N/A",
            projectTitle: cert.projectTitle || studentObj.projectName || "",
            institution: cert.institution || "trycode",
            category: cert.category,
            student: cert.studentId
        };

        // If browser requested the verification link directly, return a polished HTML verification card
        if (req.headers.accept && req.headers.accept.includes("text/html")) {
            const formattedDate = cert.issueDate ? new Date(cert.issueDate).toLocaleDateString("en-GB") : "N/A";
            const orgName = (cert.institution === "nexus" ? "NEXUS ACADEMY" : "TRYCODE INNOVATIONS").toUpperCase();
            const brandColor = cert.institution === "nexus" ? "#8b5cf6" : "#0284c7";

            return res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Official Certificate Verification - ${certData.studentName}</title>
  <style>
    body {
      margin: 0;
      padding: 20px;
      background: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #f8fafc;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 95vh;
    }
    .card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 16px;
      max-width: 520px;
      width: 100%;
      padding: 32px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.5);
      text-align: center;
      box-sizing: border-box;
    }
    .badge-verified {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #064e3b;
      color: #34d399;
      border: 1px solid #059669;
      padding: 6px 16px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.5px;
      margin-bottom: 20px;
    }
    .org-title {
      font-size: 14px;
      letter-spacing: 2px;
      color: ${brandColor};
      font-weight: 800;
      margin-bottom: 4px;
    }
    .cert-id {
      font-size: 18px;
      font-weight: 700;
      color: #e2e8f0;
      margin-bottom: 24px;
      font-family: monospace;
      letter-spacing: 1px;
    }
    .student-name {
      font-size: 24px;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 6px;
    }
    .reg-no {
      font-size: 14px;
      color: #94a3b8;
      margin-bottom: 24px;
    }
    .details-table {
      width: 100%;
      text-align: left;
      border-collapse: collapse;
      margin-top: 16px;
      font-size: 14px;
    }
    .details-table td {
      padding: 10px 8px;
      border-bottom: 1px solid #334155;
    }
    .details-table td.label {
      color: #94a3b8;
      width: 38%;
    }
    .details-table td.value {
      color: #f1f5f9;
      font-weight: 600;
    }
    .footer {
      margin-top: 24px;
      font-size: 12px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge-verified">
      ✓ OFFICIALLY VERIFIED & AUTHENTIC
    </div>
    <div class="org-title">${orgName}</div>
    <div class="cert-id">${certData.certificateId}</div>

    <div class="student-name">${certData.studentName}</div>
    ${certData.regNumber ? `<div class="reg-no">Reg / Exam No: <strong>${certData.regNumber}</strong></div>` : ''}

    <table class="details-table">
      ${certData.college && certData.college !== "N/A" ? `<tr><td class="label">Institution</td><td class="value">${certData.college}</td></tr>` : ''}
      ${certData.department && certData.department !== "N/A" ? `<tr><td class="label">Department</td><td class="value">${certData.department}</td></tr>` : ''}
      ${certData.course && certData.course !== "N/A" ? `<tr><td class="label">Course / Domain</td><td class="value">${certData.course}</td></tr>` : ''}
      ${certData.period && certData.period !== "N/A" ? `<tr><td class="label">Period</td><td class="value">${certData.period}</td></tr>` : ''}
      ${certData.duration && certData.duration !== "N/A" ? `<tr><td class="label">Duration</td><td class="value">${certData.duration}</td></tr>` : ''}
      ${certData.projectTitle ? `<tr><td class="label">Project Title</td><td class="value">${certData.projectTitle}</td></tr>` : ''}
      <tr><td class="label">Issue Date</td><td class="value">${formattedDate}</td></tr>
      <tr><td class="label">Status</td><td class="value" style="color: #34d399;">Active & Valid</td></tr>
    </table>

    <div class="footer">
      This is a real-time digital certificate verification generated by the ProManage Enterprise System.
    </div>
  </div>
</body>
</html>
            `);
        }

        return res.status(200).json({
            success: true,
            verified: true,
            data: certData
        });
    } catch (err) {
        console.error("Error verifying certificate:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to verify certificate"
        });
    }
};
