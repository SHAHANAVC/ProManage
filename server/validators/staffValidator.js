import { z } from "zod";

export const registerStaffSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
  phone: z.string().trim().min(5, "Valid phone number required"),
  role: z.enum(["superAdmin", "admin", "staff", "teamlead", "administrative"]).optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  address: z.string().optional(),
  qualification: z.string().optional(),
  dateOfJoining: z.union([z.string(), z.date()]).optional(),
  dob: z.string().optional(),
  status: z.enum(["active", "probation", "resigned"]).optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      phone: z.string().optional(),
      relation: z.string().optional(),
    })
    .optional(),
});

export const updateRoleSchema = z.object({
  role: z.enum(["staff", "admin", "teamlead", "administrative"], {
    errorMap: () => ({ message: "Allowed roles: 'staff', 'admin', 'teamlead', or 'administrative'" }),
  }),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters long"),
});
