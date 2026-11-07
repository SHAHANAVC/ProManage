import express from "express";
import {
  assignStaffToStudent,
  createStudent,
  deleteStudent,
  getstudentNamesById,
  getStudents,
  updateProjectProgress,
  updateProjectStatus,
  updateStudent,
} from "../controllers/studentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createStudentSchema } from "../validators/studentValidator.js";

const router = express.Router();

// Registration routes
router.post("/", validate(createStudentSchema), createStudent);
router.get("/", protect, getStudents);
router.get("/names", getstudentNamesById);
router.put("/:id", protect, updateStudent);
router.delete("/:id", protect, authorize("superAdmin", "superadmin", "admin"), deleteStudent);
router.put("/:id/projectstatus", protect, authorize("superAdmin", "admin", "teamlead", "staff", "administrative"), updateProjectStatus);
router.post("/assign-staff", protect, authorize("superAdmin", "admin", "teamlead"), assignStaffToStudent);
router.put("/:id/progress", protect, updateProjectProgress);

export default router;
