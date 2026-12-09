const mongoose = require('mongoose');

const StudySessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  textLength: {
    type: Number,
    required: true,
  },
  result: {
    notes: String,
    flashcards: [{
      q: String,
      a: String,
    }],
    mcq: [{
      q: String,
      options: [String],
      correct: Number,
    }],
    keywords: [String],
    shortAnswers: [{
      q: String,
      a: String,
    }],
    explain: [{
      topic: String,
      explanation: String,
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
      },
    }],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for faster queries
StudySessionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('StudySession', StudySessionSchema);
