const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { isAdmin } = require('../middleware/auth');
const { deleteImageByUrl } = require('./images');

// Escape special characters so user input is treated as plain text in a regex
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// READ ALL with search, filter, sort and pagination – GET /api/products
router.get('/', async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, inStock, sort, page, limit } = req.query;
    const filter = {};   // starts empty = return everything

    // Search by name (partial match, case-insensitive)
    if (search) {
      filter.name = { $regex: escapeRegex(search), $options: 'i' };
    }

    // Filter by exact category
    if (category) {
      filter.category = category;
    }

    // Filter by price range
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);  // greater than or equal
      if (maxPrice) filter.price.$lte = Number(maxPrice);  // less than or equal
    }

    // Only products with stock
    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    // Sorting options
    const sortOptions = {
      price_asc:  { price: 1 },
      price_desc: { price: -1 },
      name:       { name: 1 },
      newest:     { createdAt: -1 }
    };
    const sortBy = sortOptions[sort] || sortOptions.newest;

    // Pagination
    const pageNum = Math.max(1, parseInt(page) || 1);                // at least page 1
    const perPage = Math.min(50, Math.max(1, parseInt(limit) || 9)); // 1–50, default 9

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortBy)
        .skip((pageNum - 1) * perPage)   // skip earlier pages
        .limit(perPage),                 // take one page
      Product.countDocuments(filter)     // total matches, for page numbers
    ]);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / perPage) || 1
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// List of unique categories – GET /api/products/categories
// MUST be above the "/:id" route
router.get('/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories.sort());
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// READ ONE – GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: 'Invalid product ID' });
  }
});

// CREATE – POST /api/products (admin only)
router.post('/', isAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);              // 201 = Created
  } catch (err) {
    res.status(400).json({ error: err.message }); // validation errors
  }
});

// UPDATE – PUT /api/products/:id (admin only)
router.put('/:id', isAdmin, async (req, res) => {
  try {
    const before = await Product.findById(req.params.id);
    if (!before) return res.status(404).json({ error: 'Product not found' });

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',  // return the updated document
      runValidators: true  // apply schema rules on update too
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // A new image replaced the old one: delete the old image from GridFS
    if (before.imageUrl !== product.imageUrl) await deleteImageByUrl(before.imageUrl);

    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE – DELETE /api/products/:id (admin only)
router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    await deleteImageByUrl(product.imageUrl);   // remove its image from GridFS too
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(400).json({ error: 'Invalid product ID' });
  }
});

module.exports = router;
