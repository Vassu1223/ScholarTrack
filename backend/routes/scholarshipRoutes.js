const express = require('express');
const router = express.Router();
const scholarshipController = require('../controllers/scholarshipController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// Public routes
router.get('/stats', requireDB, scholarshipController.getStats);
router.get('/', requireDB, optionalAuth, scholarshipController.listScholarships);
router.get('/:id', requireDB, scholarshipController.getScholarshipById);

// Admin-only CRUD routes
router.post('/', requireDB, requireAuth, requireAdmin, scholarshipController.createScholarship);
router.put('/:id', requireDB, requireAuth, requireAdmin, scholarshipController.updateScholarship);
router.delete('/:id', requireDB, requireAuth, requireAdmin, scholarshipController.deleteScholarship);

module.exports = router;
