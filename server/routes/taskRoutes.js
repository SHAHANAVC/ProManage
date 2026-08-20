import express from "express";
import {
  createTask,
  getAllTasks,
  getTasksByStaff,
  updateTask,
  deleteTask,
  updateTaskProgress,
  getDashboardTasks,
} from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Task management routes with authentication
router.post("/", protect, createTask);
router.get("/", protect, getAllTasks);
router.get("/dashboard", protect, getDashboardTasks);
router.get("/my-tasks", protect, getDashboardTasks);
router.get("/staff/:staffId", protect, getTasksByStaff);
router.put("/:id", protect, updateTask);
router.delete("/:id", protect, deleteTask);
router.put("/:id/update", protect, updateTaskProgress);
export default router;
