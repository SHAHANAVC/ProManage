import { z } from "zod";

export const recordPaymentSchema = z.object({
  id: z.string().optional().nullable(),
  paidAmount: z.coerce.number().positive("Paid amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "gpay", "bank", "split"], {
    errorMap: () => ({ message: "Payment method must be 'cash', 'gpay', 'bank', or 'split'" }),
  }),
  splitDetails: z.object({
    cashAmount: z.coerce.number().min(0).optional(),
    onlineAmount: z.coerce.number().min(0).optional(),
    onlineMethod: z.enum(["gpay", "bank"]).default("gpay"),
    gpayAccount: z.string().trim().optional().nullable(),
    otherAccount: z.string().trim().optional().nullable(),
  }).optional(),
  gpayAccount: z.string().trim().optional().nullable(),
  otherAccount: z.string().trim().optional().nullable(),
  category: z.string().optional(),
  groupMember: z.string().optional(),
  discount: z.coerce.number().min(0).optional(),
  discountReason: z.string().optional(),
  remarks: z.string().optional(),
  staffname: z.string().optional(),
  staffemail: z.string().optional(),
  payerName: z.string().optional(),
  payerContact: z.string().optional(),
  memberName: z.string().optional(),
  memberEmail: z.string().optional(),
  subCategory: z.string().optional(),
  institution: z.enum(["trycode", "nexus"]).optional(),
  paymentDate: z.string().optional(),
  transactionDate: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.paymentMethod === "split") {
    const cash = Number(data.splitDetails?.cashAmount || 0);
    const online = Number(data.splitDetails?.onlineAmount || 0);
    if (cash <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cash amount must be greater than 0 for split payment",
        path: ["splitDetails", "cashAmount"],
      });
    }
    if (online <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Online/GPay amount must be greater than 0 for split payment",
        path: ["splitDetails", "onlineAmount"],
      });
    }
    if (cash > 0 && online > 0 && Math.abs(cash + online - data.paidAmount) > 0.01) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Sum of cash (₹${cash}) and online (₹${online}) must equal total paid amount (₹${data.paidAmount})`,
        path: ["paidAmount"],
      });
    }
  }
  if (data.category !== "third_party" && (!data.id || !data.id.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Registration or Client ID is required for student/client payments",
      path: ["id"],
    });
  }
  if (data.category === "third_party" && (!data.payerName?.trim() && !data.memberName?.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Payer or organization name is required for third-party income",
      path: ["payerName"],
    });
  }
  if (data.category === "third_party" && data.payerContact?.trim()) {
    const cleaned = data.payerContact.trim().replace(/\D/g, "");
    if (cleaned.length !== 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Contact phone number must be a valid 10-digit number",
        path: ["payerContact"],
      });
    }
  }
  if (data.discount && data.discount > 0 && !data.discountReason?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Discount reason is mandatory when a discount is applied",
      path: ["discountReason"],
    });
  }
});

