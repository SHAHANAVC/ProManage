import { z } from "zod";

export const recordPaymentSchema = z.object({
  id: z.string().min(1, "Registration or Client ID is required"),
  paidAmount: z.coerce.number().positive("Paid amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "gpay", "bank"], {
    errorMap: () => ({ message: "Payment method must be 'cash', 'gpay', or 'bank'" }),
  }),
  gpayAccount: z.string().trim().optional().nullable(),
  otherAccount: z.string().trim().optional().nullable(),
  category: z.string().optional(),
  groupMember: z.string().optional(),
  discount: z.coerce.number().min(0).optional(),
  discountReason: z.string().optional(),
  remarks: z.string().optional(),
  staffname: z.string().optional(),
  staffemail: z.string().optional(),
}).refine(
  (data) => {
    if (data.discount && data.discount > 0 && !data.discountReason?.trim()) {
      return false;
    }
    return true;
  },
  {
    message: "Discount reason is mandatory when a discount is applied",
    path: ["discountReason"],
  }
);
