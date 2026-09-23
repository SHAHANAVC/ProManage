import express from "express";
import {
  createTransfer,
  getAllTransfers,
  getTransferStats,
  deleteTransfer,
} from "../controllers/transferController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createTransferSchema,
  queryTransferSchema,
} from "../validators/transferValidator.js";

const router = express.Router();

// 1. Fetch statistics
router.get(
  "/stats",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  getTransferStats
);

// 2. Fetch paginated transfers
router.get(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(queryTransferSchema, "query"),
  getAllTransfers
);

// 3. Create a new transfer
router.post(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(createTransferSchema, "body"),
  createTransfer
);

// 4. Delete a transfer (superAdmin and admin only)
router.delete(
  "/:id",
  protect,
  authorize("superAdmin", "admin"),
  deleteTransfer
);

export default router;
