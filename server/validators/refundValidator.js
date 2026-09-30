import { z } from "zod";

export const createRefundSchema = z
  .object({
    paymentId: z.string().min(1, "Payment ID is required"),
    refundAmount: z.coerce
      .number()
      .positive("Refund amount must be greater than 0"),
    paymentMethod: z.enum(["cash", "gpay", "bank", "other"], {
      errorMap: () => ({
        message: "Payment method must be cash, gpay, bank, or other",
      }),
    }),
    gpayAccount: z.enum(["nsib", "tsib", "other", "", null]).optional().nullable(),
    otherAccount: z.string().trim().optional().default(""),
    reason: z.string().trim().min(3, "Refund reason is mandatory and must be at least 3 characters"),
    remarks: z.string().trim().optional().default(""),
    refundDate: z.string().or(z.date()).optional(),
  })
  .refine(
    (data) => {
      if (
        (data.paymentMethod === "gpay" || data.paymentMethod === "bank") &&
        data.gpayAccount === "other"
      ) {
        return !!data.otherAccount?.trim();
      }
      return true;
    },
    {
      message: "Account name is required when 'Other' account is selected",
      path: ["otherAccount"],
    }
  );

export const queryRefundSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  institution: z.string().optional(),
  paymentMethod: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
});
