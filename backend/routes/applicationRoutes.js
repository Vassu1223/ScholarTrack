const express = require('express');
const router = express.Router();
const appController = require('../controllers/applicationController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireDB } = require('../middleware/dbCheckMiddleware');

router.use(requireDB, requireAuth);
router.post('/', appController.createApplication);
router.get('/', appController.getApplications);
router.get('/:id', appController.getApplicationById);
router.put('/:id', appController.updateApplication);
router.delete('/:id', appController.deleteApplication);

module.exports = router;
