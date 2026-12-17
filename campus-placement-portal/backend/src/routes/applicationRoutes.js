const express = require('express');
const router = express.Router();
const {
  applyToJob, getApplications, updateApplicationStatus, withdrawApplication,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getApplications)
  .post(authorize('student'), applyToJob);

router.put('/:id/status', authorize('recruiter', 'admin'), updateApplicationStatus);
router.delete('/:id', authorize('student', 'admin'), withdrawApplication);

module.exports = router;
