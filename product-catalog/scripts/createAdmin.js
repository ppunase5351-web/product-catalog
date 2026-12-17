require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  let user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    user.role = 'admin';                 // promote an existing user
    await user.save();
    console.log(`${email} is now an admin`);
  } else {
    await User.create({ name: 'Admin', email, password, role: 'admin' });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
}

createAdmin().catch(err => {
  console.error(err.message);
  process.exit(1);
});