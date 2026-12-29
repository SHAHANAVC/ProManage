import {
  createExpenseRecord,
  getExpenseRecords,
  getExpenseStatistics,
  updateExpenseRecord,
  deleteExpenseRecord,
  getFinancialOverviewData,
} from "../services/expenseService.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";

/**
 * @desc    Create a new expense
 * @route   POST /api/expenses
 * @access  Private (superAdmin, admin, administrative)
 */
export const createExpense = async (req, res) => {
  try {
    const expense = await createExpenseRecord(req.body, req.user);
    return sendSuccess(res, expense, "Expense recorded successfully", 201);
  } catch (error) {
    console.error("Error creating expense:", error);
    return sendError(res, error.message || "Failed to record expense", 400, error);
  }
};

/**
 * @desc    Get paginated and filtered expenses
 * @route   GET /api/expenses
 * @access  Private (superAdmin, admin, administrative)
 */
export const getAllExpenses = async (req, res) => {
  try {
    const result = await getExpenseRecords(req.query);
    return sendSuccess(res, result, "Expenses retrieved successfully", 200);
  } catch (error) {
    console.error("Error fetching expenses:", error);
    return sendError(res, error.message || "Failed to retrieve expenses", 500, error);
  }
};

/**
 * @desc    Get expense summary statistics & KPIs
 * @route   GET /api/expenses/stats
 * @access  Private (superAdmin, admin, administrative)
 */
export const getExpenseStats = async (req, res) => {
  try {
    const stats = await getExpenseStatistics(req.query);
    return sendSuccess(res, stats, "Expense statistics retrieved successfully", 200);
  } catch (error) {
    console.error("Error fetching expense stats:", error);
    return sendError(res, error.message || "Failed to retrieve expense statistics", 500, error);
  }
};

/**
 * @desc    Update an expense (with audit logging)
 * @route   PUT /api/expenses/:id
 * @access  Private (superAdmin, admin)
 */
export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await updateExpenseRecord(id, req.body, req.user);
    return sendSuccess(res, updated, "Expense updated successfully", 200);
  } catch (error) {
    console.error("Error updating expense:", error);
    return sendError(res, error.message || "Failed to update expense", 400, error);
  }
};

/**
 * @desc    Delete an expense (soft-delete with audit logging)
 * @route   DELETE /api/expenses/:id
 * @access  Private (superAdmin, admin)
 */
export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const trimmedReason = (reason || "").trim();

    if (trimmedReason.length < 4) {
      return sendError(
        res,
        "Delete reason is required (minimum 4 characters).",
        400
      );
    }

    const deleted = await deleteExpenseRecord(id, req.user,  trimmedReason);
    return sendSuccess(res, { id: deleted._id }, "Expense deleted successfully", 200);
  } catch (error) {
    console.error("Error deleting expense:", error);
    return sendError(res, error.message || "Failed to delete expense", 400, error);
  }
};

/**
 * @desc    Get unified financial cash flow overview (Income & Expenses)
 * @route   GET /api/expenses/financial-overview
 * @access  Private (superAdmin, admin, administrative)
 */
export const getFinancialOverview = async (req, res) => {
  try {
    const data = await getFinancialOverviewData(req.query);
    return sendSuccess(res, data, "Financial overview retrieved successfully", 200);
  } catch (error) {
    console.error("Error fetching financial overview:", error);
    return sendError(res, error.message || "Failed to retrieve financial overview", 500, error);
  }
};
