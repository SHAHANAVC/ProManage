import mongoose from "mongoose";

const { Schema, model } = mongoose;

const transferSchema = new Schema(
  {
    fromAccount: {
      type: String,
      enum: ["cash", "nsib", "tsib", "bank", "other"],
      required: true,
      lowercase: true,
      trim: true,
    },
    toAccount: {
      type: String,
      enum: ["cash", "nsib", "tsib", "bank", "other"],
      required: true,
      lowercase: true,
      trim: true,
    },
    fromOtherDetails: {
      type: String,
      default: "",
      trim: true,
    },
    toOtherDetails: {
      type: String,
      default: "",
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, "Amount must be greater than 0"],
    },
    institution: {
      type: String,
      enum: ["trycode", "nexus"],
      required: true,
      lowercase: true,
      trim: true,
    },
    transferDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    transferredBy: {
      type: String,
      required: true,
      trim: true,
    },
    transferredByEmail: {
      type: String,
      default: "",
      trim: true,
    },
    staffId: {
      type: Schema.Types.ObjectId,
      ref: "Staff",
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
    editHistory: [
      {
        editedBy: { type: Schema.Types.ObjectId, ref: "Staff" },
        editedByName: String,
        editedByEmail: String,
        action: {
          type: String,
          enum: ["create", "update", "delete"],
          default: "update",
        },
        changes: Schema.Types.Mixed,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

transferSchema.index({ transferDate: -1 });
transferSchema.index({ institution: 1, transferDate: -1 });
transferSchema.index({ fromAccount: 1, toAccount: 1 });
transferSchema.index({ isDeleted: 1, transferDate: -1 });

const Transfer = model("Transfer", transferSchema);

export default Transfer;
