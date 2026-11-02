import mongoose from "mongoose";

const progressSchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now,
  },
  message: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    default: "Ongoing",
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
  },
  updatedByName: {
    type: String,
    default: "",
  },
  isEdited: {
    type: Boolean,
    default: false,
  },
  editedAt: {
    type: Date,
  },
});
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
    },
    department: {
      type: String,
      enum: ["Marketing", "Technical"],
      default: "Technical",
    },
    dueDate: { type: Date },

    status: {
      type: String,
    //   enum: ["pending", "in-progress", "completed"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "normal", "medium", "high"],
      default: "normal",
    },
    remarks: { type: String },

    // 🆕 New: daily staff progress updates
    progressUpdates: [progressSchema],

    // 🆕 Audit log for task edits
    editHistory: [
      {
        editedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Staff" },
        editedByName: String,
        editedByEmail: String,
        timestamp: { type: Date, default: Date.now },
        changes: Object,
      }
    ],
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ department: 1 });
taskSchema.index({ createdAt: -1 });

export default mongoose.model("Task", taskSchema);
