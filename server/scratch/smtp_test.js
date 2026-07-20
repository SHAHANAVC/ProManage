import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';

// Load .env
dotenv.config();

console.log('--- SMTP Config ---');
console.log('Host:', process.env.SMTP_HOST);
console.log('Port:', process.env.SMTP_PORT);
console.log('Secure:', process.env.SMTP_SECURE);
console.log('User:', process.env.EMAIL_USER);
console.log('Pass:', process.env.EMAIL_PASS ? '*** (Length: ' + process.env.EMAIL_PASS.length + ')' : 'undefined');

async function testGmail() {
  const configs = [
    // Config 1: Port 587, STARTTLS
    {
      name: 'Port 587 (STARTTLS)',
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      family: 4,
      connectionTimeout: 10000,
      debug: true,
      logger: true,
    },
    // Config 2: Port 465, SSL/TLS
    {
      name: 'Port 465 (SSL/TLS)',
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      family: 4,
      connectionTimeout: 10000,
      debug: true,
      logger: true,
    }
  ];

  for (const config of configs) {
    console.log(`\nTesting: ${config.name}...`);
    try {
      const transporter = nodemailer.createTransport(config);
      console.log('Verifying connection...');
      await transporter.verify();
      console.log(`✅ Success for ${config.name}! Connection verified.`);
      
      // Attempt to send a test email
      console.log('Sending test email...');
      const info = await transporter.sendMail({
        from: `"${process.env.EMAIL_FROM_NAME || 'ProManage Admin'}" <${process.env.EMAIL_USER}>`,
        to: process.env.EMAIL_USER, // send to self
        subject: 'ProManage - SMTP Test Email',
        text: 'This is a test email from ProManage diagnostics.',
      });
      console.log('✅ Email sent successfully:', info.messageId);
      return; // Stop if we find a working one
    } catch (err) {
      console.error(`❌ Failed for ${config.name}:`, err.message);
    }
  }
}

testGmail();
