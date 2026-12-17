const express = require('express');
const router = express.Router();
const { scheduleInterview, getInterviews, updateInterview } = require('../controllers/interviewController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getInterviews)
  .post(authorize('recruiter', 'admin'), scheduleInterview);

router.put('/:id', authorize('recruiter', 'admin'), updateInterview);

module.exports = router;
