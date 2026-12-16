import express from "express";
import {
  downloadDatabaseBackup,
  getBackupSummaryHandler,
} from "../controllers/backupController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Strictly restricted to SuperAdmin
router.use(protect, authorize("superAdmin", "superadmin"));

router.get("/summary", getBackupSummaryHandler);
router.get("/download", downloadDatabaseBackup);

export default router;
