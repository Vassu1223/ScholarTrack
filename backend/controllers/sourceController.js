/**
 * ==========================================================================
 * Official Data Sources Controller
 * Manages Central + all 28 States + all 8 UTs + Private source registry.
 * ==========================================================================
 */

const ScholarshipSource = require('../models/ScholarshipSource');
const Scholarship = require('../models/Scholarship');
const { isValidObjectId, isSafeHttpUrl } = require('../utils/safeHelpers');
const { runSourceReviewCycle } = require('../services/sourceSyncService');

/**
 * GET /api/sources (Public)
 * Returns state-wise portals with accurate scholarship counts and integration status.
 */
async function getSources(req, res, next) {
  try {
    const { regionType, status } = req.query || {};
    const filter = {};
    if (regionType && regionType !== 'All') filter.regionType = regionType;
    if (status && status !== 'All') filter.integrationStatus = status;

    const [sources, scholarships] = await Promise.all([
      ScholarshipSource.find(filter).sort({ regionType: 1, stateOrRegion: 1 }),
      Scholarship.find({ isActive: true }).select('stateApplicability additionalStates isAllIndia')
    ]);

    const enriched = sources.map((src) => {
      const obj = src.toObject();
      if (src.regionType === 'State' || src.regionType === 'Union Territory') {
        const key = src.stateOrRegion.toLowerCase();
        obj.stateSchemeCount = scholarships.filter(
          (s) =>
            !s.isAllIndia &&
            (s.stateApplicability.toLowerCase() === key ||
              (s.additionalStates || []).some((a) => a.toLowerCase() === key))
        ).length;
        obj.allIndiaSchemeCount = scholarships.filter((s) => s.isAllIndia).length;
      } else {
        obj.stateSchemeCount = scholarships.filter((s) => s.isAllIndia).length;
      }
      return obj;
    });

    return res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/sources/:id (Admin only)
 */
async function updateSource(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid source ID.' });
    }
    const src = await ScholarshipSource.findById(id);
    if (!src) {
      return res.status(404).json({ success: false, message: 'Source record not found.' });
    }

    const { portalName, officialPortalUrl, apiEndpoint, dataSourceType, integrationStatus, notes, lastVerificationDate } = req.body || {};
    if (officialPortalUrl && !isSafeHttpUrl(officialPortalUrl)) {
      return res.status(400).json({ success: false, message: 'officialPortalUrl must be a valid http/https URL.' });
    }
    if (apiEndpoint && !isSafeHttpUrl(apiEndpoint)) {
      return res.status(400).json({ success: false, message: 'apiEndpoint must be a valid http/https URL.' });
    }

    if (portalName !== undefined) src.portalName = String(portalName).trim();
    if (officialPortalUrl !== undefined) src.officialPortalUrl = String(officialPortalUrl).trim();
    if (apiEndpoint !== undefined) src.apiEndpoint = String(apiEndpoint).trim();
    if (dataSourceType !== undefined) src.dataSourceType = dataSourceType;
    if (integrationStatus !== undefined) src.integrationStatus = integrationStatus;
    if (notes !== undefined) src.notes = String(notes).trim();
    if (lastVerificationDate !== undefined) {
      src.lastVerificationDate = lastVerificationDate ? new Date(lastVerificationDate) : new Date();
    } else {
      src.lastVerificationDate = new Date();
    }
    src.updatedBy = req.user._id;
    await src.save();

    return res.json({
      success: true,
      message: 'Official data source updated successfully.',
      data: src
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/sources/review (Admin only)
 * Triggers an honest data-review check across all configured sources.
 */
async function triggerReview(req, res, next) {
  try {
    const summary = await runSourceReviewCycle();
    return res.json({
      success: true,
      message: 'Data source review completed.',
      data: summary
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSources, updateSource, triggerReview };
