const mongoose = require('mongoose');

const FlashcardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  question: {
    type: String,
    required: true,
    trim: true,
  },
  answer: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for faster queries
FlashcardSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Flashcard', FlashcardSchema);
