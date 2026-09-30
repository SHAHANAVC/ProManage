import express from "express";
import {
  createRefund,
  getAllRefunds,
  deleteRefund,
  getPaymentRefunds,
} from "../controllers/refundController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createRefundSchema,
  queryRefundSchema,
} from "../validators/refundValidator.js";

const router = express.Router();

// 1. Fetch paginated refunds
router.get(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(queryRefundSchema, "query"),
  getAllRefunds
);

// 2. Fetch refunds for a specific payment
router.get(
  "/payment/:paymentId",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  getPaymentRefunds
);

// 3. Create a new refund
router.post(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(createRefundSchema, "body"),
  createRefund
);

// 4. Delete / revert a refund (superAdmin and admin only)
router.delete(
  "/:id",
  protect,
  authorize("superAdmin", "admin"),
  deleteRefund
);

export default router;
