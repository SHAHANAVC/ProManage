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
      email: 'admin@nexus.com', // Change this to your preferred admin email
      password: 'adminpassword123', // Change this to a secure password
      role: 'superAdmin',
      status: 'active',
      dateOfJoining: new Date(),
      employeeId: 'ADM001'
    };

    // Check if user already exists
    const existingUser = await Staff.findOne({ email: adminData.email });
    if (existingUser) {
      console.log('⚠️ User already exists with this email');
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
    console.log('🚀 Admin user created successfully!');
    console.log(`📧 Email: ${adminData.email}`);
    console.log(`🔑 Password: ${adminData.password}`);
    console.log('⚠️ Please change your password after logging in.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();
