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
    paymentId: {
  type: Schema.Types.ObjectId,
  ref: "Payment",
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

const editHistorySchema = new Schema(
  {
    editedBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    editedByName: {
      type: String,
      default: "",
    },
     editedByEmail: {
      type: String,
      default: "",
    },
    editedByRole: {
      type: String,
      default: "",
    },
     action: {
      type: String,
      enum: ["create", "update", "delete"],
      default: "update",
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    changes: {
      type: Schema.Types.Mixed,
      default: {},
    },
    editedAt: {
      type: Date,
      default:null,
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
    lastRepaymentSequence: {
  type: Number,
  default: 0,
},
    repaymentHistory: [repaymentHistorySchema],
    editHistory: [editHistorySchema],
        // Soft Delete Details
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      default: null,
    },
    deletedByName: {
      type: String,
      default: "",
    },
    deletedByRole: {
      type: String,
      default: "",
    },
    deletedByEmail: {
      type: String,
      default: "",
    },
    deleteReason: {
      type: String,
      default: "",
      trim: true,
    },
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
