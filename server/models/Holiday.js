import mongoose from "mongoose";

const { Schema, model } = mongoose;

const holidaySchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ["holiday", "event"],
      default: "holiday",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
    },
  },
  { timestamps: true }
);

const Holiday = model("Holiday", holidaySchema);
export default Holiday;
