// Load environment variables from .env
require('dotenv').config({ quiet: true });

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const connectMongo = require('connect-mongo');
const MongoStore = connectMongo.MongoStore || connectMongo;  // works with v5 and v6
const passport = require('passport');
require('./config/passport');   // load our Passport setup

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Needed on Render: HTTPS is handled by a proxy in front of the app
app.set('trust proxy', 1);

// SSL: in production, send any plain-HTTP request to the HTTPS address
if (isProduction) {
  app.use((req, res, next) => {
    if (req.secure) return next();
    res.redirect(301, 'https://' + req.headers.host + req.originalUrl);
  });
}

// Middleware: lets Express read JSON and form data from requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve front-end files; "extensions" lets /login open login.html
app.use(express.static('public', { extensions: ['html'] }));

// Sessions + cookies (sessions are stored in MongoDB)
const sessionStore = MongoStore.create({ mongoUrl: process.env.MONGO_URI });
app.locals.sessionStore = sessionStore;   // so tests can close it

app.use(session({
  name: 'catalog.sid',                       // cookie name
  secret: process.env.SESSION_SECRET,        // signs the cookie
  resave: false,                             // don't re-save unchanged sessions
  saveUninitialized: false,                  // no cookie until someone logs in
  store: sessionStore,
  cookie: {
    httpOnly: true,                          // JavaScript in the page can't read it
    sameSite: 'lax',                         // blocks most cross-site request attacks
    secure: isProduction,                    // HTTPS-only when deployed
    maxAge: 1000 * 60 * 60 * 24              // 1 day
  }
}));

// Passport uses the session
app.use(passport.initialize());
app.use(passport.session());

// API routes
app.use('/api/products', require('./routes/products'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/images', require('./routes/images'));

// Unknown API route
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Last-resort error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// Start the server only when run directly (node app.js),
// not when a test file imports the app
if (require.main === module) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => {
      console.log('Connected to MongoDB');
      const port = process.env.PORT || 5000;
      app.listen(port, () => {
        console.log(`Server running on http://localhost:${port}`);
      });
    })
    .catch(err => console.error('MongoDB connection error:', err));
}

module.exports = app; // exported so unit tests can use it
