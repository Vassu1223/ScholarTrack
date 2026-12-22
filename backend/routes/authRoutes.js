const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// Stricter rate limiter for auth endpoints (skip in automated tests)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' }
});

router.post('/register', requireDB, authLimiter, authController.register);
router.post('/login', requireDB, authLimiter, authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireDB, requireAuth, authController.getMe);

module.exports = router;
