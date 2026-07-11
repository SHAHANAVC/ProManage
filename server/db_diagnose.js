import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

import Staff from './models/staff.js';
import Student from './models/Student.js';
import Payment from './models/Payment.js';
import Task from './models/Task.js';

// Load env
dotenv.config();

async function run() {
  const MONGO_URI = process.env.MONGO_URI;
  console.log("Connecting to MongoDB URI:", MONGO_URI);
  
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected successfully!");
    
    console.log("Running Query 1: count Staff...");
    const totalStaff = await Staff.countDocuments();
    console.log("Result:", totalStaff);
    
    console.log("Running Query 2: staffByRole aggregate...");
    const staffByRole = await Staff.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ]);
    console.log("Result:", staffByRole);
    
    console.log("Running Query 3: count Students...");
    const totalStudents = await Student.countDocuments();
    console.log("Result:", totalStudents);
    
    console.log("Running Query 4: studentsByCategory aggregate...");
    const studentsByCategory = await Student.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } }
    ]);
    console.log("Result:", studentsByCategory);

    console.log("Running Query 5: technology aggregate...");
    const rawTechStats = await Student.aggregate([
      {
        $project: {
          tech: { $ifNull: ["$technology", "$technologyPreferred"] }
        }
      },
      { $match: { tech: { $ne: null } } },
      { $group: { _id: "$tech", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]);
    console.log("Result:", rawTechStats);

    console.log("Running Query 6: totalRevenue aggregate...");
    const totalRevenueResult = await Payment.aggregate([
      { $group: { _id: null, total: { $sum: "$paidAmount" } } }
    ]);
    console.log("Result:", totalRevenueResult);

    console.log("Running Query 7: totalBalance aggregate...");
    const totalBalanceResult = await Student.aggregate([
      { $group: { _id: null, total: { $sum: "$paymentInfo.balance" } } }
    ]);
    console.log("Result:", totalBalanceResult);

    console.log("Running Query 8: monthlyTrends aggregate...");
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0,0,0,0);
    const monthlyTrends = await Student.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      }
    ]);
    console.log("Result:", monthlyTrends);

    console.log("Running Query 9: recentPayments find...");
    const recentPayments = await Payment.find().sort({ paymentDate: -1 }).limit(5);
    console.log("Result count:", recentPayments.length);

    console.log("Running Query 10: recentRegistrations find...");
    const recentRegistrations = await Student.find({}, 'name leaderName category institution createdAt')
      .sort({ createdAt: -1 })
      .limit(5);
    console.log("Result count:", recentRegistrations.length);

    console.log("Running Query 11: recentTasks find with populate...");
    const recentTasks = await Task.find()
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);
    console.log("Result count:", recentTasks.length);

    console.log("🎉 All queries completed successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error during diagnosis:", err);
    process.exit(1);
  }
}

run();
