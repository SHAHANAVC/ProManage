import Staff from "../models/staff.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import RefreshToken from "../models/refreshToken.js";
import Student from "../models/Student.js";
import Payment from "../models/Payment.js";
import Task from "../models/Task.js";
import Credit from "../models/Credit.js";
import nodemailer from "nodemailer";
import { escapeRegex } from "../utils/sanitize.js";

export const loginStaff = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${escapeRegex(email)}$`, 'i') } }).select("+password");
    if (!staff) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { id: staff._id, role: staff.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { id: staff._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    // Save refresh token in database
    await RefreshToken.create({
      token: refreshToken,
      staff: staff._id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

    // Set cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      message: "Login successful",
      accessToken,
      refreshToken,
      staff: {
        _id: staff._id,
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        dob: staff.dob,
        employeeId: staff.employeeId
      }
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error during login" });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken || req.headers['x-refresh-token'];

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token" });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    // Find stored refresh token in the RefreshToken collection
    const storedToken = await RefreshToken.findOne({
      token: refreshToken,
      staff: decoded.id
    });

    if (!storedToken) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Find staff
    const staff = await Staff.findById(decoded.id);

    if (!staff) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Generate new access token
    const accessToken = jwt.sign(
      { id: staff._id, role: staff.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    res.json({
      accessToken,
      refreshToken,
      staff: {
        _id: staff._id,
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        dob: staff.dob,
        employeeId: staff.employeeId
      }
    });

  } catch (error) {
    console.error("❌ Refresh token error:", error.message);
    res.status(401).json({ message: "Refresh token invalid" });
  }
};

export const logoutStaff = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken || req.headers['x-refresh-token'];

    if (refreshToken) {
      try {
        // Delete refresh token from dedicated collection
        await RefreshToken.deleteOne({ token: refreshToken });
      } catch (error) {
        console.error("Token deletion failed during logout:", error);
      }
    }

    res.clearCookie("refreshToken");
    res.json({ message: "Logged out successfully" });

  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Server error during logout" });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    // 6. Registration Trend (By month for the last 6 months) - calculate date first for parallel queries
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0,0,0,0);

    const [
      totalStaff,
      staffByRole,
      totalStudents,
      studentsByCategory,
      internshipStatusBreakdown,
      projectStatusBreakdown,
      institutionSplit,
      rawTechStats,
      totalRevenueResult,
      totalBalanceResult,
      institutionRevenue,
      paymentMethods,
      totalTasks,
      tasksByStatus,
      recentPayments,
      recentRegistrations,
      recentTasks,

      monthlyTrends,
      liabilityResults
    ] = await Promise.all([
      // 1. Staff Statistics
      Staff.countDocuments(),
      Staff.aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } }
      ]),

      // 2. Student & Registration Statistics
      Student.countDocuments({ isDeleted: { $ne: true } }),
      Student.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ]),
      Student.aggregate([
        { $match: { isDeleted: { $ne: true }, category: "internship" } },
        { $group: { _id: "$registrationStatus", count: { $sum: 1 } } }
      ]),
      Student.aggregate([
        { $match: { isDeleted: { $ne: true }, category: "project" } },
        { $group: { _id: "$projectStatus", count: { $sum: 1 } } }
      ]),
      Student.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: "$institution", count: { $sum: 1 } } }
      ]),
      Student.aggregate([
        {
          $project: {
            tech: { $ifNull: ["$technology", "$technologyPreferred"] }
          }
        },
        { $match: { tech: { $ne: null } } },
        { $group: { _id: "$tech", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 }
      ]),

      // 3. Payment & Revenue Stats
      Payment.aggregate([
        { $group: { _id: null, total: { $sum: "$paidAmount" } } }
      ]),
      Student.aggregate([
        { $match: { isDeleted: { $ne: true }, projectStatus: { $ne: "dropped" } } },
        { $group: { _id: null, total: { $sum: "$paymentInfo.balance" } } }
      ]),
      Payment.aggregate([
        { $group: { _id: "$institution", total: { $sum: "$paidAmount" } } }
      ]),
      Payment.aggregate([
        { $group: { _id: "$paymentMethod", count: { $sum: 1 }, total: { $sum: "$paidAmount" } } }
      ]),

      // 4. Tasks Stats
      Task.countDocuments(),
      Task.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ]),

      // 5. Recent History
      Payment.find().sort({ paymentDate: -1 }).limit(5),
      Student.find({ isDeleted: { $ne: true } }, 'name leaderName category institution createdAt')
        .sort({ createdAt: -1 })
        .limit(5),
      Task.find()
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),

      // 6. Registration Trend (By month for the last 6 months)
      Student.aggregate([
        { $match: { isDeleted: { $ne: true }, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" }
            },
            count: { $sum: 1 }
,
            internships: {
              $sum: { $cond: [{ $eq: ["$category", "internship"] }, 1, 0] }
            },
            projects: {
              $sum: { $cond: [{ $eq: ["$category", "project"] }, 1, 0] }
            }
          }
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
      ]),

      // 7. Liabilities Stats (Trycode & Nexus)
      Credit.aggregate([
        {
          $group: {
            _id: "$institution",
            totalBorrowed: { $sum: "$borrowedAmount" },
            totalRepaid: { $sum: "$totalRepaid" },
            pendingBalance: { $sum: "$balance" },
            count: { $sum: 1 }
          },
        },
      ])
    ]);

    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const totalBalance = totalBalanceResult[0]?.total || 0;

    // Format monthly trends for easier consumption
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const formattedTrends = monthlyTrends.map(item => {
      const monthIndex = item._id.month - 1;
      return {
        month: `${months[monthIndex]} ${item._id.year}`,
        total: item.count,
        internships: item.internships,
        projects: item.projects
      };
    });

    // Format liabilities breakdown (Trycode & Nexus)
    const defaultLiability = { totalBorrowed: 0, totalRepaid: 0, pendingBalance: 0, count: 0 };
    const liabilities = {
      trycode: { ...defaultLiability },
      nexus: { ...defaultLiability },
      overall: { ...defaultLiability },
    };

    if (Array.isArray(liabilityResults)) {
      for (const item of liabilityResults) {
        const inst = item._id?.toLowerCase();
        if (inst === "trycode" || inst === "nexus") {
          liabilities[inst] = {
            totalBorrowed: item.totalBorrowed || 0,
            totalRepaid: item.totalRepaid || 0,
            pendingBalance: item.pendingBalance || 0,
            count: item.count || 0,
          };
          liabilities.overall.totalBorrowed += item.totalBorrowed || 0;
          liabilities.overall.totalRepaid += item.totalRepaid || 0;
          liabilities.overall.pendingBalance += item.pendingBalance || 0;
          liabilities.overall.count += item.count || 0;
        }
      }
    }

    res.json({
      success: true,
      stats: {
        staff: {
          total: totalStaff,
          byRole: staffByRole
        },
        students: {
          total: totalStudents,
          byCategory: studentsByCategory,
          internshipStatus: internshipStatusBreakdown,
          projectStatus: projectStatusBreakdown,
          institutionSplit
        },
        technology: rawTechStats,
        finance: {
          totalRevenue,
          totalBalance,
          institutionRevenue,
          paymentMethods
        },
        tasks: {
          total: totalTasks,
          byStatus: tasksByStatus
        },
        monthlyTrends: formattedTrends,
        recentPayments,
        recentRegistrations,
        recentTasks,
        liabilities
      }
    });

  } catch (error) {
    console.error("❌ [STATS API ERROR] Dashboard stats aggregation error:", error);
    res.status(500).json({ success: false, message: "Error generating dashboard statistics", error: error.message });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${escapeRegex(email)}$`, 'i') } });
    if (!staff) {
      return res.status(404).json({ success: false, message: "No registered account found with this email" });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    staff.resetPasswordOTP = otp;
    staff.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await staff.save();

    // Try to send email
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
        family: 4,
        connectionTimeout: 10000,
      });

      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || "ProManage Admin"}" <${process.env.EMAIL_USER || "no-reply@promanage.com"}>`,
        to: email,
        subject: "ProManage - Password Reset Verification Code",
        text: `Your password reset verification code is: ${otp}. It will expire in 10 minutes.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <h2 style="color: #4f46e5; text-align: center;">ProManage Password Reset</h2>
            <p>Hello ${staff.name || "User"},</p>
            <p>You requested to reset your password. Please use the following 6-digit verification code (OTP) to proceed:</p>
            <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #111827; border-radius: 6px; margin: 20px 0;">
              ${otp}
            </div>
            <p style="color: #6b7280; font-size: 14px;">This code is valid for 10 minutes. If you did not request this reset, please ignore this email.</p>
            <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <p style="text-align: center; color: #9ca3af; font-size: 12px;">© ${new Date().getFullYear()} ProManage. All rights reserved.</p>
          </div>
        `,
      };

      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        await transporter.sendMail(mailOptions);
      }
    } catch (mailError) {
      console.error("✉️ Email sending failed:", mailError.message);
    }

    res.json({ success: true, message: "Verification code sent to your email" });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ success: false, message: "Error initiating password reset", error: error.message });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and verification code are required" });
    }

    const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${escapeRegex(email)}$`, 'i') } }).select("+resetPasswordOTP +resetPasswordExpires");
    if (!staff) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!staff.resetPasswordOTP || staff.resetPasswordOTP !== otp) {
      return res.status(400).json({ success: false, message: "Invalid verification code" });
    }

    if (staff.resetPasswordExpires < Date.now()) {
      return res.status(400).json({ success: false, message: "Verification code has expired" });
    }

    res.json({ success: true, message: "Verification code verified successfully" });
  } catch (error) {
    console.error("OTP verification error:", error);
    res.status(500).json({ success: false, message: "Error verifying code", error: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const staff = await Staff.findOne({ email: { $regex: new RegExp(`^${escapeRegex(email)}$`, 'i') } }).select("+resetPasswordOTP +resetPasswordExpires");
    if (!staff) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!staff.resetPasswordOTP || staff.resetPasswordOTP !== otp) {
      return res.status(400).json({ success: false, message: "Invalid verification code" });
    }

    if (staff.resetPasswordExpires < Date.now()) {
      return res.status(400).json({ success: false, message: "Verification code has expired" });
    }

    // Set new password (pre-save hook will hash it automatically)
    staff.password = newPassword;

    // Clear the OTP fields
    staff.resetPasswordOTP = undefined;
    staff.resetPasswordExpires = undefined;
    await staff.save();

    res.json({ success: true, message: "Password reset successful! You can now log in with your new password." });
  } catch (error) {
    console.error("Password reset error:", error);
    res.status(500).json({ success: false, message: "Error resetting password", error: error.message });
  }
};



