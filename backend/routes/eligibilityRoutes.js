const express = require('express');
const router = express.Router();
const eligibilityController = require('../controllers/eligibilityController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// Public check allowed (also saves to history automatically if logged in)
router.post('/check', requireDB, optionalAuth, eligibilityController.checkEligibility);

// Protected history route
router.get('/history', requireDB, requireAuth, eligibilityController.getEligibilityHistory);

module.exports = router;
