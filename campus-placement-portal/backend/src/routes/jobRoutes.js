const express = require('express');
const router = express.Router();
const { createJob, getJobs, getJobById, updateJob, deleteJob } = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getJobs)
  .post(authorize('recruiter', 'admin'), createJob);

router.route('/:id')
  .get(getJobById)
  .put(authorize('recruiter', 'admin'), updateJob)
  .delete(authorize('recruiter', 'admin'), deleteJob);

module.exports = router;
