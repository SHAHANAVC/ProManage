import mongoose from "mongoose";

const { Schema, model } = mongoose;

const expenseSchema = new Schema(
  {
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    creditId: {
  type: String,
  default: "",
  trim: true,
  index: true,
},
    amount: {
      type: Number,
      required: true,
      min: [0.01, "Amount must be greater than 0"],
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
    remark: {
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
    createdByEmail: {
      type: String,
      default: "",
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
    },
    deletedByName: {
      type: String,
    },
    deletedByRole: {
      type: String,
    },
    editHistory: [
      {
        editedBy: { type: Schema.Types.ObjectId, ref: "Staff" },
        editedByName: String,
        editedByEmail: String,
        editedByRole: String,
        action: {
          type: String,
          enum: ["create", "update", "delete"],
          default: "update",
        },
        changes: Schema.Types.Mixed,
        reason: {
        type: String,
        default: "",
        },
        timestamp: { type: Date, default: null },
      },
    ],
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ date: -1 });
expenseSchema.index({ company: 1, date: -1 });
expenseSchema.index({ category: 1 });
expenseSchema.index({ isDeleted: 1, date: -1 });

const Expense = model("Expense", expenseSchema);

export default Expense;
