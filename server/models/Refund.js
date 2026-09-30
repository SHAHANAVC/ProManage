import mongoose from "mongoose";

const { Schema, model } = mongoose;

const refundSchema = new Schema(
  {
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
      index: true,
    },
    formId: {
      type: String,
      default: "",
    },
    groupNo: {
      type: String,
      default: "",
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
    },
    category: {
      type: String,
      default: "",
    },
    institution: {
      type: String,
      enum: ["trycode", "nexus"],
      required: true,
      index: true,
    },
    memberName: {
      type: String,
      default: "",
    },
    memberEmail: {
      type: String,
      default: "",
    },
    refundAmount: {
      type: Number,
      required: true,
      min: [0.01, "Refund amount must be greater than 0"],
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "gpay", "bank", "other"],
      required: true,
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
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    refundDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    refundedBy: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    refundedByName: {
      type: String,
      required: true,
    },
    refundedByRole: {
      type: String,
      required: true,
    },
    refundedByEmail: {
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
  },
  {
    timestamps: true,
  }
);

refundSchema.index({ refundDate: -1 });
refundSchema.index({ institution: 1, refundDate: -1 });
refundSchema.index({ isDeleted: 1, refundDate: -1 });

const Refund = model("Refund", refundSchema);

export default Refund;
