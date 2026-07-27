import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getNotifications,
  markAllAsRead,
  markAsRead,
  clearNotifications
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/", protect, getNotifications);
router.put("/read-all", protect, markAllAsRead);
router.put("/:id/read", protect, markAsRead);
router.delete("/clear", protect, clearNotifications);

export default router;
