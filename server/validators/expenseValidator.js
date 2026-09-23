import { z } from "zod";

export const createExpenseSchema = z.object({
  date: z.string().or(z.date()).optional(),
  category: z.string().trim().min(1, "Category is required"),
  company: z.string().trim().min(1, "Company is required"),
  amount: z.coerce
    .number()
    .positive("Amount must be a positive number greater than 0"),
  paymentMethod: z
    .enum(["cash", "gpay", "bank", "card", "other"], {
      errorMap: () => ({
        message: "Payment method must be cash, gpay, bank, card, or other",
      }),
    })
    .optional(),
  gpayAccount: z.string().trim().optional().nullable(),
  otherAccount: z.string().trim().optional().nullable(),
  remark: z.string().trim().optional(),
});

export const updateExpenseSchema = z.object({
  date: z.string().or(z.date()).optional(),
  category: z.string().trim().min(1, "Category cannot be empty").optional(),
  company: z.string().trim().min(1, "Company cannot be empty").optional(),
  amount: z.coerce
    .number()
    .positive("Amount must be a positive number greater than 0")
    .optional(),
  paymentMethod: z
    .enum(["cash", "gpay", "bank", "card", "other"], {
      errorMap: () => ({
        message: "Payment method must be cash, gpay, bank, card, or other",
      }),
    })
    .optional(),
  gpayAccount: z.string().trim().optional().nullable(),
  otherAccount: z.string().trim().optional().nullable(),
  remark: z.string().trim().optional(),
});

export const queryExpenseSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  company: z.string().optional(),
  category: z.string().optional(),
  paymentMethod: z.string().optional(),
  gpayAccount: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
  type: z.enum(["all", "income", "expense", "transfer"]).optional(),
});
