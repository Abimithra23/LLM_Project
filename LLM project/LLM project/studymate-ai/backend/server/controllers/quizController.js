const QuizResult = require('../models/QuizResult');

// @desc    Save quiz result
// @route   POST /api/quiz-results
// @access  Private
exports.saveQuizResult = async (req, res, next) => {
  try {
    const { score, total, percentage } = req.body;

    const quizResult = await QuizResult.create({
      user: req.user.id,
      score,
      total,
      percentage,
    });

    res.status(201).json({
      success: true,
      data: quizResult,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all quiz results for user
// @route   GET /api/quiz-results
// @access  Private
exports.getQuizResults = async (req, res, next) => {
  try {
    const quizResults = await QuizResult.find({ user: req.user.id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: quizResults.length,
      data: quizResults,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get quiz statistics
// @route   GET /api/quiz-results/stats
// @access  Private
exports.getQuizStats = async (req, res, next) => {
  try {
    const quizResults = await QuizResult.find({ user: req.user.id });

    if (!quizResults.length) {
      return res.status(200).json({
        success: true,
        data: {
          totalQuizzes: 0,
          averageScore: 0,
        },
      });
    }

    const totalQuizzes = quizResults.length;
    const averageScore =
      quizResults.reduce((sum, quiz) => sum + quiz.percentage, 0) / totalQuizzes;

    res.status(200).json({
      success: true,
      data: {
        totalQuizzes,
        averageScore: Math.round(averageScore),
      },
    });
  } catch (error) {
    next(error);
  }
};
