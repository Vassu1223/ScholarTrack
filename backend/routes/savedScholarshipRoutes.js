const express = require('express');
const router = express.Router();
const savedController = require('../controllers/savedScholarshipController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

router.use(requireDB, requireAuth);
router.post('/', savedController.saveScholarship);
router.get('/', savedController.getSavedScholarships);
router.delete('/:id', savedController.removeSavedScholarship);

module.exports = router;
