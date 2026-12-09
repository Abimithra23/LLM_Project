const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { uploadFile, healthCheck } = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Store in uploads folder temporarily
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

// File filter - only allow specific file types
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['.txt', '.pdf', '.pptx', '.ppt', '.docx', '.doc'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only TXT, PDF, PPTX, PPT, DOCX, and DOC files are allowed.'
      ),
      false
    );
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

// Routes
router.post('/upload', protect, upload.single('file'), uploadFile);
router.get('/health', healthCheck);

module.exports = router;
