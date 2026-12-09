const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const officeparser = require('officeparser');

// @desc    Upload and extract text from file (PDF, PPTX, DOCX, TXT)
// @route   POST /api/files/upload
// @access  Private
exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const file = req.file;
    const filePath = file.path;
    const fileExtension = path.extname(file.originalname).toLowerCase();

    let extractedText = '';

    try {
      // Extract text based on file type
      switch (fileExtension) {
        case '.txt':
          extractedText = await fs.readFile(filePath, 'utf8');
          break;

        case '.pdf':
          const pdfBuffer = await fs.readFile(filePath);
          const pdfData = await pdfParse(pdfBuffer);
          extractedText = pdfData.text;
          break;

        case '.pptx':
        case '.ppt':
        case '.docx':
        case '.doc':
          extractedText = await officeparser.parseOfficeAsync(filePath);
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Unsupported file type. Please upload PDF, PPTX, DOCX, or TXT files.',
          });
      }

      // Clean up the uploaded file
      await fs.unlink(filePath);

      // Clean and validate extracted text
      extractedText = extractedText.trim();

      if (!extractedText || extractedText.length < 30) {
        return res.status(400).json({
          success: false,
          message: 'Could not extract enough text from the file. Please ensure the file contains readable text.',
        });
      }

      // Limit text length to prevent overload
      const maxLength = 50000;
      if (extractedText.length > maxLength) {
        extractedText = extractedText.substring(0, maxLength);
      }

      res.status(200).json({
        success: true,
        data: {
          text: extractedText,
          fileName: file.originalname,
          fileSize: file.size,
          fileType: fileExtension,
          textLength: extractedText.length,
        },
      });
    } catch (extractError) {
      // Clean up file on error
      try {
        await fs.unlink(filePath);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }

      throw extractError;
    }
  } catch (error) {
    console.error('File Upload Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process file',
    });
  }
};

// @desc    Health check for file upload service
// @route   GET /api/files/health
// @access  Public
exports.healthCheck = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'File upload service is running',
    supportedFormats: ['.txt', '.pdf', '.pptx', '.ppt', '.docx', '.doc'],
  });
};
