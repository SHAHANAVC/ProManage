import express from "express";
import {
  createCredit,
  getCredits,
  getCreditById,
  repayCredit,
  getLiabilityStats,
  deleteCredit,
  updateCredit,
} from "../controllers/creditController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createCreditSchema,
  recordRepaymentSchema,
  queryCreditSchema,
  updateCreditSchema,
} from "../validators/creditValidator.js";

const router = express.Router();

// 1. Liability summary statistics (Trycode vs Nexus)
router.get(
  "/stats/liabilities",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  getLiabilityStats
);

// 2. Main credits collection endpoints
router
  .route("/")
  .get(
    protect,
    authorize("superAdmin", "admin", "administrative"),
    validate(queryCreditSchema, "query"),
    getCredits
  )
  .post(
    protect,
    authorize("superAdmin", "admin"),
    validate(createCreditSchema),
    createCredit
  );

// 3. Single credit & repayment endpoints
router
  .route("/:id")
  .get(
    protect,
    authorize("superAdmin", "admin", "administrative"),
    getCreditById
  )
  .put(
    protect,
    authorize("superAdmin", "admin"),
    validate(updateCreditSchema),
    updateCredit
  )
  .delete(protect, authorize("superAdmin", "admin"), deleteCredit);

router.post(
  "/:id/repay",
  protect,
  authorize("superAdmin", "admin"),
  validate(recordRepaymentSchema),
  repayCredit
);

export default router;
