const mongoose = require('mongoose');

// Schema = the shape and rules for every product document
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,               // removes extra spaces
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative']
    },
    imageUrl: {
      type: String,
      default: '/images/placeholder.png'
    }
  },
  { timestamps: true }  // adds createdAt and updatedAt automatically
);

// Virtual field: computed, not stored in the database
productSchema.virtual('inStock').get(function () {
  return this.stock > 0;
});
productSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);