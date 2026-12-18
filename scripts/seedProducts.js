// Adds demo data from the data/ folder: 30 products, a demo user and 6 inquiries
// (2 of them sent by the demo user, so its dashboard has data).
// Usage: npm run seed            (only adds products if there are none)
//        npm run seed -- --reset (deletes products and inquiries first)
// Your admin account and other users are never deleted.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Inquiry = require('../models/Inquiry');
const User = require('../models/User');
const products = require('../data/products.json');
const inquiries = require('../data/inquiries.json');

const demoUser = { name: 'Demo User', email: 'user@catalog.com', password: 'User12345' };

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes('--reset')) {
    await Product.deleteMany({});
    await Inquiry.deleteMany({});
    console.log('Deleted all products and inquiries');
  }

  // 1. Products
  const count = await Product.countDocuments();
  if (count > 0) {
    console.log(`There are already ${count} products. Use "npm run seed -- --reset" to replace them.`);
  } else {
    await Product.create(products);   // create() runs the schema validation and timestamps
    console.log(`Added ${products.length} products`);
  }

  // 2. Demo (regular) user, only if missing
  if (!(await User.exists({ email: demoUser.email }))) {
    await User.create(demoUser);       // password is hashed by the pre('save') hook
    console.log(`Added demo user: ${demoUser.email} / ${demoUser.password}`);
  }

  // 3. Inquiries, linked to products by name and to users by email
  if ((await Inquiry.countDocuments()) === 0) {
    for (const i of inquiries) {
      const product = i.product ? await Product.findOne({ name: i.product }) : null;
      const user = await User.findOne({ email: i.email });
      await Inquiry.create({
        ...i,
        product: product ? product._id : undefined,
        user: user ? user._id : undefined
      });
    }
    console.log(`Added ${inquiries.length} inquiries`);
  }

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error(err.message);
  process.exit(1);
});
