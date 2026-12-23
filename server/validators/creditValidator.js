import { z } from "zod";

const normalizeString = (val) => (typeof val === "string" ? val.trim().toLowerCase() : val);

export const createCreditSchema = z
  .object({
    institution: z.preprocess(
      normalizeString,
      z.enum(["trycode", "nexus"], {
        errorMap: () => ({ message: "Institution must be either trycode or nexus" }),
      })
    ),
    lenderName: z.string().trim().min(1, "Lender name is required"),
    lenderContact: z.string().trim().optional(),
    borrowedAmount: z.coerce
      .number()
      .positive("Borrowed amount must be a positive number greater than 0"),
    paymentMethod: z.preprocess(
      normalizeString,
      z
        .enum(["cash", "gpay", "bank", "card", "other"], {
          errorMap: () => ({
            message: "Payment method must be cash, gpay, bank, card, or other",
          }),
        })
        .default("cash")
    ),
    gpayAccount: z.preprocess(
      normalizeString,
      z.string().trim().optional().nullable()
    ),
    otherAccount: z.string().trim().optional().nullable(),
    receivedDate: z.string().or(z.date()).optional(),
    purpose: z.string().trim().optional(),
    remarks: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if ((data.paymentMethod === "gpay" || data.paymentMethod === "bank") && !data.gpayAccount) {
        return false;
      }
      return true;
    },
    {
      message: "Please select an account (NSIB, TSIB, or Other)",
      path: ["gpayAccount"],
    }
  )
  .refine(
    (data) => {
      if (
        (data.paymentMethod === "gpay" || data.paymentMethod === "bank") &&
        data.gpayAccount === "other" &&
        !data.otherAccount?.trim()
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Please specify the bank or account name when 'Other Account' is selected",
      path: ["otherAccount"],
    }
  );

export const recordRepaymentSchema = z
  .object({
    amount: z.coerce
      .number()
      .positive("Repayment amount must be a positive number greater than 0"),
    paymentMethod: z.preprocess(
      normalizeString,
      z
        .enum(["cash", "gpay", "bank", "card", "other"], {
          errorMap: () => ({
            message: "Payment method must be cash, gpay, bank, card, or other",
          }),
        })
        .default("cash")
    ),
    gpayAccount: z.preprocess(
      normalizeString,
      z.string().trim().optional().nullable()
    ),
    otherAccount: z.string().trim().optional().nullable(),
    repaymentDate: z.string().or(z.date()).optional(),
    remarks: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if ((data.paymentMethod === "gpay" || data.paymentMethod === "bank") && !data.gpayAccount) {
        return false;
      }
      return true;
    },
    {
      message: "Please select an account (NSIB, TSIB, or Other)",
      path: ["gpayAccount"],
    }
  )
  .refine(
    (data) => {
      if (
        (data.paymentMethod === "gpay" || data.paymentMethod === "bank") &&
        data.gpayAccount === "other" &&
        !data.otherAccount?.trim()
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Please specify the bank or account name when 'Other Account' is selected",
      path: ["otherAccount"],
    }
  );

export const queryCreditSchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  institution: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const updateCreditSchema = z
  .object({
    institution: z.preprocess(
      normalizeString,
      z.enum(["trycode", "nexus"])
    ),

    lenderName: z.string().trim().min(1, "Lender name is required"),
    lenderContact: z.string().trim().optional(),

    borrowedAmount: z.coerce
      .number()
      .positive("Borrowed amount must be greater than 0"),

    paymentMethod: z.preprocess(
      normalizeString,
      z.enum(["cash", "gpay", "bank", "card", "other"])
    ),

    gpayAccount: z.preprocess(
      normalizeString,
      z.string().trim().optional().nullable()
    ),

    otherAccount: z.string().trim().optional().nullable(),

    receivedDate: z.string().or(z.date()).optional(),
    purpose: z.string().trim().optional(),
    remarks: z.string().trim().optional(),

    reason: z.string().trim().min(4, "Please enter a reason (minimum 4 characters)"),
  })
  .refine(
    (data) => {
      if (
        ["gpay", "bank"].includes(data.paymentMethod) &&
        !data.gpayAccount
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Please select an account (NSIB, TSIB, or Other)",
      path: ["gpayAccount"],
    }
  )
  .refine(
    (data) => {
      if (
        ["gpay", "bank"].includes(data.paymentMethod) &&
        data.gpayAccount === "other" &&
        !data.otherAccount?.trim()
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Please specify the bank or account name when 'Other Account' is selected",
      path: ["otherAccount"],
    }
  );
