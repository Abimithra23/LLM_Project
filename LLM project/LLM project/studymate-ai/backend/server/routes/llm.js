const express = require('express');
const router = express.Router();
const { generate } = require('../controllers/llmController');
const { protect } = require('../middleware/auth');

// Routes
router.post('/generate', protect, generate);

module.exports = router;
