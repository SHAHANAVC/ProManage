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
import { validate } from "../middleware/validateMiddleware.js";
import {
  loginSchema,
  forgotPasswordSchema,
  verifyOtpSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";

const router = express.Router();

router.post("/login", validate(loginSchema), loginStaff);
router.post("/refresh-token", refreshToken);
router.post("/logout", logoutStaff);
router.get("/dashboard-stats", protect, getDashboardStats);

router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/verify-otp", validate(verifyOtpSchema), verifyOTP);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);

export default router;