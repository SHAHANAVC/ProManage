/**
 * Standardized API Response Utilities for ProManage
 */

export const sendSuccess = (res, data = null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data !== null && { data }),
  });
};

export const sendError = (res, message = "Server Error", statusCode = 500, error = null) => {
  const response = {
    success: false,
    message,
  };

  if (error && process.env.NODE_ENV !== "production") {
    response.error = typeof error === "string" ? error : error.message || error;
  }

  return res.status(statusCode).json(response);
};

export const sendPaginated = (
  res,
  items = [],
  total = 0,
  page = 1,
  limit = 10,
  message = "Data retrieved successfully"
) => {
  const totalPages = Math.ceil(total / limit) || 1;
  return res.status(200).json({
    success: true,
    message,
    count: items.length,
    total,
    totalPages,
    currentPage: parseInt(page, 10),
    data: items,
    pagination: {
      total,
      totalItems: total,
      totalPages,
      page: parseInt(page, 10),
      limit,
    },
  });
};

export default {
  sendSuccess,
  sendError,
  sendPaginated,
};
