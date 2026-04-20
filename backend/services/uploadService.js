const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const logger = require('../utils/logger');

/**
 * Parses a CSV file and returns an array of area objects.
 * Expected columns: name, city, lat, lng, price_trend, rental_yield,
 *                   infrastructure_score, demand_score, listing_density
 */
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row, index) => {
        try {
          const area = {
            name: row.name?.trim(),
            city: row.city?.trim(),
            lat: parseFloat(row.lat || row.latitude),
            lng: parseFloat(row.lng || row.longitude),
            location: {
              type: 'Point',
              coordinates: [
                parseFloat(row.lng || row.longitude),
                parseFloat(row.lat || row.latitude),
              ],
            },
            price_trend: parseFloat(row.price_trend),
            rental_yield: parseFloat(row.rental_yield),
            infrastructure_score: parseFloat(row.infrastructure_score),
            demand_score: parseFloat(row.demand_score),
            listing_density: parseFloat(row.listing_density),
            data_source: 'csv_upload',
          };

          // Validate required fields
          const requiredFields = ['name', 'city', 'lat', 'lng',
            'price_trend', 'rental_yield', 'infrastructure_score',
            'demand_score', 'listing_density'];

          const stringFields = ['name', 'city'];
          const numericFields = requiredFields.filter((f) => !stringFields.includes(f));

          const missingStringFields = stringFields.filter(
            (f) => area[f] === undefined || area[f] === null || area[f] === ''
          );
          const missingNumericFields = numericFields.filter(
            (f) => area[f] === undefined || area[f] === null || Number.isNaN(area[f])
          );
          const missingFields = [...missingStringFields, ...missingNumericFields];

          if (missingFields.length > 0) {
            errors.push({ row: area.name || 'unknown', missing: missingFields });
            return;
          }

          // Validate range (0-10 for all scores)
          const scoreFields = ['price_trend', 'rental_yield', 'infrastructure_score',
            'demand_score', 'listing_density'];

          const outOfRange = scoreFields.filter(
            (f) => area[f] < 0 || area[f] > 10
          );

          if (outOfRange.length > 0) {
            errors.push({ row: area.name, issue: `Fields out of 0-10 range: ${outOfRange.join(', ')}` });
            return;
          }

          results.push(area);
        } catch (err) {
          errors.push({ row: 'parse error', error: err.message });
        }
      })
      .on('end', () => {
        // Clean up temp file
        try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
        logger.info(`CSV parsed: ${results.length} valid rows, ${errors.length} errors`);
        resolve({ data: results, errors });
      })
      .on('error', (err) => {
        try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
        reject(err);
      });
  });
};

/**
 * Parses a JSON upload (array of area objects).
 */
const parseJSON = (filePath) => {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);

    // Cleanup
    try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }

    if (!Array.isArray(data)) {
      throw new Error('JSON must be an array of area objects');
    }

    return { data, errors: [] };
  } catch (err) {
    throw new Error(`JSON parse failed: ${err.message}`);
  }
};

module.exports = { parseCSV, parseJSON };
