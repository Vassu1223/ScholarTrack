/**
 * ==========================================================================
 * Role-Based Access Control (RBAC) Admin Middleware
 * Must be placed AFTER requireAuth.
 * ==========================================================================
 */

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Administrator privileges are required for this action.'
    });
  }
  next();
}

module.exports = { requireAdmin };
