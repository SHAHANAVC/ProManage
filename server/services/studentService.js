import Student from "../models/Student.js";
import Counter from "../models/Counter.js";
import { escapeRegex } from "../utils/sanitize.js";

/** Title Case Helper (Capitalize First Letter of Each Word) */
export const toTitleCase = (val) => {
  if (!val || typeof val !== "string") return val;
  return val
    .trim()
    .toLowerCase()
    .replace(/(?:^|\s|-)\S/g, (char) => char.toUpperCase());
};

export const formatStudentPayload = (data) => {
  if (!data) return data;
  const formatted = { ...data };

  // Clean empty strings for Date and numeric fields to avoid cast errors
  if (formatted.dob === "" || formatted.dob === null || formatted.dob === undefined) {
    delete formatted.dob;
  } else if (typeof formatted.dob === "string" && formatted.dob.trim()) {
    formatted.dob = new Date(formatted.dob);
  }

  if (formatted.dateOfJoining === "" || formatted.dateOfJoining === null || formatted.dateOfJoining === undefined) {
    formatted.dateOfJoining = new Date();
  } else if (typeof formatted.dateOfJoining === "string" && formatted.dateOfJoining.trim()) {
    formatted.dateOfJoining = new Date(formatted.dateOfJoining);
  }

  if (formatted.expectedDeliveryDate === "" || formatted.expectedDeliveryDate === null || formatted.expectedDeliveryDate === undefined) {
    delete formatted.expectedDeliveryDate;
  } else if (typeof formatted.expectedDeliveryDate === "string" && formatted.expectedDeliveryDate.trim()) {
    formatted.expectedDeliveryDate = new Date(formatted.expectedDeliveryDate);
  }

  if (formatted.age === "" || formatted.age === null || formatted.age === undefined || isNaN(formatted.age)) {
    delete formatted.age;
  } else {
    formatted.age = Number(formatted.age);
  }

  // if (formatted.fees === "" || formatted.fees === null || formatted.fees === undefined || isNaN(formatted.fees)) {
  //   formatted.fees = 0;
  // } else {
  //   formatted.fees = Number(formatted.fees);
  // }

  // Fees: Only format when fees is included in the request
  if (formatted.fees !== undefined) {
    if (formatted.fees === "" || formatted.fees === null || isNaN(formatted.fees)) {
      delete formatted.fees;
    } else {
      formatted.fees = Number(formatted.fees);
    }
  }


  if (formatted.studentCount === "" || formatted.studentCount === null || formatted.studentCount === undefined || isNaN(formatted.studentCount)) {
    formatted.studentCount = 1;
  } else {
    formatted.studentCount = Number(formatted.studentCount);
  }

  if (formatted.feesPerHead === "" || formatted.feesPerHead === null || formatted.feesPerHead === undefined || isNaN(formatted.feesPerHead)) {
    formatted.feesPerHead = 0;
  } else {
    formatted.feesPerHead = Number(formatted.feesPerHead);
  }

  if (formatted.name) formatted.name = formatted.name.trim().toUpperCase();
  if (formatted.examRegistrationNumber)
    formatted.examRegistrationNumber = formatted.examRegistrationNumber.trim().toUpperCase();
  if (formatted.projectName) formatted.projectName = toTitleCase(formatted.projectName);
  if (formatted.college) formatted.college = toTitleCase(formatted.college);
  if (formatted.department) formatted.department = toTitleCase(formatted.department);
  if (formatted.qualification) formatted.qualification = toTitleCase(formatted.qualification);
  if (formatted.leaderName)
    formatted.leaderName = formatted.leaderName ? formatted.leaderName.trim().toUpperCase() : formatted.leaderName;

  if (Array.isArray(formatted.groupMembers)) {
    formatted.groupMembers = formatted.groupMembers.map((m) => ({
      ...m,
      name: m.name ? m.name.trim().toUpperCase() : m.name,
      regNumber: m.regNumber ? m.regNumber.trim().toUpperCase() : m.regNumber,
    }));
  }
  return formatted;
};

/**
 * Calculates academic year suffix and generates the next atomic sequence ID
 * Format: TRY26001, NEX26001, ACIT26001
 */
export const generateStudentFormId = async (institution, category) => {
  let prefix = institution === "nexus" ? "NEX" : "TRY";
  if (category === "academic internship") {
    prefix = "ACIT";
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  // Academic year (June to May)
  const academicYear = month >= 6 ? (year + 1).toString().slice(-2) : year.toString().slice(-2);
  const sequenceKey = `${prefix}${academicYear}`;

  let isUnique = false;
  let formId = "";

  while (!isUnique) {
    // Atomic increment via Counter model
    const nextSeq = await Counter.getNextSequence(sequenceKey);
    formId = `${sequenceKey}${String(nextSeq).padStart(3, "0")}`;

    // Verify formId does not already exist from legacy or manual DB entries
    const existingStudent = await Student.findOne({ formId }).select("_id").lean();
    if (!existingStudent) {
      isUnique = true;
    } else {
      // Find highest existing sequence for this key and fast-forward counter
      const highestDoc = await Student.findOne({
        formId: { $regex: `^${sequenceKey}\\d+$` },
      })
        .sort({ formId: -1 })
        .select("formId")
        .lean();

      if (highestDoc && highestDoc.formId) {
        const numPart = parseInt(highestDoc.formId.replace(sequenceKey, ""), 10);
        if (!isNaN(numPart) && numPart >= nextSeq) {
          await Counter.findByIdAndUpdate(
            sequenceKey,
            { $max: { seq: numPart } },
            { upsert: true }
          );
        }
      }
    }
  }

  return formId;
};

export const createStudent = async (studentData) => {
  const { institution, category } = studentData;
  const formId = await generateStudentFormId(institution, category);
  const formattedBody = formatStudentPayload(studentData);

  const newStudent = new Student({ ...formattedBody, formId });
  return await newStudent.save();
};

export const getStudentsList = async (queryParams, currentUser) => {
  const { category, institution, search, page, limit } = queryParams;
  const filter = { isDeleted: { $ne: true } };
  if (category) filter.category = category;
  if (institution) filter.institution = institution;

  if (currentUser && currentUser.role === "staff") {
    filter["assignedStaff.staffId"] = currentUser._id;
  }

  // Exclude KTU internships from general student list
  filter.formId = { $not: /^KTU-/ };

  if (search && search.trim()) {
    const safeSearch = escapeRegex(search.trim());
    filter.$or = [
      { name: { $regex: safeSearch, $options: "i" } },
      { formId: { $regex: safeSearch, $options: "i" } },
      { college: { $regex: safeSearch, $options: "i" } },
      { phone: { $regex: safeSearch, $options: "i" } },
      { examRegistrationNumber: { $regex: safeSearch, $options: "i" } },
    ];
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;
  const skip = (pageNum - 1) * limitNum;

  const total = await Student.countDocuments(filter);
  const query = Student.find(filter)
    .populate({ path: "assignedStaff.staffId", select: "name email phone phoneNumber role" })
    .sort({ createdAt: -1 });

  if (page || limit) {
    const students = await query.skip(skip).limit(limitNum).lean();
    return { students, total, pageNum, limitNum, totalPages: Math.ceil(total / limitNum) };
  }

  const students = await query.lean();
  return { students, total, pageNum: 1, limitNum: total, totalPages: 1 };
};

export default {
  toTitleCase,
  formatStudentPayload,
  generateStudentFormId,
  createStudent,
  getStudentsList,
};
