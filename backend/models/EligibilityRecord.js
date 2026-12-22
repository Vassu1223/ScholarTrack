/**
 * ==========================================================================
 * EligibilityRecord Model
 * Persists deterministic eligibility check history for logged-in users.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const eligibilityRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    scholarshipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scholarship',
      default: null
    },
    studentSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    summary: {
      totalChecked: { type: Number, default: 0 },
      eligibleCount: { type: Number, default: 0 },
      needsVerificationCount: { type: Number, default: 0 },
      notEligibleCount: { type: Number, default: 0 }
    },
    singleResult: {
      status: { type: String, enum: ['Eligible', 'Not Eligible', 'Needs Verification', ''], default: '' },
      matchedCriteria: { type: [String], default: [] },
      unmatchedCriteria: { type: [String], default: [] },
      missingInfo: { type: [String], default: [] }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('EligibilityRecord', eligibilityRecordSchema);
