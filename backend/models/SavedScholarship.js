/**
 * ==========================================================================
 * SavedScholarship Model
 * Tracks scholarships bookmarked by each authenticated user.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const savedScholarshipSchema = new mongoose.Schema(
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
      required: true
    },
    notes: {
      type: String,
      default: '',
      maxlength: 500
    }
  },
  { timestamps: true }
);

// Prevent duplicate saves by the same user
savedScholarshipSchema.index({ userId: 1, scholarshipId: 1 }, { unique: true });

module.exports = mongoose.model('SavedScholarship', savedScholarshipSchema);
