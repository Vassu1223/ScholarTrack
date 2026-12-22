const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

router.use(requireDB, requireAuth);
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.get('/dashboard', userController.getDashboardSummary);

module.exports = router;
