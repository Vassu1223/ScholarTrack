/**
 * ==========================================================================
 * Application Model
 * User-tracked scholarship application process (10 stages).
 *
 * Honesty Rule:
 * - Stages updated manually by students are ALWAYS labeled "User Updated".
 * - "Officially Verified" is reserved strictly for authorized verification.
 * - Never collects external portal passwords, OTPs, or banking PINs.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const APPLICATION_STAGES = [
  'Scholarship Selected',
  'Eligibility Checked',
  'Documents Prepared',
  'Application Started',
  'Applied on Official Portal',
  'Institute Verification',
  'Department Verification',
  'Approved',
  'Rejected',
  'Scholarship Disbursed'
];

const timelineEventSchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: APPLICATION_STAGES,
      required: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    sourceLabel: {
      type: String,
      enum: ['User Updated', 'Officially Verified'],
      default: 'User Updated'
    },
    note: {
      type: String,
      default: '',
      maxlength: 500
    }
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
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
    currentStage: {
      type: String,
      enum: APPLICATION_STAGES,
      default: 'Scholarship Selected'
    },
    statusVerificationLabel: {
      type: String,
      enum: ['User Updated', 'Officially Verified'],
      default: 'User Updated'
    },
    applicationReference: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80
    },
    appliedDate: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000
    },
    nextStep: {
      type: String,
      default: 'Check detailed eligibility requirements and gather required documents.'
    },
    timeline: {
      type: [timelineEventSchema],
      default: []
    }
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, scholarshipId: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);
Application.STAGES = APPLICATION_STAGES;

module.exports = Application;
