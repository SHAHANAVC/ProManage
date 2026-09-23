import {
  createTransferRecord,
  getTransferRecords,
  getTransferStatistics,
  deleteTransferRecord,
} from "../services/transferService.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";

/**
 * @desc    Create a new account transfer (Cash ⇄ NSIB / TSIB / Bank)
 * @route   POST /api/transfers
 * @access  Private (superAdmin, admin, administrative)
 */
export const createTransfer = async (req, res) => {
  try {
    const transfer = await createTransferRecord(req.body, req.user);
    return sendSuccess(res, transfer, "Transfer recorded successfully", 201);
  } catch (error) {
    console.error("Error creating transfer:", error);
    return sendError(res, error.message || "Failed to record transfer", 400, error);
  }
};

/**
 * @desc    Get paginated and filtered transfers
 * @route   GET /api/transfers
 * @access  Private (superAdmin, admin, administrative)
 */
export const getAllTransfers = async (req, res) => {
  try {
    const result = await getTransferRecords(req.query);
    return sendSuccess(res, result, "Transfers retrieved successfully", 200);
  } catch (error) {
    console.error("Error fetching transfers:", error);
    return sendError(res, error.message || "Failed to retrieve transfers", 500, error);
  }
};

/**
 * @desc    Get transfer summary statistics
 * @route   GET /api/transfers/stats
 * @access  Private (superAdmin, admin, administrative)
 */
export const getTransferStats = async (req, res) => {
  try {
    const stats = await getTransferStatistics(req.query);
    return sendSuccess(res, stats, "Transfer statistics retrieved successfully", 200);
  } catch (error) {
    console.error("Error fetching transfer stats:", error);
    return sendError(res, error.message || "Failed to retrieve transfer statistics", 500, error);
  }
};

/**
 * @desc    Delete an account transfer (soft delete with audit log)
 * @route   DELETE /api/transfers/:id
 * @access  Private (superAdmin, admin)
 */
export const deleteTransfer = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await deleteTransferRecord(id, req.user);
    return sendSuccess(res, { id: deleted._id }, "Transfer deleted successfully", 200);
  } catch (error) {
    console.error("Error deleting transfer:", error);
    return sendError(res, error.message || "Failed to delete transfer", 400, error);
  }
};
