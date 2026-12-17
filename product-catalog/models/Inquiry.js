const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,   // stores a product's _id
      ref: 'Product',                          // which model it points to
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'                              // optional: set if logged in
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);