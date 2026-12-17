// Must be logged in
function isAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();      // continue to the route
  return res.status(401).json({ error: 'Please log in first' });
}

// Must be logged in AND be an admin
function isAdmin(req, res, next) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Please log in first' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only' });
  }
  return next();
}

module.exports = { isAuthenticated, isAdmin };