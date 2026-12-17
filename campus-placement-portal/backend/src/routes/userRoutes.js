const express = require('express');
const router = express.Router();
const { getUsers, updateProfile, setUserActiveStatus } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('admin'), getUsers);
router.put('/profile', updateProfile);
router.put('/:id/status', authorize('admin'), setUserActiveStatus);

module.exports = router;
