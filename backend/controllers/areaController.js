const areaService = require('../services/areaService');
const uploadService = require('../services/uploadService');
const logger = require('../utils/logger');

/**
 * GET /api/areas
 * Returns all active areas with optional filters.
 * Query: city, category, minScore
 */
const getAreas = async (req, res) => {
  const { city, category, minScore } = req.query;
  const areas = await areaService.getAllAreas({ city, category, minScore });

  res.status(200).json({
    success: true,
    count: areas.length,
    data: areas,
  });
};

/**
 * GET /api/area/:id
 * Returns detailed info for a single area.
 */
const getArea = async (req, res) => {
  const area = await areaService.getAreaById(req.params.id);

  res.status(200).json({
    success: true,
    data: area,
  });
};

/**
 * POST /api/areas
 * Creates a new area and runs ML prediction.
 */
const createArea = async (req, res) => {
  const area = await areaService.createArea(req.body);

  res.status(201).json({
    success: true,
    message: 'Area created and prediction generated',
    data: area,
  });
};

/**
 * PUT /api/area/:id
 * Updates an existing area.
 */
const updateArea = async (req, res) => {
  const area = await areaService.getAreaById(req.params.id);

  Object.assign(area, req.body);
  await area.save();

  res.status(200).json({
    success: true,
    data: area,
  });
};

/**
 * DELETE /api/area/:id
 * Soft-deletes an area (sets is_active = false).
 */
const deleteArea = async (req, res) => {
  const area = await areaService.getAreaById(req.params.id);
  area.is_active = false;
  await area.save();

  res.status(200).json({
    success: true,
    message: 'Area deactivated',
  });
};

/**
 * GET /api/predict
 * Runs ML prediction for given feature query params.
 * Query: price_trend, rental_yield, infrastructure_score, demand_score, listing_density
 */
const predict = async (req, res) => {
  const features = {
    price_trend: parseFloat(req.query.price_trend),
    rental_yield: parseFloat(req.query.rental_yield),
    infrastructure_score: parseFloat(req.query.infrastructure_score),
    demand_score: parseFloat(req.query.demand_score),
    listing_density: parseFloat(req.query.listing_density),
  };

  // Validate all features present
  const invalid = Object.entries(features).filter(([, v]) => isNaN(v));
  if (invalid.length > 0) {
    return res.status(400).json({
      success: false,
      error: `Missing or invalid features: ${invalid.map(([k]) => k).join(', ')}`,
    });
  }

  const prediction = await areaService.getPredictionFromML(features);

  res.status(200).json({
    success: true,
    data: prediction,
  });
};

/**
 * POST /api/upload
 * Handles CSV or JSON file upload and bulk area creation.
 */
const upload = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  const fileExt = req.file.originalname.split('.').pop().toLowerCase();
  let parsed;

  if (fileExt === 'csv') {
    parsed = await uploadService.parseCSV(req.file.path);
  } else if (fileExt === 'json') {
    parsed = uploadService.parseJSON(req.file.path);
  } else {
    return res.status(400).json({
      success: false,
      error: 'Only CSV and JSON files are supported',
    });
  }

  const { data, errors } = parsed;

  if (data.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No valid rows found in file',
      parse_errors: errors,
    });
  }

  const results = await areaService.bulkCreateAreas(data);
  logger.info(`Upload complete: ${results.created} created, ${results.failed} failed`);

  res.status(201).json({
    success: true,
    message: `Uploaded ${results.created} areas successfully`,
    data: results,
    parse_errors: errors,
  });
};

/**
 * POST /api/compare
 * Compares 2-3 areas side by side.
 * Body: { ids: ['id1', 'id2', 'id3'] }
 */
const compareAreas = async (req, res) => {
  const areas = await areaService.compareAreas(req.body.ids);

  res.status(200).json({
    success: true,
    data: areas,
  });
};

/**
 * GET /api/stats/cities
 * Returns aggregated stats per city.
 */
const getCityStats = async (req, res) => {
  const stats = await areaService.getCityStats();

  res.status(200).json({
    success: true,
    data: stats,
  });
};

/**
 * POST /api/predict/refresh
 * Re-runs ML predictions for all areas.
 */
const refreshPredictions = async (req, res) => {
  const result = await areaService.refreshAllPredictions();

  res.status(200).json({
    success: true,
    message: `Updated predictions for ${result.updated}/${result.total} areas`,
    data: result,
  });
};

module.exports = {
  getAreas,
  getArea,
  createArea,
  updateArea,
  deleteArea,
  predict,
  upload,
  compareAreas,
  getCityStats,
  refreshPredictions,
};
