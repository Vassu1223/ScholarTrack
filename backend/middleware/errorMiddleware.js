/**
 * ==========================================================================
 * Safe Global Error & 404 Middleware
 * Converts Mongoose validation / cast / duplicate key errors into clean JSON.
 * ==========================================================================
 */

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  }
  next();
}

function errorHandler(err, req, res, _next) {
  // Handle duplicate key error (e.g., duplicate email)
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`
    });
  }

  // Handle invalid ObjectId
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format provided.'
    });
  }

  // Handle Mongoose validation error
  if (err && err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors[0] || 'Validation failed.',
      errors
    });
  }

  // Handle malformed JSON body
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.'
    });
  }

  const statusCode = err && err.statusCode ? err.statusCode : 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : err.message || 'An unexpected server error occurred.'
  });
}

module.exports = { notFoundHandler, errorHandler };
