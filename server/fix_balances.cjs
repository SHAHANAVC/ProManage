const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://Shahana:shahanaatlas1234@cluster0.fp73v.mongodb.net/proManager?retryWrites=true&w=majority&appName=Cluster0')
  .then(async () => {
    const Student = mongoose.model('Student', new mongoose.Schema({}, { strict: false }));
    const students = await Student.find({});
    let updatedCount = 0;
    
    for(const s of students) {
      if(s.fees > 0 && s.paymentInfo) {
        // If totalPaid is less than fees and balance is incorrectly 0
        const totalPaid = s.paymentInfo.totalPaid || 0;
        if (totalPaid < s.fees && s.paymentInfo.balance === 0) {
          const newBalance = s.fees - totalPaid;
          await Student.updateOne({_id: s._id}, {$set: {'paymentInfo.balance': newBalance}});
          updatedCount++;
          console.log('Fixed', s.formId, 'balance from 0 to', newBalance);
        }
      }
    }
    
    console.log('Total fixed:', updatedCount);
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
