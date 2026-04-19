const authService = require('../services/authService');

/**
 * Middleware: Verifies JWT from Authorization header.
 * Sets req.user on success.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    req.user = await authService.verifyToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
};

/**
 * Middleware: Role-based access control.
 * Usage: authorize('admin', 'analyst')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        success: false,
        error: `Role '${req.user?.role}' is not authorized`,
      });
    }
    next();
  };
};

// Optional auth - sets req.user if token present, but doesn't block
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) req.user = await authService.verifyToken(token);
  } catch (_) { /* ignore */ }
  next();
};

module.exports = { protect, authorize, optionalAuth };
