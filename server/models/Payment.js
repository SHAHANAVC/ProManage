import mongoose from "mongoose";
const { Schema, model } = mongoose;

const paymentSchema = new Schema({
  category: {
    type: String,
    required: true,
  },
  institution: {
    type: String,
    enum: ["trycode", "nexus"],
    required: true,
  },
  formId: String,   // For internship
  groupNo: String,  // For  project
  creditId: {
  type: String,
  default: "",
},                // For Borrowing / Credit
  clientId: { type: Schema.Types.ObjectId, ref: 'Client' },
  memberEmail: String,
  memberName: String,
  paidAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ["cash", "gpay", "bank", "split", "card", "other"], required: true },
  splitGroupId: { type: String, default: "" },
  isSplit: { type: Boolean, default: false },
  gpayAccount: {
    type: String,
    enum: ["nsib", "tsib", "other", "", null],
    default: "",
  },
  otherAccount: {
    type: String,
    default: "",
    trim: true,
  },
  paymentDate: { type: Date, default: Date.now }, 
  addedDate: { type: Date, default: Date.now },
  staffemail: { type: String, required: true },
  staffname: { type: String, required: true },
  fees: { type: Number },
  balance: { type: Number },
  discount: { type: Number, default: 0 },
    discountReason: String,
  remarks: String,

  // Soft Delete
  isDeleted: {
    type: Boolean,
    default: false,
  },
  deletedAt: {
    type: Date,
    default: null,
  },

  subCategory: { type: String, default: "" },
  refundedAmount: { type: Number, default: 0 },
  refundStatus: {
    type: String,
    enum: ["none", "partial", "full"],
    default: "none",
  },
  refundHistory: [
    {
      refundId: { type: Schema.Types.ObjectId, ref: 'Refund' },
      refundAmount: { type: Number, required: true },
      paymentMethod: { type: String, enum: ["cash", "gpay", "bank", "other"], required: true },
      gpayAccount: { type: String, default: "" },
      otherAccount: { type: String, default: "" },
      reason: { type: String, required: true },
      remarks: { type: String, default: "" },
      refundDate: { type: Date, default: Date.now },
      refundedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
      refundedByName: String,
      refundedByEmail: String,
      refundedByRole: String,
      createdAt: { type: Date, default: Date.now },
    }
  ],
  editHistory: [
    {
      editedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
      editedByName: String,
      editedByEmail: String,
      editedByRole: String,
      reason: String,
      changes: Schema.Types.Mixed,
      action: String,
      timestamp: { type: Date, default: Date.now },
    }
  ],
}, { timestamps: true });

paymentSchema.index({ formId: 1 });
paymentSchema.index({ clientId: 1 });
paymentSchema.index({ paymentDate: -1 });
paymentSchema.index({ staffemail: 1 });
paymentSchema.index({ category: 1, institution: 1 });

const Payment = model("Payment", paymentSchema);
export default Payment;
