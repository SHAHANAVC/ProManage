import express from "express";
import {
    recordCertificate,
    recordBulkCertificates,
    getCertificateHistory,
    verifyCertificate
} from "../controllers/certificateController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Record a newly generated certificate (Admin, SuperAdmin, Staff)
router.post("/generate", protect, recordCertificate);

// Bulk record certificates from Excel (Admin, SuperAdmin, TeamLeader, Staff)
router.post("/bulk-record", protect, authorize("admin", "superadmin", "TeamLeader", "staff"), recordBulkCertificates);

// Get Certificate Issuance History (Admin, SuperAdmin)
router.get("/history", protect, authorize("admin", "superadmin", "TeamLeader", "staff"), getCertificateHistory);

// Public Certificate Verification Endpoint (For QR Code Scan)
router.get("/verify/:certificateId", verifyCertificate);

export default router;
