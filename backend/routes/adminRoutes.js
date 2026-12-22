const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const scholarshipController = require('../controllers/scholarshipController');
const sourceController = require('../controllers/sourceController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// All /api/admin routes require authenticated admin user
router.use(requireDB, requireAuth, requireAdmin);

router.get('/overview', adminController.getAdminOverview);
router.get('/users', adminController.listUsers);
router.put('/users/:id', adminController.updateUserStatus);
router.get('/messages', adminController.listContactMessages);
router.put('/messages/:id', adminController.updateContactStatus);
router.put('/documents/:id/verify', adminController.verifyUserDocument);

// Convenience mirrors for admin scholarship & source management
router.post('/scholarships', scholarshipController.createScholarship);
router.put('/scholarships/:id', scholarshipController.updateScholarship);
router.delete('/scholarships/:id', scholarshipController.deleteScholarship);
router.put('/sources/:id', sourceController.updateSource);
router.post('/sources/review', sourceController.triggerReview);

module.exports = router;
