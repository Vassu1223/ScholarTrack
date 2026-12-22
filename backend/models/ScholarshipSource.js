/**
 * ==========================================================================
 * ScholarshipSource Model
 * Central data-source management registry covering Central Government,
 * all 28 Indian States, all 8 Union Territories, and Private/CSR providers.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const scholarshipSourceSchema = new mongoose.Schema(
  {
    stateOrRegion: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    regionType: {
      type: String,
      enum: ['Central', 'State', 'Union Territory', 'Private / Foundation'],
      required: true,
      index: true
    },
    portalName: {
      type: String,
      required: true,
      trim: true
    },
    officialPortalUrl: {
      type: String,
      required: true,
      trim: true
    },
    apiEndpoint: {
      type: String,
      default: '', // Empty when no official public API is provided
      trim: true
    },
    dataSourceType: {
      type: String,
      enum: ['Official Public API', 'Official Portal (Manual Maintenance)', 'National Scholarship Portal (NSP)', 'State Portal + NSP'],
      default: 'Official Portal (Manual Maintenance)'
    },
    integrationStatus: {
      type: String,
      enum: ['API Connected', 'Manually Updated', 'Verification Pending', 'Source Unavailable'],
      default: 'Manually Updated',
      index: true
    },
    lastSuccessfulUpdate: {
      type: Date,
      default: null
    },
    lastVerificationDate: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: ''
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ScholarshipSource', scholarshipSourceSchema);
