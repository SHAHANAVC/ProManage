import Staff from "../models/staff.js";
import RefreshToken from "../models/refreshToken.js";
import tokenService from "../utils/tokenService.js";
import nodemailer from "nodemailer";

export const authenticateStaff = async (email, password) => {
  const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${email}$`, "i") } }).select("+password");
  if (!staff) {
    throw new Error("Invalid email or password");
  }

  const isMatch = await staff.comparePassword(password);
  if (!isMatch) {
    throw new Error("Invalid email or password");
  }

  const accessToken = tokenService.generateAccessToken(staff._id, staff.role);
  const refreshToken = tokenService.generateRefreshToken(staff._id, staff.role);

  // Store refresh token in TTL collection
  await RefreshToken.create({
    token: refreshToken,
    staff: staff._id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return {
    staff: {
      _id: staff._id,
      id: staff._id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      dob: staff.dob,
      employeeId: staff.employeeId,
    },
    accessToken,
    refreshToken,
  };
};

export const refreshSessionToken = async (providedRefreshToken) => {
  if (!providedRefreshToken) {
    throw new Error("No refresh token provided");
  }

  const decoded = tokenService.verifyRefreshToken(providedRefreshToken);
  const storedToken = await RefreshToken.findOne({
    token: providedRefreshToken,
    staff: decoded.id,
  });

  if (!storedToken) {
    throw new Error("Invalid or revoked refresh token");
  }

  const staff = await Staff.findById(decoded.id);
  if (!staff) {
    throw new Error("Staff account not found");
  }

  const accessToken = tokenService.generateAccessToken(staff._id, staff.role);

  return {
    accessToken,
    refreshToken: providedRefreshToken,
    staff: {
      _id: staff._id,
      id: staff._id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      dob: staff.dob,
      employeeId: staff.employeeId,
    },
  };
};

export const sendResetPasswordOTP = async (email) => {
  const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${email}$`, "i") } });
  if (!staff) {
    throw new Error("No registered account found with this email");
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  staff.resetPasswordOTP = otp;
  staff.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  await staff.save();

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      family: 4,
      connectionTimeout: 10000,
    });

    await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || "ProManage Admin"}" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "ProManage - Password Reset Verification Code",
      text: `Your password reset verification code is: ${otp}. It will expire in 10 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: #4f46e5; text-align: center;">ProManage Password Reset</h2>
          <p>Hello ${staff.name || "User"},</p>
          <p>Please use the following 6-digit code to reset your password:</p>
          <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #111827; border-radius: 6px; margin: 20px 0;">
            ${otp}
          </div>
          <p style="color: #6b7280; font-size: 14px;">Valid for 10 minutes.</p>
        </div>
      `,
    });
  }

  return true;
};

export default {
  authenticateStaff,
  refreshSessionToken,
  sendResetPasswordOTP,
};
