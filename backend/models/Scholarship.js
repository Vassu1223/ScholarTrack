/**
 * ==========================================================================
 * Scholarship Model (MongoDB / Mongoose)
 * Comprehensive schema for Central, State (28 States + 8 UTs), Private/CSR,
 * NGO/Foundation, Bank, and University scholarships across India.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const scholarshipSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      unique: true,
      required: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Scholarship name is required'],
      trim: true,
      index: true
    },
    provider: {
      type: String,
      required: [true, 'Scholarship provider is required'],
      trim: true
    },
    providerCategory: {
      type: String,
      enum: [
        'Central Government',
        'State Government',
        'UT Government',
        'NSP Scheme',
        'Private / CSR',
        'NGO / Foundation / Trust',
        'University / College',
        'Bank Education Scholarship'
      ],
      default: 'Central Government',
      index: true
    },
    schemeType: {
      type: String,
      enum: [
        'Merit-Based',
        'Need-Based',
        'Merit-cum-Means',
        'Pre-Matric',
        'Post-Matric',
        'Minority',
        'SC/ST/OBC/EWS Welfare',
        'Girls Special',
        'PwD / Specially-Abled',
        'Technical / Professional',
        'Higher Education / PG',
        'Research / Fellowship',
        'General Welfare'
      ],
      default: 'Merit-cum-Means'
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    // Applicability Scope
    stateApplicability: {
      type: String,
      required: true,
      default: 'All India (National)',
      trim: true,
      index: true
    },
    isAllIndia: {
      type: Boolean,
      default: true,
      index: true
    },
    additionalStates: {
      type: [String],
      default: []
    },
    educationLevels: {
      type: [String],
      default: ['Undergraduate']
    },
    courseApplicability: {
      type: [String],
      default: ['All Courses']
    },
    categories: {
      type: [String],
      default: ['All Categories']
    },
    gender: {
      type: String,
      enum: ['All', 'Female', 'Male'],
      default: 'All'
    },
    disabilityOnly: {
      type: Boolean,
      default: false
    },
    minorityOnly: {
      type: Boolean,
      default: false
    },
    collegeTypes: {
      type: [String],
      default: ['All Recognized']
    },
    // Quantitative Rules (null = Not Verified / No strict ceiling specified)
    minMarks: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },
    minMarksNote: {
      type: String,
      default: ''
    },
    maxFamilyIncome: {
      type: Number,
      default: null,
      min: 0
    },
    incomeLimitText: {
      type: String,
      default: 'Not Verified'
    },
    // Financial Benefit
    scholarshipAmount: {
      type: String,
      default: 'Not Verified'
    },
    amountNumericEstimate: {
      type: Number,
      default: 0
    },
    amountVerified: {
      type: Boolean,
      default: false
    },
    // Deadlines (null = Deadline Not Verified; NEVER invent dates)
    openingDate: {
      type: Date,
      default: null
    },
    lastDate: {
      type: Date,
      default: null
    },
    lastDateNote: {
      type: String,
      default: 'Not Verified — Check official portal for current cycle dates.'
    },
    deadlineExtended: {
      type: Boolean,
      default: false
    },
    // Eligibility Rules & Required Documents
    eligibilityConditions: {
      type: [String],
      default: []
    },
    requiredDocuments: {
      type: [String],
      default: []
    },
    applicationProcess: {
      type: String,
      default: ''
    },
    // Official Links & Transparency Metadata
    officialWebsite: {
      type: String,
      required: true,
      trim: true
    },
    officialApplyUrl: {
      type: String,
      required: true,
      trim: true
    },
    sourceName: {
      type: String,
      default: 'Official Government / Provider Portal'
    },
    sourceUrl: {
      type: String,
      default: ''
    },
    dataSourceType: {
      type: String,
      enum: ['Official API', 'Manually Maintained', 'Official Portal Reference'],
      default: 'Manually Maintained'
    },
    verificationStatus: {
      type: String,
      enum: ['Recently Verified', 'Manually Maintained', 'Verification Pending', 'Not Verified', 'Expired'],
      default: 'Manually Maintained'
    },
    lastVerifiedDate: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    tags: {
      type: [String],
      default: []
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

// Compound & text indexes for fast national search
scholarshipSchema.index({
  name: 'text',
  provider: 'text',
  description: 'text',
  stateApplicability: 'text',
  courseApplicability: 'text',
  tags: 'text'
});
scholarshipSchema.index({ stateApplicability: 1, providerCategory: 1, isActive: 1 });
scholarshipSchema.index({ lastDate: 1 });

module.exports = mongoose.model('Scholarship', scholarshipSchema);
