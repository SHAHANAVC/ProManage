import mongoose from "mongoose";
import bcrypt from "bcrypt";

const { Schema, model } = mongoose;

const staffSchema = new Schema({
  employeeId: {
    type: String,
    // unique: true,
    // required: true,
  },
  name: {
    type: String,
    // required: true,
    trim: true,
    set: v => v ? v.toUpperCase() : v
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  address: {
    type: String,
    // required: true,
  },
  phone: {
    type: String,
    // required: true,
    unique: true,
  },

  qualification: {
    type: String,
    // required: true,
  },
  dateOfJoining: {
    type: Date,
    // required: true,
  },
  role: {
    type: String,
    enum: ["superAdmin", "admin", "staff",'teamlead', 'administrative'],
    default: "staff",
  },
  department: {
    type: String,
  },
  designation: {
    type: String,
    trim: true,
    set: v => v ? v.toUpperCase() : v
  },
//   skills: {
//     type: [String],
//   },
  emergencyContact: {
    name: String,
    phone: String,
    relation: String,
  },
  status: {
    type: String,
    enum: ["active", "probation", "resigned"],
    default: "active",
  },
  profilePic: {
    type: String, // URL or file path
  },
  documents: {
    type: [String], // URLs or file paths
  },
  dob: {
    type: String,
    // required: true,
  },  
 editHistory: [
    {
      editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
      changes: Object,  // { fieldName: { from: oldValue, to: newValue } }
      action: { type: String, default: 'update' },
      timestamp: { type: Date, default: Date.now }
    }
  ],

    resetPasswordOTP: {
    type: String,
    select: false,
  },
  resetPasswordExpires: {
    type: Date,
    select: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Pre-save hook to hash password
staffSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  // Prevent double hashing if already hashed
  if (this.password && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(this.password)) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Method to compare password
staffSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

staffSchema.index({ role: 1, status: 1 });
staffSchema.index({ department: 1 });
staffSchema.index({ createdAt: -1 });

const Staff = model("Staff", staffSchema);

export default Staff;
