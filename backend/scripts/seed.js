require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const areaService = require('../services/areaService');
const connectDB = require('../config/db');
const logger = require('../utils/logger');

const seed = async () => {
  await connectDB();

  const Area = require('../models/Area');
  await Area.deleteMany({});
  logger.info('Cleared existing areas');

  const csvPath = path.join(__dirname, '../../data/sample_data.csv');
  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => {

        const lat = parseFloat(row.lat);
        const lng = parseFloat(row.lng);
        rows.push({
          name: row.name,
          city: row.city,
          lat,
          lng,
          location: {
            type: 'Point',
            coordinates: [lng, lat],
          },
          price_trend: parseFloat(row.price_trend),
          rental_yield: parseFloat(row.rental_yield),
          infrastructure_score: parseFloat(row.infrastructure_score),
          demand_score: parseFloat(row.demand_score),
          listing_density: parseFloat(row.listing_density),
          data_source: 'manual',
        });
      })
      .on('end', resolve)
      .on('error', reject);
  });

  const result = await areaService.bulkCreateAreas(rows);
  logger.info(`Seed complete: ${result.created} areas created, ${result.failed} failed`);
  if (result.failed > 0 && result.errors) {
    result.errors.forEach(e => {
      logger.error(`Failed to create area: ${e.area} - ${e.error}`);
    });
  }

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  logger.error(`Seed failed: ${err.message}`);
  process.exit(1);
});
