import { z } from "zod";

export const createStudentSchema = z.object({
  institution: z.enum(["trycode", "nexus"], {
    errorMap: () => ({ message: "Institution must be either 'trycode' or 'nexus'" }),
  }),
  category: z.enum(["internship", "project", "academic internship"], {
    errorMap: () => ({ message: "Category must be 'internship', 'project', or 'academic internship'" }),
  }),
  name: z.string().optional(),
  college: z.string().optional(),
  department: z.string().optional(),
  dateOfJoining: z.union([z.string(), z.date()]),
  fees: z.coerce.number().min(0, "Fees must be non-negative").optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  projectName: z.string().optional(),
  technology: z.string().optional(),
  technologyPreferred: z.string().optional(),
  studentCount: z.coerce.number().min(1).optional(),
  feesPerHead: z.coerce.number().min(0).optional(),
  dob: z.string().optional(),
  age: z.union([z.string(), z.number()]).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  pin: z.string().optional(),
  pincode: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  qualification: z.string().optional(),
  course: z.string().optional(),
  modeOfCourse: z.string().optional(),
  preferredDuration: z.string().optional(),
  semester: z.string().optional(),
  internshipOption: z.string().optional(),
  projectStatus: z.string().optional(),
  expectedDeliveryDate: z.union([z.string(), z.date()]).optional(),
  groupMembers: z
    .array(
      z.object({
        name: z.string().optional(),
        email: z.string().optional(),
        phone: z.string().optional(),
        regNumber: z.string().optional(),
      })
    )
    .optional(),
}).passthrough();
