import mongoose from "mongoose";
const { Schema, model } = mongoose;

const certificateSchema = new Schema({
    certificateId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true,
    },
    studentId: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
        index: true,
    },
    formId: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    category: {
        type: String,
        enum: ["internship", "project", "academic internship"],
        required: true,
    },
    certificateType: {
        type: String,
        enum: ["individual", "group"],
        default: "individual",
    },
    studentName: {
        type: String,
        required: true,
        trim: true,
    },
    regNumber: {
        type: String,
        trim: true,
        default: "",
    },
    gender: {
        type: String,
        enum: ["male", "female"],
        default: "male",
    },
    department: {
        type: String,
        trim: true,
        default: "",
    },
    duration: {
        type: String,
        trim: true,
        default: "",
    },
    theme: {
        type: String,
        enum: ["nexus", "trycode"],
        default: "nexus",
    },
    issueDate: {
        type: Date,
        default: Date.now,
    },
    year: {
        type: Number,
        default: () => new Date().getFullYear(),
    },
    generatedBy: {
        type: Schema.Types.ObjectId,
        ref: "Staff",
    },
    institution: {
        type: String,
        enum: ["trycode", "nexus"],
        default: "nexus",
    }
}, { timestamps: true });

const Certificate = model("Certificate", certificateSchema);
export default Certificate;
