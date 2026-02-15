const mongoose = require('mongoose');

const FeatureSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    iconKey: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      default: 'bg-cyan-50',
      trim: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feature', FeatureSchema);
