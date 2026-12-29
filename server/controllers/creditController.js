import {
  createCreditService,
  getCreditsService,
  getCreditByIdService,
  repayCreditService,
  getLiabilityStatsService,
  deleteCreditService,
  updateCreditService,
} from "../services/creditService.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/apiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * @desc    Create new Credit / Borrowing record
 * @route   POST /api/credits
 * @access  Private (Admin, SuperAdmin)
 */
export const createCredit = asyncHandler(async (req, res) => {
  try {
    const newCredit = await createCreditService(req.body, req.user);
    return sendSuccess(res, newCredit, "Credit record created successfully", 201);
  } catch (error) {
    return sendError(res, error.message, error.statusCode || 400, error);
  }
});

/**
 * @desc    Get paginated credits list with filters
 * @route   GET /api/credits
 * @access  Private (Admin, SuperAdmin, Administrative)
 */
export const getCredits = asyncHandler(async (req, res) => {
  try {
    const result = await getCreditsService(req.query);
    return sendPaginated(
      res,
      result.credits,
      result.pagination.total,
      result.pagination.page,
      result.pagination.limit,
      "Credits retrieved successfully"
    );
  } catch (error) {
    return sendError(res, error.message, error.statusCode || 500, error);
  }
});

/**
 * @desc    Get single credit by ID with full repayment history
 * @route   GET /api/credits/:id
 * @access  Private (Admin, SuperAdmin, Administrative)
 */
export const getCreditById = asyncHandler(async (req, res) => {
  try {
    const credit = await getCreditByIdService(req.params.id);
    return sendSuccess(res, credit, "Credit retrieved successfully");
  } catch (error) {
    return sendError(res, error.message, error.statusCode || 404, error);
  }
});

/**
 * @desc    Record repayment installment against a credit
 * @route   POST /api/credits/:id/repay
 * @access  Private (Admin, SuperAdmin)
 */
export const repayCredit = asyncHandler(async (req, res) => {
  try {
    const updatedCredit = await repayCreditService(
      req.params.id,
      req.body,
      req.user
    );

    return sendSuccess(
      res,
      updatedCredit,
      `Repayment of ₹${req.body.amount} recorded successfully. Remaining balance: ₹${updatedCredit.balance}`
    );
  } catch (error) {
    console.error("REPAYMENT ERROR:", error);
    console.error("REPAYMENT ERROR MESSAGE:", error.message);
    console.error("REPAYMENT ERROR STACK:", error.stack);

    return sendError(
      res,
      error.message,
      error.statusCode || 400,
      error
    );
  }
});

/**
 * @desc    Get liability summary statistics (Trycode vs Nexus)
 * @route   GET /api/credits/stats/liabilities
 * @access  Private (Admin, SuperAdmin)
 */
export const getLiabilityStats = asyncHandler(async (req, res) => {
  try {
    const stats = await getLiabilityStatsService();
    return sendSuccess(res, stats, "Liability statistics calculated successfully");
  } catch (error) {
    return sendError(res, error.message, error.statusCode || 500, error);
  }
});

/**
 * @desc    Delete credit record (SuperAdmin only)
 * @route   DELETE /api/credits/:id
 * @access  Private (SuperAdmin)
 */
export const deleteCredit = asyncHandler(async (req, res) => {
  try {
    const { reason } = req.body;

    if (typeof reason !== "string" || reason.trim().length < 4) {
      return sendError(
        res,
        "Delete reason is required (minimum 4 characters).",
        400
      );
    }

    const result = await deleteCreditService(
      req.params.id,
      req.user,
      reason.trim()
    );

    return sendSuccess(res, result, result.message);
  } catch (error) {
    return sendError(
      res,
      error.message,
      error.statusCode || 400,
      error
    );
  }
});


/**
 * @desc    Update existing Credit / Borrowing record
 * @route   PUT /api/credits/:id
 * @access  Private (Admin, SuperAdmin)
 */
export const updateCredit = asyncHandler(async (req, res) => {
  try {
    const updatedCredit = await updateCreditService(
      req.params.id,
      req.body,
      req.user
    );

    return sendSuccess(
      res,
      updatedCredit,
      "Credit record updated successfully"
    );
  } catch (error) {
    return sendError(
      res,
      error.message,
      error.statusCode || 400,
      error
    );
  }
});
