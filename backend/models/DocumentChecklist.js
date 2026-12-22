/**
 * ==========================================================================
 * DocumentChecklist Model
 * Stores each student's document preparation status per document key.
 *
 * Honesty Rule:
 * - Uploading or marking a file as "Uploaded" does NOT mean "Verified".
 * - "Verified" is only set when an actual admin/authorized verification occurs.
 * ==========================================================================
 */

const mongoose = require('mongoose');

const DOCUMENT_STATUSES = ['Pending', 'Ready', 'Uploaded', 'Verified'];

const documentChecklistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    docKey: {
      type: String,
      required: true,
      trim: true
    },
    docName: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: DOCUMENT_STATUSES,
      default: 'Pending'
    },
    uploadedFileName: {
      type: String,
      default: ''
    },
    uploadedAt: {
      type: Date,
      default: null
    },
    verifiedNote: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: '',
      maxlength: 300
    }
  },
  { timestamps: true }
);

documentChecklistSchema.index({ userId: 1, docKey: 1 }, { unique: true });

const DocumentChecklist = mongoose.model('DocumentChecklist', documentChecklistSchema);
DocumentChecklist.STATUSES = DOCUMENT_STATUSES;

module.exports = DocumentChecklist;
