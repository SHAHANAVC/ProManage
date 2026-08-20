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
import { protect } from "../middleware/authMiddleware.js";
import { assignStaffToStudent, getStudentsByStaff, updateProjectStatus } from "../controllers/studentController.js";


const router = express.Router();

router.post("/register", registerStaff);
router.get("/all", getAllStaff);
router.get("/audit-logs", protect, getAuditLogs);
router.get("/daily-updates", protect, getDailyStaffUpdates);
router.get("/projects", protect, getStudentsByStaff);
router.get("/:id", getStaffById);
router.put("/:id", protect, updateStaff);
router.put("/:staffId/role", updateStaffRole);
router.delete("/:id", deleteStaff);
router.put("/:id/change-password", changeStaffPassword);
router.get("/staffalldata/:staffID", AllStaffData);



export default router;