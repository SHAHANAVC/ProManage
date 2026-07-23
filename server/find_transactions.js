import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import Payment from './models/Payment.js';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    // Find any payments that were made in July (month 7) and day 14 of any year
    // using MongoDB aggregation or simple find with expression
    const payments = await Payment.aggregate([
      {
        $addFields: {
          month: { $month: "$paymentDate" },
          day: { $dayOfMonth: "$paymentDate" },
          year: { $year: "$paymentDate" }
        }
      },
      {
        $match: {
          month: 7,
          day: 14
        }
      }
    ]);

    console.log(`Found ${payments.length} payments on July 14`);
    payments.forEach(p => {
        console.log(`ID: ${p._id}, Name: ${p.memberName}, Amount: ${p.paidAmount}, Date: ${p.paymentDate}`);
    });

    // Delete them if asked
    if (process.argv[2] === 'delete') {
      const ids = payments.map(p => p._id);
      const res = await Payment.deleteMany({ _id: { $in: ids } });
      console.log(`Deleted ${res.deletedCount} transactions.`);
    }

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

run();
