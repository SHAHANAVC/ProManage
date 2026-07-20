const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://Shahana:shahanaatlas1234@cluster0.fp73v.mongodb.net/proManager?retryWrites=true&w=majority&appName=Cluster0')
  .then(async () => {
    // Drop all payments
    const Payment = mongoose.model('Payment', new mongoose.Schema({}, { strict: false }));
    await Payment.deleteMany({});
    console.log('Cleared all payments from the database.');

    // Reset student payment info
    const Student = mongoose.model('Student', new mongoose.Schema({}, { strict: false }));
    const students = await Student.find({});
    
    let updatedCount = 0;
    for (const s of students) {
      const fees = s.fees || 0;
      await Student.updateOne(
        { _id: s._id }, 
        { 
          $set: { 
            'paymentInfo.totalPaid': 0,
            'paymentInfo.totalDiscount': 0,
            'paymentInfo.balance': fees
          }
        }
      );
      updatedCount++;
    }
    
    console.log(`Reset paymentInfo (totalPaid=0, balance=fees) for ${updatedCount} students.`);
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
