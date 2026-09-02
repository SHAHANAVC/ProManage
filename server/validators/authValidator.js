import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
  otp: z.string().trim().length(6, "Verification code must be 6 digits"),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
  otp: z.string().trim().length(6, "Verification code must be 6 digits"),
  newPassword: z.string().min(6, "New password must be at least 6 characters long"),
});
