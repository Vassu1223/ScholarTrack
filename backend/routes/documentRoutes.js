const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

// Public document guides (merges user status if logged in)
router.get('/', requireDB, optionalAuth, documentController.getDocumentGuides);

// Protected personal document checklist
router.get('/checklist', requireDB, requireAuth, documentController.getMyChecklist);
router.put('/checklist', requireDB, requireAuth, documentController.updateChecklistItem);

module.exports = router;
