const axios = require('axios');
const Area = require('../models/Area');
const logger = require('../utils/logger');

/**
 * Generates rule-based AI explanation for an area's growth score.
 * Falls back to this when LLM is unavailable.
 */
const generateExplanation = (area) => {
  const reasons = [];

  if (area.price_trend >= 8)
    reasons.push('strong upward price momentum');
  else if (area.price_trend >= 6)
    reasons.push('moderate price appreciation trend');
  else
    reasons.push('stable or low price growth');

  if (area.infrastructure_score >= 8.5)
    reasons.push('world-class infrastructure development including metro connectivity');
  else if (area.infrastructure_score >= 7)
    reasons.push('good infrastructure with planned improvements');
  else
    reasons.push('developing infrastructure');

  if (area.demand_score >= 8.5)
    reasons.push('extremely high buyer and renter demand');
  else if (area.demand_score >= 7)
    reasons.push('solid market demand from end-users and investors');

  if (area.rental_yield >= 6.5)
    reasons.push(`attractive rental yield of ~${area.rental_yield.toFixed(1)}%`);

  if (area.listing_density <= 5)
    reasons.push('limited supply of available listings creating scarcity premium');
  else if (area.listing_density >= 8)
    reasons.push('high listing volume indicating active market');

  const score = area.growth_score;
  let opener = '';
  if (score >= 70) opener = 'High growth predicted due to ';
  else if (score >= 45) opener = 'Moderate growth expected driven by ';
  else opener = 'Conservative growth outlook based on ';

  return opener + reasons.join(', ') + '.';
};

/**
 * Generates synthetic price history for visualization.
 */
const generatePriceHistory = (priceTrend) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let baseIndex = 100;
  const monthlyGrowth = (priceTrend / 100) * (1 + Math.random() * 0.3);

  return months.map((month) => {
    const noise = 1 + (Math.random() - 0.48) * 0.02;
    baseIndex = baseIndex * (1 + monthlyGrowth) * noise;
    return { month, price_index: parseFloat(baseIndex.toFixed(2)) };
  });
};

/**
 * Calls the FastAPI ML service to get growth prediction.
 * Falls back to rule-based scoring if ML service is unavailable.
 */
const getPredictionFromML = async (features) => {
  try {
    const mlUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    const response = await axios.post(`${mlUrl}/predict`, features, {
      timeout: 5000,
    });
    return response.data;
  } catch (error) {
    logger.warn(`ML service unavailable, using fallback: ${error.message}`);
    // Rule-based fallback scoring
    const {
      price_trend,
      rental_yield,
      infrastructure_score,
      demand_score,
      listing_density,
    } = features;

    const weights = {
      price_trend: 0.25,
      rental_yield: 0.15,
      infrastructure_score: 0.25,
      demand_score: 0.25,
      listing_density: 0.10,
    };

    const normalized_listing = 10 - listing_density; // Lower density = scarcer = higher value
    const raw =
      price_trend * weights.price_trend +
      rental_yield * weights.rental_yield +
      infrastructure_score * weights.infrastructure_score +
      demand_score * weights.demand_score +
      normalized_listing * weights.listing_density;

    const growth_score = parseFloat(((raw / 10) * 100).toFixed(1));
    const category =
      growth_score >= 70 ? 'High' : growth_score >= 45 ? 'Medium' : 'Low';

    return { growth_score, category };
  }
};

/**
 * Fetches all active areas, optionally filtered by city.
 */
const getAllAreas = async (filters = {}) => {
  const query = { is_active: true };
  if (filters.city) query.city = new RegExp(filters.city, 'i');
  if (filters.category) query.category = filters.category;
  if (filters.minScore) query.growth_score = { $gte: Number(filters.minScore) };

  return Area.find(query).sort({ growth_score: -1 }).lean();
};

/**
 * Fetches single area by ID with full details.
 */
const getAreaById = async (id) => {
  const area = await Area.findById(id);
  if (!area) throw new Error('Area not found');
  return area;
};

/**
 * Creates a new area and runs ML prediction on it.
 */
const createArea = async (areaData) => {
  const features = {
    price_trend: areaData.price_trend,
    rental_yield: areaData.rental_yield,
    infrastructure_score: areaData.infrastructure_score,
    demand_score: areaData.demand_score,
    listing_density: areaData.listing_density,
  };

  // Get ML prediction
  const prediction = await getPredictionFromML(features);

  const area = new Area({
    ...areaData,
    growth_score: prediction.growth_score,
    category: prediction.category,
    price_history: generatePriceHistory(areaData.price_trend),
  });

  // Generate AI explanation after setting growth_score
  area.ai_explanation = generateExplanation(area);

  await area.save();
  return area;
};

/**
 * Bulk creates areas from CSV upload data.
 */
const bulkCreateAreas = async (areasData) => {
  const results = { created: 0, failed: 0, errors: [] };

  for (const areaData of areasData) {
    try {
      await createArea(areaData);
      results.created++;
    } catch (error) {
      results.failed++;
      results.errors.push({ area: areaData.name, error: error.message });
    }
  }

  return results;
};

/**
 * Re-runs ML prediction for all areas (batch refresh).
 */
const refreshAllPredictions = async () => {
  const areas = await Area.find({ is_active: true });
  let updated = 0;

  for (const area of areas) {
    try {
      const prediction = await getPredictionFromML({
        price_trend: area.price_trend,
        rental_yield: area.rental_yield,
        infrastructure_score: area.infrastructure_score,
        demand_score: area.demand_score,
        listing_density: area.listing_density,
      });

      area.growth_score = prediction.growth_score;
      area.category = prediction.category;
      area.ai_explanation = generateExplanation(area);
      await area.save();
      updated++;
    } catch (err) {
      logger.error(`Failed to update area ${area.name}: ${err.message}`);
    }
  }

  return { updated, total: areas.length };
};

/**
 * Compares multiple areas side by side.
 */
const compareAreas = async (ids) => {
  if (!ids || ids.length < 2 || ids.length > 3) {
    throw new Error('Please provide 2-3 area IDs for comparison');
  }
  return Area.find({ _id: { $in: ids } }).lean();
};

/**
 * Gets city-level analytics summary.
 */
const getCityStats = async () => {
  return Area.aggregate([
    { $match: { is_active: true } },
    {
      $group: {
        _id: '$city',
        avgGrowthScore: { $avg: '$growth_score' },
        avgPriceTrend: { $avg: '$price_trend' },
        avgRentalYield: { $avg: '$rental_yield' },
        highGrowthCount: { $sum: { $cond: [{ $eq: ['$category', 'High'] }, 1, 0] } },
        totalAreas: { $sum: 1 },
      },
    },
    { $sort: { avgGrowthScore: -1 } },
  ]);
};

module.exports = {
  getAllAreas,
  getAreaById,
  createArea,
  bulkCreateAreas,
  refreshAllPredictions,
  compareAreas,
  getCityStats,
  getPredictionFromML,
  generateExplanation,
};
