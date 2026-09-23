import { z } from "zod";

export const createTransferSchema = z
  .object({
    fromAccount: z.enum(["cash", "nsib", "tsib", "bank", "other"], {
      errorMap: () => ({
        message: "From account must be cash, nsib, tsib, bank, or other",
      }),
    }),
    toAccount: z.enum(["cash", "nsib", "tsib", "bank", "other"], {
      errorMap: () => ({
        message: "To account must be cash, nsib, tsib, bank, or other",
      }),
    }),
    fromOtherDetails: z.string().trim().optional(),
    toOtherDetails: z.string().trim().optional(),
    amount: z.coerce
      .number()
      .positive("Transfer amount must be greater than 0"),
    institution: z.enum(["trycode", "nexus"], {
      errorMap: () => ({
        message: "Institution must be trycode or nexus",
      }),
    }),
    transferDate: z.string().or(z.date()).optional(),
    remarks: z.string().trim().optional(),
  })
  .refine((data) => data.fromAccount !== data.toAccount, {
    message: "Source account and destination account cannot be the same",
    path: ["toAccount"],
  });

export const queryTransferSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  institution: z.string().optional(),
  fromAccount: z.string().optional(),
  toAccount: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
});
