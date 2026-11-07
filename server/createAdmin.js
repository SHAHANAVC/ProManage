import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Staff from './models/staff.js';

// Setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '.env') });

const createAdmin = async () => {
  const MONGO_URI = process.env.MONGO_URI;

  if (!MONGO_URI) {
    console.error('❌ Error: MONGO_URI is not defined in .env file');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Admin details - You can change these
    const adminData = {
      name: 'Super Admin',
      email: 'admin@trycode.com', // Change this to your preferred admin email
      password: 'adminpassword123', // Change this to a secure password
      phone: '9961105121', // Mandatory unique phone number to avoid MongoDB index conflict
      role: 'superAdmin',
      status: 'active',
      dateOfJoining: new Date(),
      employeeId: 'ADM002' // Set to ADM002 to avoid collision with existing ADM001
    };

    // Check if user already exists with this email
    const existingUser = await Staff.findOne({ email: adminData.email });
    if (existingUser) {
      console.log('⚠️ User already exists with email:', adminData.email);
      await mongoose.disconnect();
      process.exit(0);
    }

    // Check if phone number already exists
    const existingPhone = await Staff.findOne({ phone: adminData.phone });
    if (existingPhone) {
      console.log('⚠️ User already exists with phone number:', adminData.phone);
      console.log('💡 Please change adminData.phone to a unique phone number in createAdmin.js');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminData.password, salt);

    // Create new admin
    const newAdmin = new Staff({
      ...adminData,
      password: hashedPassword
    });

    await newAdmin.save();
    console.log('🚀 SuperAdmin user created successfully!');
    console.log(`📧 Email: ${adminData.email}`);
    console.log(`🔑 Password: ${adminData.password}`);
    console.log(`📱 Phone: ${adminData.phone}`);
    console.log(`🆔 Employee ID: ${adminData.employeeId}`);
    console.log('⚠️ Please change your password after logging in.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();
