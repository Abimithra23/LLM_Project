const express = require('express');
const router = express.Router();
const {
  saveQuizResult,
  getQuizResults,
  getQuizStats,
} = require('../controllers/quizController');
const { protect } = require('../middleware/auth');

// Routes
router.route('/').post(protect, saveQuizResult).get(protect, getQuizResults);

router.route('/stats').get(protect, getQuizStats);

module.exports = router;
