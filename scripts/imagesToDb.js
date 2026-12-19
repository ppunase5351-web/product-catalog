// Moves the existing product images from public/images/products into MongoDB (GridFS)
// and updates each product's imageUrl to its new /api/images/<id> address.
// Works on whichever database MONGO_URI points to (local or Atlas).
// Safe to run again: products already moved are skipped.
// Usage: npm run images-to-db
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { saveImage } = require('../routes/images');

const IMAGE_DIR = path.join(__dirname, '..', 'public', 'images', 'products');
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

async function imagesToDb() {
  await mongoose.connect(process.env.MONGO_URI);

  const files = fs.readdirSync(IMAGE_DIR).filter(f => TYPES[path.extname(f).toLowerCase()]);
  let moved = 0;

  for (const file of files) {
    const localUrl = `/images/products/${file}`;          // what products have now
    const count = await Product.countDocuments({ imageUrl: localUrl });
    if (count === 0) continue;                             // no product uses it (or already moved)

    const buffer = fs.readFileSync(path.join(IMAGE_DIR, file));
    const id = await saveImage(buffer, file, TYPES[path.extname(file).toLowerCase()]);
    const newUrl = `/api/images/${id}`;

    await Product.updateMany({ imageUrl: localUrl }, { imageUrl: newUrl });
    console.log(`${file} → ${newUrl} (${count} product${count === 1 ? '' : 's'})`);
    moved++;
  }

  console.log(moved ? `Moved ${moved} images into MongoDB` : 'Nothing to move: images are already in MongoDB');
  await mongoose.disconnect();
}

imagesToDb().catch(err => {
  console.error(err.message);
  process.exit(1);
});
