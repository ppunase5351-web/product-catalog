// Adds sample products so the catalog has data for the demo.
// Usage: npm run seed            (only adds if there are no products)
//        npm run seed -- --reset (deletes all products first)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Product = require('../models/Product');

const products = [
  { name: 'Wireless Mouse', category: 'Electronics', price: 24.99, stock: 15, description: 'Bluetooth mouse with silent clicks and a 12-month battery.' },
  { name: 'Noise-Cancelling Headphones', category: 'Electronics', price: 129.0, stock: 6, description: 'Over-ear headphones with 30 hours of battery life.' },
  { name: 'USB-C Charger 65W', category: 'Electronics', price: 39.5, stock: 0, description: 'Fast charger for laptops and phones.' },
  { name: 'Cotton T-Shirt', category: 'Clothing', price: 14.99, stock: 40, description: '100% cotton, available in five colors.' },
  { name: 'Rain Jacket', category: 'Clothing', price: 79.0, stock: 8, description: 'Lightweight, waterproof and packable.' },
  { name: 'Ceramic Plant Pot', category: 'Home & Garden', price: 18.0, stock: 22, description: 'Medium pot with drainage hole and saucer.' },
  { name: 'LED Desk Lamp', category: 'Home & Garden', price: 32.0, stock: 12, description: 'Dimmable lamp with three color temperatures.' },
  { name: 'Yoga Mat', category: 'Sports', price: 25.0, stock: 18, description: 'Non-slip 6 mm mat with carrying strap.' },
  { name: 'Adjustable Dumbbells', category: 'Sports', price: 249.0, stock: 3, description: 'Pair of dumbbells, 5 to 50 lb each.' },
  { name: 'JavaScript: The Good Parts', category: 'Books', price: 29.99, stock: 9, description: 'A classic guide to writing better JavaScript.' },
  { name: 'Mystery Novel Box Set', category: 'Books', price: 45.0, stock: 0, description: 'Three best-selling mystery novels.' },
  { name: 'Building Blocks Set', category: 'Toys', price: 49.99, stock: 14, description: '500-piece creative building set for ages 6+.' }
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes('--reset')) {
    await Product.deleteMany({});
    console.log('Deleted all products');
  }

  const count = await Product.countDocuments();
  if (count > 0) {
    console.log(`There are already ${count} products. Use "npm run seed -- --reset" to replace them.`);
  } else {
    await Product.insertMany(products);
    console.log(`Added ${products.length} sample products`);
  }

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error(err.message);
  process.exit(1);
});
