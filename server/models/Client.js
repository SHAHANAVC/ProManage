import mongoose from "mongoose";

const clientSchema = new mongoose.Schema({
  clientName: { 
    type: String, 
    required: true 
  },
  projectName: { 
    type: String, 
    required: true 
  },
  type: { 
    type: String, 
    required: true 
  },
  joiningDate: { 
    type: Date, 
    required: true 
  },
  expectedCompletionDate: { 
    type: Date 
  },
  phoneNumber: { 
    type: String, 
    required: true 
  },
  email: {
    type: String,
    trim: true,
    default: ""
  },
  gstNumber: {
    type: String,
    trim: true,
    default: ""
  },
  companyAddress: { 
    type: String 
  },
  status: { 
    type: String, 
    enum: ["Ongoing", "Paused", "Dropped", "Completed"], 
    default: "Ongoing" 
  },
  billingType: {
    type: String,
    enum: ["one_time", "monthly"],
    default: "one_time"
  },
  monthlyAmount: {
    type: Number,
    default: 0
  },
  billingCycleDay: {
    type: Number,
    default: 1
  },
  projectCost: { 
    type: Number, 
    default: 0 
  },
  rateHistory: [{
    amount: { type: Number, required: true },
    effectiveFrom: { type: Date, required: true },
    changedAt: { type: Date, default: Date.now }
  }],
  paymentInfo: { 
    totalPaid: { type: Number, default: 0 }, 
    totalDiscount: { type: Number, default: 0 }, 
    balance: { type: Number, default: 0 }, 
    lastPaymentDate: { type: Date } 
  },
  assignedTo: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Staff' 
  }],
  notes: [{
    text: String,
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
    date: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

clientSchema.index({ assignedTo: 1, status: 1 });
clientSchema.index({ status: 1 });
clientSchema.index({ createdAt: -1 });

const Client = mongoose.model("Client", clientSchema);
export default Client;
