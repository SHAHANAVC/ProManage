import express from "express";

import { assignStaffToStudent, createStudent, deleteStudent, getstudentNamesById, getStudents, updateProjectProgress, updateProjectStatus, updateStudent } from "../controllers/studentController.js";
import { protect } from "../middleware/authMiddleware.js";


const router = express.Router();

// Create new registration
router.post("/", createStudent);
router.put('/:id', protect, updateStudent)
router.delete('/:id',deleteStudent)
// View all projects
// router.get("/projects", getProjects);

// View all internships
// router.get("/internships", getInternships);

// Get single registration
// router.get("/:id", getRegistrationById);
router.get("/", protect, getStudents);
router.get('/names',getstudentNamesById)
router.put("/:id/projectstatus", updateProjectStatus);
router.post("/assign-staff",assignStaffToStudent)
router.put("/:id/progress", protect, updateProjectProgress);
export default router;
