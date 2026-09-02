import express from "express";
import {
  registerStaff,
  getAllStaff,
  updateStaffRole,
  getStaffById,
  updateStaff,
  deleteStaff,
  changeStaffPassword,
  AllStaffData,
  getAuditLogs,
  getDailyStaffUpdates,
} from "../controllers/staffController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getStudentsByStaff } from "../controllers/studentController.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  registerStaffSchema,
  updateRoleSchema,
  changePasswordSchema,
} from "../validators/staffValidator.js";

const router = express.Router();

// Staff management routes
router.post("/register", protect, authorize("superAdmin", "admin"), validate(registerStaffSchema), registerStaff);
router.get("/all", protect, getAllStaff);
router.get("/audit-logs", protect, getAuditLogs);
router.get("/daily-updates", protect, getDailyStaffUpdates);
router.get("/projects", protect, getStudentsByStaff);
router.get("/staffalldata/:staffID", protect, AllStaffData);
router.get("/:id", protect, getStaffById);
router.put("/:id", protect, updateStaff);
router.put("/:staffId/role", protect, authorize("superAdmin"), validate(updateRoleSchema), updateStaffRole);
router.delete("/:id", protect, authorize("superAdmin"), deleteStaff);
router.put("/:id/change-password", protect, validate(changePasswordSchema), changeStaffPassword);

export default router;