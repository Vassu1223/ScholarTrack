/**
 * ==========================================================================
 * User Model (MongoDB / Mongoose)
 * Stores registered students and admins. Passwords are ALWAYS hashed with
 * bcrypt in the pre-save hook and excluded by default (select: false).
 * ==========================================================================
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false // Never return password hash in normal queries
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student'
    },
    // Location & Academic Profile (used for eligibility matching)
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    district: {
      type: String,
      default: '',
      trim: true
    },
    course: {
      type: String,
      required: [true, 'Course is required'],
      trim: true
    },
    educationLevel: {
      type: String,
      default: '',
      trim: true
    },
    college: {
      type: String,
      default: '',
      trim: true
    },
    collegeType: {
      type: String,
      enum: ['', 'Government', 'Government-Aided', 'Private Recognized', 'Autonomous', 'Central University', 'State University', 'Other'],
      default: ''
    },
    category: {
      type: String,
      default: '',
      trim: true
    },
    gender: {
      type: String,
      enum: ['', 'Male', 'Female', 'Transgender', 'Other', 'All'],
      default: ''
    },
    annualFamilyIncome: {
      type: Number,
      default: null,
      min: 0
    },
    previousMarks: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },
    hasDisability: {
      type: Boolean,
      default: null
    },
    isDomicile: {
      type: Boolean,
      default: null
    },
    isMinority: {
      type: Boolean,
      default: null
    },
    hostelResident: {
      type: Boolean,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Hash password automatically before saving when modified
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Helper method to verify a plain-text password against stored hash
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Return safe user object without sensitive fields
userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    name: this.fullName, // convenience alias for existing UI
    email: this.email,
    mobile: this.mobile,
    phone: this.mobile,
    role: this.role,
    state: this.state,
    district: this.district,
    course: this.course,
    educationLevel: this.educationLevel,
    college: this.college,
    collegeType: this.collegeType,
    category: this.category,
    gender: this.gender,
    annualFamilyIncome: this.annualFamilyIncome,
    familyIncome: this.annualFamilyIncome,
    previousMarks: this.previousMarks,
    percentage: this.previousMarks,
    hasDisability: this.hasDisability,
    isDomicile: this.isDomicile,
    isMinority: this.isMinority,
    hostelResident: this.hostelResident,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

module.exports = mongoose.model('User', userSchema);
