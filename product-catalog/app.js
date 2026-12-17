// Load environment variables from .env
require('dotenv').config();
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
require('./config/passport');   // load our Passport setup

const express = require('express');
const mongoose = require('mongoose');

const app = express();

// Middleware: lets Express read JSON and form data from requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Needed later on Render (HTTPS is handled by a proxy in front of the app)
app.set('trust proxy', 1);

// Sessions + cookies
app.use(session({
  name: 'catalog.sid',                       // cookie name
  secret: process.env.SESSION_SECRET,        // signs the cookie
  resave: false,                             // don't re-save unchanged sessions
  saveUninitialized: false,                  // no cookie until someone logs in
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: {
    httpOnly: true,                          // JavaScript in the page can't read it
    sameSite: 'lax',                         // blocks most cross-site request attacks
    secure: process.env.NODE_ENV === 'production', // HTTPS-only when deployed
    maxAge: 1000 * 60 * 60 * 24              // 1 day
  }
}));

// Passport uses the session
app.use(passport.initialize());
app.use(passport.session());

// API routes
app.use('/api/products', require('./routes/products'));
app.use('/api/auth', require('./routes/auth'));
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