const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

const areaController = require('../controllers/areaController');
const { protect, optionalAuth } = require('../middleware/auth');

// Configure multer for file uploads (stores temp files in uploads/)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, `upload_${Date.now()}_${file.originalname}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['text/csv', 'application/json', 'application/vnd.ms-excel'];
  if (allowed.includes(file.mimetype) ||
      file.originalname.endsWith('.csv') ||
      file.originalname.endsWith('.json')) {
    cb(null, true);
  } else {
    cb(new Error('Only CSV and JSON files allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// === Public Routes ===
router.get('/', optionalAuth, areaController.getAreas);
router.get('/stats/cities', areaController.getCityStats);
router.get('/predict', areaController.predict);

// === Area CRUD ===
router.get('/:id', areaController.getArea);
router.post('/', protect, areaController.createArea);
router.put('/:id', protect, areaController.updateArea);
router.delete('/:id', protect, areaController.deleteArea);

// === Upload ===
router.post('/upload/file', protect, upload.single('file'), areaController.upload);

// === Compare ===
router.post('/compare/multi', areaController.compareAreas);

// === Batch prediction refresh ===
router.post('/predict/refresh', protect, areaController.refreshPredictions);

module.exports = router;
