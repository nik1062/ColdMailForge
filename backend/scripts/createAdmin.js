/**
 * Script to create an admin user
 * Run: node backend/scripts/createAdmin.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@mailforge.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';
const ADMIN_NAME = process.env.ADMIN_NAME || 'MailForge Admin';

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    let admin = await User.findOne({ email: ADMIN_EMAIL });
    if (admin) {
      admin.isAdmin = true;
      admin.isVerified = true;
      await admin.save();
      console.log(`Existing user ${ADMIN_EMAIL} promoted to admin`);
    } else {
      admin = await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        isAdmin: true,
        isVerified: true,
        credits: 9999,
        plan: 'premium'
      });
      console.log(`Admin user created: ${ADMIN_EMAIL}`);
    }

    console.log('\nAdmin Credentials:');
    console.log('  Email:', ADMIN_EMAIL);
    console.log('  Password:', ADMIN_PASSWORD);
    console.log('\nAdmin Panel: http://localhost:5173/admin\n');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    mongoose.disconnect();
  }
}

createAdmin();
