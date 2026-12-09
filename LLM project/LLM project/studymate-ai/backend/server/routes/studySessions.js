const express = require('express');
const router = express.Router();
const {
  createSession,
  getSessions,
  getSession,
  deleteSession,
} = require('../controllers/studySessionController');
const { protect } = require('../middleware/auth');

// Routes
router.route('/').post(protect, createSession).get(protect, getSessions);

router.route('/:id').get(protect, getSession).delete(protect, deleteSession);

module.exports = router;
