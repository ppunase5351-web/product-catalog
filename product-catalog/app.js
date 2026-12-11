// Load environment variables from .env
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');

const app = express();

// Middleware: lets Express read JSON and form data from requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api/products', require('./routes/products'));
// Test route to confirm the server works
app.get('/', (req, res) => {
  res.send('Product Catalog API is running');
});

// Connect to MongoDB, then start the server
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(process.env.PORT, () => {
      console.log(`Server running on http://localhost:${process.env.PORT}`);
    });
  })
  .catch(err => console.error('MongoDB connection error:', err));

module.exports = app; // exported so unit tests can use it later