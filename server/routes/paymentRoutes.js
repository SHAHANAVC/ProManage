import express from "express";
import { getAllPayments, recordPayment, updatePayment, deletePayment } from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.post('/', recordPayment);
router.get('/', getAllPayments);
router.put('/:id', protect, updatePayment);
router.delete('/:id', protect, deletePayment);

export default router;

