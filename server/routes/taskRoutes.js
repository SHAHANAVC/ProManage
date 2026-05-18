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

// Super Admin creates & manages tasks
router.post("/", createTask);
router.get("/", getAllTasks);
router.get("/dashboard", protect, getDashboardTasks);
router.get("/staff/:staffId", getTasksByStaff);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);
router.put("/:id/update", updateTaskProgress);
export default router;
