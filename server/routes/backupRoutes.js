import express from "express";
import {
  downloadDatabaseBackup,
  downloadExcelBackup,
  getBackupSummaryHandler,
} from "../controllers/backupController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Strictly restricted to SuperAdmin
router.use(protect, authorize("superAdmin", "superadmin"));

router.get("/summary", getBackupSummaryHandler);
router.get("/download", downloadDatabaseBackup);
router.get("/download-excel", downloadExcelBackup);

export default router;
