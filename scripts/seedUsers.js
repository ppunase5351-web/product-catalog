// Adds demo users only. Products, inquiries and the admin are not touched.
// Usage: npm run seed:users            (adds users that don't exist yet)
//        npm run seed:users -- --reset (deletes these demo users first, then adds them again)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('../models/User');

const users = [
  { name: 'Demo User', email: 'user@catalog.com', password: 'User12345' },
  { name: 'Jane Doe', email: 'jane@example.com', password: 'Jane12345' },
  { name: 'Ravi Kumar', email: 'ravi@example.com', password: 'Ravi12345' }
];

async function seedUsers() {
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes('--reset')) {
    const emails = users.map(u => u.email);
    const result = await User.deleteMany({ email: { $in: emails }, role: 'user' });
    console.log(`Deleted ${result.deletedCount} demo users`);
  }

  for (const u of users) {
    if (await User.exists({ email: u.email })) {
      console.log(`Already exists: ${u.email}`);
    } else {
      await User.create(u);   // the pre('save') hook hashes the password
      console.log(`Added: ${u.email} / ${u.password}`);
    }
  }

  await mongoose.disconnect();
}

seedUsers().catch(err => {
  console.error(err.message);
  process.exit(1);
});