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
  clientId: { type: Schema.Types.ObjectId, ref: 'Client' },
  memberEmail: String,
  memberName: String,
  paidAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ["cash", "gpay", "bank"], required: true },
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
  staffemail: { type: String, required: true },
  staffname: { type: String, required: true },
  fees: { type: Number },
  balance: { type: Number },
  discount: { type: Number, default: 0 },
  discountReason: String,
  remarks: String,
  editHistory: [
    {
      editedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
      editedByName: String,
      editedByEmail: String,
      changes: Schema.Types.Mixed,
      action: String,
      timestamp: { type: Date, default: Date.now },
    }
  ],
});

paymentSchema.index({ formId: 1 });
paymentSchema.index({ clientId: 1 });
paymentSchema.index({ paymentDate: -1 });
paymentSchema.index({ staffemail: 1 });
paymentSchema.index({ category: 1, institution: 1 });

const Payment = model("Payment", paymentSchema);
export default Payment;
