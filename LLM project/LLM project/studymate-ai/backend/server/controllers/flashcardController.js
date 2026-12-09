const Flashcard = require('../models/Flashcard');

// @desc    Create flashcard
// @route   POST /api/flashcards
// @access  Private
exports.createFlashcard = async (req, res, next) => {
  try {
    const { question, answer } = req.body;

    const flashcard = await Flashcard.create({
      user: req.user.id,
      question,
      answer,
    });

    res.status(201).json({
      success: true,
      data: flashcard,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all flashcards for user
// @route   GET /api/flashcards
// @access  Private
exports.getFlashcards = async (req, res, next) => {
  try {
    const flashcards = await Flashcard.find({ user: req.user.id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: flashcards.length,
      data: flashcards,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete flashcard
// @route   DELETE /api/flashcards/:id
// @access  Private
exports.deleteFlashcard = async (req, res, next) => {
  try {
    const flashcard = await Flashcard.findById(req.params.id);

    if (!flashcard) {
      return res.status(404).json({
        success: false,
        message: 'Flashcard not found',
      });
    }

    // Make sure user owns flashcard
    if (flashcard.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to delete this flashcard',
      });
    }

    await flashcard.remove();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
