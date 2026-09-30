import {
  processRefundTransaction,
  revertRefundTransaction,
  getRefundsList,
  getRefundsByPaymentId,
} from "../services/refundService.js";

/**
 * Record a new refund
 */
export const createRefund = async (req, res) => {
  try {
    const { paymentId } = req.body;
    if (!paymentId) {
      return res.status(400).json({ success: false, message: "Payment ID is required" });
    }

    const result = await processRefundTransaction({
      paymentId,
      refundData: req.body,
      user: req.user,
    });

    return res.status(201).json(result);
  } catch (error) {
    console.error("Error creating refund:", error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to process refund",
    });
  }
};

/**
 * Revert / Delete an existing refund
 */
export const deleteRefund = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await revertRefundTransaction({
      refundId: id,
      user: req.user,
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error reverting refund:", error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.message || "Failed to revert refund",
    });
  }
};

/**
 * Get all refunds with pagination and filtering
 */
export const getAllRefunds = async (req, res) => {
  try {
    const result = await getRefundsList(req.query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Error fetching refunds:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch refund records",
    });
  }
};

/**
 * Get refunds for a single payment
 */
export const getPaymentRefunds = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const refunds = await getRefundsByPaymentId(paymentId);
    return res.status(200).json({
      success: true,
      refunds,
    });
  } catch (error) {
    console.error("Error fetching payment refunds:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch refunds for payment",
    });
  }
};
