import { z } from "zod";

/**
 * Reusable Express middleware for validating request body, query, or params with Zod schemas.
 *
 * @param {z.ZodSchema} schema - Zod schema to validate against
 * @param {'body' | 'query' | 'params'} [source='body'] - Request property to validate
 */
export const validate = (schema, source = "body") => {
  return async (req, res, next) => {
    try {
      const data = req[source] || {};
      const parsed = await schema.parseAsync(data);
      if (source === "query") {
        Object.defineProperty(req, "query", {
          value: parsed,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } else {
        req[source] = parsed; // assign sanitized and typed data back
      }
      next();
    } catch (error) {
      if (error?.name === "ZodError" || error instanceof z.ZodError || Array.isArray(error?.issues) || Array.isArray(error?.errors)) {
        const issues = error.issues || error.errors || [];
        const formattedErrors = issues.map((err) => ({
          field: Array.isArray(err.path) ? err.path.join(".") : String(err.path || ""),
          message: err.message,
        }));
        return res.status(400).json({
          success: false,
          message: formattedErrors[0]?.message || "Validation Error",
          errors: formattedErrors,
        });
      }
      return res.status(400).json({
        success: false,
        message: error.message || "Invalid request payload",
      });
    }
  };
};

export default validate;
