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
  companyAddress: { 
    type: String 
  },
  status: { 
    type: String, 
    enum: ["Ongoing", "Paused", "Dropped", "Completed"], 
    default: "Ongoing" 
  },
  projectCost: { 
    type: Number, 
    default: 0 
  },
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

const Client = mongoose.model("Client", clientSchema);
export default Client;
