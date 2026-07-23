const mongoose = require('mongoose');
const uri = 'mongodb+srv://Trycode:trycodemongo1234@cluster0.jujv0te.mongodb.net/proManager?appName=Cluster0';

async function check() {
  await mongoose.connect(uri);
  const students = await mongoose.connection.db.collection('students').find({
    internshipOption: { $nin: ['KTU', 'FYUG', 'Diploma', null, ''] }
  }).toArray();
  
  if (students.length > 0) {
    console.log('Found in students collection:');
    students.forEach(s => console.log('- Name:', s.name, '| Option:', s.internshipOption));
  } else {
    const registrations = await mongoose.connection.db.collection('registrations').find({
      internshipOption: { $nin: ['KTU', 'FYUG', 'Diploma', null, ''] }
    }).toArray();
    
    if (registrations.length > 0) {
      console.log('Found in registrations collection:');
      registrations.forEach(r => console.log('- Name:', r.name, '| Option:', r.internshipOption));
    } else {
      console.log('No matches found in students or registrations collections.');
    }
  }
  process.exit(0);
}
check();
