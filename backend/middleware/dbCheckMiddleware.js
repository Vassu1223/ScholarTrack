/**
 * ==========================================================================
 * Database Availability Guard Middleware
 * Returns truthful HTTP 503 if MongoDB is disconnected instead of hanging
 * or faking success responses.
 * ==========================================================================
 */

const { getDBStatus } = require('../config/db');

function requireDB(req, res, next) {
  const status = getDBStatus();
  if (!status.connected) {
    return res.status(503).json({
      success: false,
      message: 'Database is currently unavailable. Please verify MongoDB connection and try again.',
      dbStatus: status.mode
    });
  }
  next();
}

module.exports = { requireDB };
