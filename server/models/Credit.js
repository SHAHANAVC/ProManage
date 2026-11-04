import mongoose from "mongoose";

const { Schema, model } = mongoose;

const repaymentHistorySchema = new Schema(
  {
    repaymentId: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, "Repayment amount must be greater than 0"],
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "gpay", "bank", "card", "other"],
      default: "cash",
    },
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
    repaymentDate: {
      type: Date,
      default: Date.now,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    recordedByName: {
      type: String,
      default: "",
    },
    recordedByRole: {
      type: String,
      default: "",
    },
    expenseId: {
      type: Schema.Types.ObjectId,
      ref: "Expense",
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const creditSchema = new Schema(
  {
    creditId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    institution: {
      type: String,
      enum: ["trycode", "nexus"],
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    lenderName: {
      type: String,
      required: [true, "Lender name is required"],
      trim: true,
      index: true,
    },
    lenderContact: {
      type: String,
      default: "",
      trim: true,
    },
    borrowedAmount: {
      type: Number,
      required: [true, "Borrowed amount is required"],
      min: [1, "Amount must be greater than 0"],
    },
    totalRepaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balance: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "partially_repaid", "settled"],
      default: "active",
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "gpay", "bank", "card", "other"],
      default: "cash",
    },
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
    receivedDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    purpose: {
      type: String,
      default: "",
      trim: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    incomePaymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
    },
    repaymentHistory: [repaymentHistorySchema],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    createdByName: {
      type: String,
      required: true,
    },
    createdByRole: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast lookup by institution and status
creditSchema.index({ institution: 1, status: 1 });
creditSchema.index({ lenderName: "text", purpose: "text" });

const Credit = model("Credit", creditSchema);

export default Credit;
