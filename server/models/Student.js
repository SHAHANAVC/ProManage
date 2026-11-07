import mongoose from "mongoose";
const { Schema, model } = mongoose;

/** Helper function to convert string to Title Case (First Letter Capital of Each Word) */
const toTitleCase = (val) => {
    if (!val || typeof val !== 'string') return val;
    return val
        .trim()
        .toLowerCase()
        .replace(/(?:^|\s|-)\S/g, (char) => char.toUpperCase());
};

/** Group members for projects */
const groupMemberSchema = new Schema({
    name: { type: String },
    email: { type: String },
    phone: { type: String },
    regNumber: { type: String },
    paymentInfo: {
        totalPaid: { type: Number, default: 0 },
        totalDiscount: { type: Number, default: 0 },
        balance: { type: Number, default: 0 },
        lastPaymentDate: { type: Date }
    }
});


const studentSchema = new Schema({
    // 🔹 Common unique ID for both internship and project
    formId: {
        type: String,
        required: true,
        unique: true,
    },

    institution: {
        type: String,
        enum: ["trycode", "nexus"],
        required: true,
    },

    category: {
        type: String,
        enum: ["internship", "project", "academic internship"],
        required: true,
    },

    // 🔹 Common academic details
    college: {
        type: String,
        required: function () {
            return this.category === "project";
        }
    },
    department: { type: String },
    modeOfCourse: { type: String },
    dateOfJoining: { type: Date, required: true },
    fees: { type: Number, required: true },

    // 🔹 Payment details
    paymentStatus: {
        type: String,
        enum: ["pending", "completed"],
        default: "pending",
    },
    paymentInfo: {
        totalPaid: { type: Number, default: 0 },
        totalDiscount: { type: Number, default: 0 },
        balance: { type: Number, default: function () { return this.fees; } },
        lastPaymentDate: { type: Date },
    },

    // 🔹 Internship specific fields
    name: { type: String, trim: true, set: v => v ? v.toUpperCase() : v },
    dob: Date,
    age: Number,
    phone: String,
    email: String,
    address: String,
    city: String,
    pin: String,
    district: String,
    state: String,
    qualification: String,
    course: { type: String, trim: true, set: v => v ? v.toUpperCase() : v },
    preferredDuration: String,
    
    // Academic Internship fields
    studentCount: { type: Number, default: 1 },
    feesPerHead: { type: Number, default: 0 },
 
    // 🔹 KTU specific / general options
    semester: { type: String },
    gender: {
        type: String,
        enum: ["Male", "Female", "Other", "male", "female", "other"],
        default: "male",
        set: v => v ? v.toLowerCase() : v
    },
    academicYear: { type: String, trim: true },
    batchYear: { type: String, trim: true },
    internshipOption: {
        type: String,
        enum: ["Diploma", "FYUG", "B.Tech", "KTU", "MCA", "M.Tech", "IV", "Others"]
    },
    technologyPreferred: {
        type: String,
        enum: [
            "AI & Machine Learning",
            "AI & Robotics",
            "AI & Data Science",
            "Web Application Development (Python Django)",
            "Web Development (MERN Stack)",
            "Static Website Development (HTML5, CSS, Bootstrap, JS)",
            "UI / Frontend Development (React.js)",
            "Backend Development (Node.js, Express.js)",
            "Mobile Application Development (Flutter Dart)",
            "Embedded Systems Development",
            "IoT with Python",
            "Digital Marketing"
        ]
    },
    preferredDate: { type: Date },
    laptopAvailable: { type: Boolean },
    examRegistrationNumber: { type: String, trim: true, set: v => v ? v.toUpperCase() : v },
    registrationStatus: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    },
    rejectionReason: { type: String },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Staff"
    },
    approvedAt: { type: Date },


    // 🔹 Project specific fields
    projectName: String,
    technology: { type: String, trim: true, set: v => v ? v.toUpperCase() : v },
    projectStatus: {
        type: String,
        default: "Joined",
    },
    leaderName: {
        type: String,
        
    },
    pcategory: String,
    description: String,
    additionalModules: String,
    groupMembers: [groupMemberSchema],
    isDelivered: { type: Boolean, default: false },
    expectedDeliveryDate: { type: Date },


    // 🔹 Soft Delete tracking
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
    deletedByName: { type: String },
    deletedByEmail: { type: String },
    deletedByRole: { type: String },
    deleteReason: { type: String },

    // 🔹 Audit trail / history
    history: [
        {
            updatedBy: { type: String },
            updatedByName: { type: String },
            updatedByEmail: { type: String },
            updatedAt: { type: Date, default: Date.now },
            action: { type: String, default: "update" },
            reason: { type: String },
            changes: { type: Object },
        },
    ],
    assignedStaff: [{
        staffId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Staff'
        },
        staffName: String,
        staffPhone: String,
        staffRole: String,
        assignedAt: {
            type: Date,
            default: Date.now
        },
    }],
    completionPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    progressHistory: [
        {
            message: String,
            percentage: Number,
            updatedBy: String,
            updatedAt: { type: Date, default: Date.now }
        }
    ],
    staffCompletionPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    staffProgressHistory: [
        {
            message: String,
            percentage: Number,
            updatedBy: String,
            updatedAt: { type: Date, default: Date.now }
        }
    ],

    createdAt: { type: Date, default: Date.now },
});


studentSchema.index({ institution: 1, category: 1 });
studentSchema.index({ registrationStatus: 1 });
studentSchema.index({ examRegistrationNumber: 1 });
studentSchema.index({ "assignedStaff.staffId": 1, category: 1 });
studentSchema.index({ paymentStatus: 1, category: 1 });
studentSchema.index({ createdAt: -1 });
studentSchema.index({ 
    name: "text", 
    college: "text", 
    phone: "text",
    examRegistrationNumber: "text"
});

studentSchema.pre("save", function (next) {
    if (this.name) {
        this.name = this.name.trim().toUpperCase();
    }
    if (this.examRegistrationNumber) {
        this.examRegistrationNumber = this.examRegistrationNumber.trim().toUpperCase();
    }
    if (this.projectName) this.projectName = toTitleCase(this.projectName);
    if (this.college) this.college = toTitleCase(this.college);
    if (this.department) this.department = toTitleCase(this.department);
    if (this.qualification) this.qualification = toTitleCase(this.qualification);
    if (this.leaderName) this.leaderName = this.leaderName ? this.leaderName.trim().toUpperCase() : this.leaderName;

    if (Array.isArray(this.groupMembers)) {
        this.groupMembers.forEach(member => {
            if (member.name) member.name = member.name.trim().toUpperCase();
            if (member.regNumber) member.regNumber = member.regNumber.trim().toUpperCase();
        });
    }

    if (this.category === "academic internship") {
        const studentCount = this.studentCount || 1;
        const feesPerHead = this.feesPerHead || 0;
        this.fees = studentCount * feesPerHead;
        this.paymentInfo.balance = Math.max(0, this.fees - (this.paymentInfo.totalPaid || 0) - (this.paymentInfo.totalDiscount || 0));
    }
    next();
});

const Student = model("Student", studentSchema);
export default Student;
