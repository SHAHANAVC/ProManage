import express from "express";
import {
  createExpense,
  getAllExpenses,
  getExpenseStats,
  updateExpense,
  deleteExpense,
  getFinancialOverview,
} from "../controllers/expenseController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createExpenseSchema,
  updateExpenseSchema,
  queryExpenseSchema,
} from "../validators/expenseValidator.js";

const router = express.Router();

// 1. Fetch statistics
router.get(
  "/stats",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  getExpenseStats
);

// 2. Fetch unified financial overview (Income + Expenses)
router.get(
  "/financial-overview",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(queryExpenseSchema, "query"),
  getFinancialOverview
);

// 2. Fetch paginated expenses
router.get(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(queryExpenseSchema, "query"),
  getAllExpenses
);

// 3. Create a new expense (allowed for superAdmin, admin, and administrative)
router.post(
  "/",
  protect,
  authorize("superAdmin", "admin", "administrative"),
  validate(createExpenseSchema, "body"),
  createExpense
);

// 4. Update an existing expense (strictly superAdmin and admin only)
router.put(
  "/:id",
  protect,
  authorize("superAdmin", "admin"),
  validate(updateExpenseSchema, "body"),
  updateExpense
);

// 5. Delete an expense (strictly superAdmin and admin only)
router.delete(
  "/:id",
  protect,
  authorize("superAdmin", "admin"),
  deleteExpense
);

export default router;
