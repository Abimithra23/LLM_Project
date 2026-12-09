require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 Created uploads directory');
}

// Connect to database
connectDB();

const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Security middleware
app.use(helmet());

// Enable CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Serve static frontend files
const frontendPath = path.join(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendPath));
console.log('📁 Serving frontend from:', frontendPath);

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api/', limiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/llm', require('./routes/llm'));
app.use('/api/study-sessions', require('./routes/studySessions'));
app.use('/api/flashcards', require('./routes/flashcards'));
app.use('/api/quiz-results', require('./routes/quizResults'));
app.use('/api/files', require('./routes/files'));

// Root API endpoint
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🎓 StudyMate AI API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth (POST /register, POST /login, GET /me)',
      llm: '/api/llm/generate (POST)',
      files: '/api/files/upload (POST)',
      flashcards: '/api/flashcards (GET, POST, PUT, DELETE)',
      quizResults: '/api/quiz-results (GET, POST)',
      studySessions: '/api/study-sessions (GET, POST, PUT, DELETE)',
      health: '/api/health (GET)',
    },
    geminiKeyFormat: process.env.GEMINI_API_KEY 
      ? (process.env.GEMINI_API_KEY.startsWith('AQ') ? 'New format (AQ - header auth)' : 'Old format (AIza - query auth)')
      : 'Not configured',
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    mongodb: require('mongoose').connection.readyState === 1 ? 'Connected' : 'Disconnected',
    geminiKey: process.env.GEMINI_API_KEY ? 'Configured' : 'Missing',
  });
});

// Error handler middleware (must be last)
app.use(errorHandler);

// Serve frontend for all non-API routes (must be after API routes)
app.get('*', (req, res) => {
  // Don't serve frontend for API routes
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found' });
  }
  // Serve login.html for root
  res.sendFile(path.join(__dirname, '..', '..', 'frontend', 'login.html'));
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`❌ Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
