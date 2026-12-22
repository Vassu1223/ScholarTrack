const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { optionalAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 100 : 15,
  message: { success: false, message: 'Too many messages sent. Please try again later.' }
});

router.post('/', requireDB, contactLimiter, optionalAuth, contactController.submitContact);

module.exports = router;
