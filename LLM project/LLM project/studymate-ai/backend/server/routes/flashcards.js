const express = require('express');
const router = express.Router();
const {
  createFlashcard,
  getFlashcards,
  deleteFlashcard,
} = require('../controllers/flashcardController');
const { protect } = require('../middleware/auth');

// Routes
router.route('/').post(protect, createFlashcard).get(protect, getFlashcards);

router.route('/:id').delete(protect, deleteFlashcard);

module.exports = router;
