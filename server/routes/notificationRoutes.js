import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getNotifications,
  markAllAsRead,
  markAsRead,
  clearNotifications,
  getVapidPublicKeyHandler,
  subscribeToPush,
  unsubscribeFromPush
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/", protect, getNotifications);
router.get("/push/public-key", protect, getVapidPublicKeyHandler);
router.post("/push/subscribe", protect, subscribeToPush);
router.delete("/push/unsubscribe", protect, unsubscribeFromPush);
router.put("/read-all", protect, markAllAsRead);
router.put("/:id/read", protect, markAsRead);
router.delete("/clear", protect, clearNotifications);

export default router;
