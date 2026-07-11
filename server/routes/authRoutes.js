// routes/authRoutes.js
import express from "express";
import {
  loginStaff,
  refreshToken,
  logoutStaff,
  getDashboardStats,
  forgotPassword,
  verifyOTP,
  resetPassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/login", loginStaff);
router.post("/refresh-token", refreshToken);
router.post("/logout", logoutStaff);
router.get("/dashboard-stats", protect, getDashboardStats);

router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOTP);
router.post("/reset-password", resetPassword);

export default router;