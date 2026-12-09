const StudySession = require('../models/StudySession');

// @desc    Create study session
// @route   POST /api/study-sessions
// @access  Private
exports.createSession = async (req, res, next) => {
  try {
    const { title, textLength, result } = req.body;

    const session = await StudySession.create({
      user: req.user.id,
      title,
      textLength,
      result,
    });

    res.status(201).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all study sessions for user
// @route   GET /api/study-sessions
// @access  Private
exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await StudySession.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single study session
// @route   GET /api/study-sessions/:id
// @access  Private
exports.getSession = async (req, res, next) => {
  try {
    const session = await StudySession.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    // Make sure user owns session
    if (session.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this session',
      });
    }

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete study session
// @route   DELETE /api/study-sessions/:id
// @access  Private
exports.deleteSession = async (req, res, next) => {
  try {
    const session = await StudySession.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found',
      });
    }

    // Make sure user owns session
    if (session.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to delete this session',
      });
    }

    await session.remove();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
