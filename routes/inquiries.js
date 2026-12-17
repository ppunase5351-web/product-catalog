const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const Inquiry = require('../models/Inquiry');
const Product = require('../models/Product');
const { isAdmin } = require('../middleware/auth');

// Validation rules for the inquiry form
const inquiryRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 50 }).withMessage('Name must be 50 characters or less'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email'),
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 10, max: 1000 }).withMessage('Message must be 10 to 1000 characters'),
   body('product')
    .optional({ values: 'falsy' })        // empty or missing is OK
    .isMongoId().withMessage('Invalid product')
];

// SEND INQUIRY – POST /api/inquiries (anyone)
router.post('/', inquiryRules, async (req, res) => {
  // 1. Check the validation results
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map(e => ({ field: e.path, message: e.msg }));
    return res.status(400).json({ errors });
  }

  try {
       const { name, email, message } = req.body;
    const product = req.body.product || undefined;   // "" becomes no product

    // If a product was chosen, make sure it exists
    if (product) {
      const exists = await Product.exists({ _id: product });
      if (!exists) {
        return res.status(404).json({ error: 'Product not found' });
      }
    }

    const inquiry = await Inquiry.create({
      name,
      email,
      message,
      product,
      user: req.user ? req.user._id : undefined
    });

    res.status(201).json({ message: 'Inquiry sent. We will contact you soon.', inquiry });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// LIST INQUIRIES – GET /api/inquiries (admin only)
router.get('/', isAdmin, async (req, res) => {
  try {
    const inquiries = await Inquiry.find()
      .populate('product', 'name price category')   // only these product fields
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(inquiries);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE INQUIRY – DELETE /api/inquiries/:id (admin only)
router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found' });
    res.json({ message: 'Inquiry deleted' });
  } catch (err) {
    res.status(400).json({ error: 'Invalid inquiry ID' });
  }
});

module.exports = router;