const express = require('express');
const router = express.Router();
const sourceController = require('../controllers/sourceController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// Public state-wise portal & data-source transparency directory
router.get('/', requireDB, sourceController.getSources);

// Admin-only source management & review trigger
router.put('/:id', requireDB, requireAuth, requireAdmin, sourceController.updateSource);
router.post('/review', requireDB, requireAuth, requireAdmin, sourceController.triggerReview);

module.exports = router;
