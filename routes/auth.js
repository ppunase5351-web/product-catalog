const express = require('express');
const passport = require('passport');
const router = express.Router();
const User = require('../models/User');
const Inquiry = require('../models/Inquiry');

// SIGNUP – POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;   // role is NOT taken from the body

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    const existing = await User.findOne({ email: (email || '').toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Email is already registered' }); // 409 = Conflict
    }

    const user = await User.create({ name, email, password }); // always role "user"

    // Link inquiries this person sent earlier as a guest with the same email,
    // so they also appear on the new user's "My Inquiries" dashboard
    await Inquiry.updateMany(
      { email: user.email, user: { $exists: false } },
      { $set: { user: user._id } }
    );

    // Log the new user in right away
    req.login(user, err => {
      if (err) return res.status(500).json({ error: 'Login after signup failed' });
      res.status(201).json({ message: 'Signup successful', user });
    });
  } catch (err) {
    res.status(400).json({ error: err.message });  // validation errors
  }
});

// LOGIN – POST /api/auth/login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ error: info.message }); // 401 = Unauthorized

    req.login(user, err => {
      if (err) return next(err);

      if (req.body.remember) {
        req.session.cookie.maxAge = 1000 * 60 * 60 * 24 * 30; // 30 days
      } else {
        req.session.cookie.expires = false;  // deleted when the browser closes
      }

      res.json({ message: 'Login successful', user });
    });
  })(req, res, next);
});

// LOGOUT – POST /api/auth/logout
router.post('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('catalog.sid');            // remove the cookie from the browser
      res.json({ message: 'Logged out' });
    });
  });
});

// CURRENT USER – GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json({ user: req.user });
});

module.exports = router;
