const mongoose = require('mongoose');

/**
 * Area Schema - Core data model for geospatial real estate analytics
 */
const AreaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Area name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    // GeoJSON Point for geospatial queries
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    // Legacy lat/lng fields for convenience
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },

    // === INPUT FEATURES (used by ML model) ===
    price_trend: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      comment: 'YoY price appreciation rate (0-10)',
    },
    rental_yield: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      comment: 'Annual rental yield percentage (0-10)',
    },
    infrastructure_score: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      comment: 'Infrastructure development score (0-10)',
    },
    demand_score: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      comment: 'Buyer/renter demand score (0-10)',
    },
    listing_density: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      comment: 'Number of active listings normalized (0-10)',
    },

    // === ML OUTPUT FIELDS ===
    growth_score: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
      comment: 'ML-predicted growth score (0-100)',
    },
    category: {
      type: String,
      enum: ['Low', 'Medium', 'High', null],
      default: null,
      comment: 'Growth category from ML model',
    },

    // AI-generated explanation for the prediction
    ai_explanation: {
      type: String,
      default: '',
    },

    // Historical price data for trend graph
    price_history: [
      {
        month: String,
        price_index: Number,
      },
    ],

    // Metadata
    data_source: {
      type: String,
      default: 'manual',
      enum: ['manual', 'csv_upload', 'api_scrape'],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Create 2dsphere index for geospatial queries
AreaSchema.index({ location: '2dsphere' });
AreaSchema.index({ city: 1, growth_score: -1 });
AreaSchema.index({ category: 1 });

/**
 * Virtual: human-readable coordinates
 */
AreaSchema.virtual('coordinates').get(function () {
  return { lat: this.lat, lng: this.lng };
});

/**
 * Pre-validate hook: sync location GeoJSON from lat/lng
 * Must run before validation because location.coordinates is required.
 */
AreaSchema.pre('validate', function (next) {
  const hasNumericCoords =
    Number.isFinite(this.lat) && Number.isFinite(this.lng);

  if (hasNumericCoords) {
    this.location = {
      type: 'Point',
      coordinates: [this.lng, this.lat], // GeoJSON: [longitude, latitude]
    };
  }

  next();
});

module.exports = mongoose.model('Area', AreaSchema);
