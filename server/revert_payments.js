import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import Payment from './models/Payment.js';
import Student from './models/Student.js';

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const paymentIds = [
      '6a55e458406c1514fdb952d3', // KARTHIK P K
      '6a55ff24406c1514fdb95450'  // VIJAY
    ];

    for (const pid of paymentIds) {
      const payment = await Payment.findById(pid);
      if (!payment) {
        console.log(`Payment ${pid} not found (already deleted?)`);
        continue;
      }

      console.log(`Processing payment ${pid} for ${payment.memberName}`);

      const student = await Student.findOne({
        $or: [{ formId: payment.formId }, { groupNo: payment.groupNo }]
      });

      if (student) {
        const paidAmount = payment.paidAmount || 0;
        const discountVal = payment.discount || 0;

        let totalPaid = (student.paymentInfo?.totalPaid || 0) - paidAmount;
        let totalDiscount = (student.paymentInfo?.totalDiscount || 0) - discountVal;
        
        // Ensure they don't go below 0
        if (totalPaid < 0) totalPaid = 0;
        if (totalDiscount < 0) totalDiscount = 0;

        const balance = Math.max((student.fees || 0) - totalPaid - totalDiscount, 0);

        student.paymentInfo = {
          ...student.paymentInfo,
          totalPaid,
          totalDiscount,
          balance
        };

        if (totalPaid + totalDiscount < (student.fees || 0)) {
          student.paymentStatus = "pending";
        }

        await student.save();
        console.log(`Reverted student balance. New Balance: ${student.paymentInfo.balance}`);
      } else {
        console.log(`No associated student found for formId/groupNo: ${payment.formId || payment.groupNo}`);
      }

      await Payment.findByIdAndDelete(pid);
      console.log(`Deleted payment record ${pid}`);
    }

    console.log("All done!");
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

run();
