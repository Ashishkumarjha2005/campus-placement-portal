const express = require('express');
const router = express.Router();
const {
  getOverview, getApplicationsByStatus, getPlacementsByBranch, getMonthlyTrend,
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin', 'recruiter'));

router.get('/overview', getOverview);
router.get('/applications-by-status', getApplicationsByStatus);
router.get('/placements-by-branch', authorize('admin'), getPlacementsByBranch);
router.get('/jobs-trend', getMonthlyTrend);

module.exports = router;
