import express from "express";
import {
  getAllPayments,
  recordPayment,
  updatePayment,
  deletePayment,
} from "../controllers/paymentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { recordPaymentSchema } from "../validators/paymentValidator.js";

const router = express.Router();

router.post("/", protect, authorize("superAdmin", "admin", "administrative"), validate(recordPaymentSchema), recordPayment);
router.get("/", protect, getAllPayments);
router.put("/:id", protect, authorize("superAdmin", "admin", "administrative"), updatePayment);
router.delete("/:id", protect, authorize("superAdmin", "admin"), deletePayment);

export default router;
