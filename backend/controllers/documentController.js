/**
 * ==========================================================================
 * Document Guide & Per-User Checklist Controller
 * Supports Pending, Ready, Uploaded (self-declared), and Verified (admin-only).
 * ==========================================================================
 */

const DocumentChecklist = require('../models/DocumentChecklist');
const { DOCUMENT_GUIDES, STATE_EDISTRICT_PORTALS } = require('../seed/documentsData');

/**
 * GET /api/documents
 * Public endpoint returning master document guidance & e-District directory.
 * If user is logged in, merges their personal checklist statuses.
 */
async function getDocumentGuides(req, res, next) {
  try {
    let userStatusMap = {};
    if (req.user) {
      const items = await DocumentChecklist.find({ userId: req.user._id });
      items.forEach((item) => {
        userStatusMap[item.docKey] = {
          status: item.status,
          uploadedFileName: item.uploadedFileName,
          uploadedAt: item.uploadedAt,
          verifiedNote: item.verifiedNote,
          notes: item.notes,
          updatedAt: item.updatedAt
        };
      });
    }

    const docs = DOCUMENT_GUIDES.map((g) => ({
      ...g,
      userStatus: userStatusMap[g.docKey] || {
        status: 'Pending',
        uploadedFileName: '',
        uploadedAt: null,
        verifiedNote: '',
        notes: ''
      }
    }));

    return res.json({
      success: true,
      count: docs.length,
      authenticated: Boolean(req.user),
      data: docs,
      eDistrictPortals: STATE_EDISTRICT_PORTALS
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/documents/checklist (Protected)
 */
async function getMyChecklist(req, res, next) {
  try {
    const items = await DocumentChecklist.find({ userId: req.user._id }).sort({ docName: 1 });
    return res.json({
      success: true,
      count: items.length,
      data: items
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/documents/checklist (Protected)
 * Body: { docKey, docName, status, uploadedFileName?, notes? }
 * NOTE: Regular users CANNOT set status="Verified". That requires actual admin verification.
 */
async function updateChecklistItem(req, res, next) {
  try {
    const { docKey, docName, status, uploadedFileName, notes } = req.body || {};
    if (!docKey || !status) {
      return res.status(400).json({ success: false, message: 'docKey and status are required.' });
    }

    // Security & Honesty Rule: Users cannot self-verify documents
    if (status === 'Verified' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Documents cannot be marked as Verified by uploading alone. Self-uploaded documents are labeled "Uploaded" until officially verified.'
      });
    }

    if (!DocumentChecklist.STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${DocumentChecklist.STATUSES.join(', ')}`
      });
    }

    const guide = DOCUMENT_GUIDES.find((g) => g.docKey === docKey);
    const updateData = {
      docName: docName || (guide ? guide.name : docKey),
      status,
      notes: String(notes || '').slice(0, 300)
    };

    if (status === 'Uploaded' && uploadedFileName) {
      updateData.uploadedFileName = String(uploadedFileName).slice(0, 180);
      updateData.uploadedAt = new Date();
    } else if (status === 'Pending' || status === 'Ready') {
      if (uploadedFileName === '') {
        updateData.uploadedFileName = '';
        updateData.uploadedAt = null;
      }
    }

    const item = await DocumentChecklist.findOneAndUpdate(
      { userId: req.user._id, docKey },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({
      success: true,
      message:
        status === 'Uploaded'
          ? 'Document marked as Uploaded (note: this is NOT officially verified yet).'
          : `Document status updated to ${status}.`,
      data: item
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDocumentGuides, getMyChecklist, updateChecklistItem };
