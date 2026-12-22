/**
 * ==========================================================================
 * Scholarship Controller
 * Powers One National Search System across Central, 28 States, 8 UTs,
 * Private/CSR, NGO/Foundation, Bank, and University scholarships.
 * Also supports admin CRUD routes.
 * ==========================================================================
 */

const Scholarship = require('../models/Scholarship');
const ScholarshipSource = require('../models/ScholarshipSource');
const { attachDeadlineInfo } = require('../utils/deadlineUtils');
const { escapeRegex, isValidObjectId, parsePagination } = require('../utils/safeHelpers');
const { validateScholarshipPayload } = require('../utils/validators');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

/**
 * GET /api/scholarships
 * Supports: search/q, state, includeAllIndia, course, educationLevel,
 * category, providerCategory, provider, maxIncome, status (open/upcoming/closed/unverified),
 * gender, featured, sortBy, page, limit
 */
async function listScholarships(req, res, next) {
  try {
    const q = req.query || {};
    const filter = { isActive: q.includeInactive === 'true' && req.user?.role === 'admin' ? { $in: [true, false] } : true };
    const andConditions = [];

    // 1. Keyword Search (name, provider, description, state, courses, tags)
    const search = (q.search || q.q || '').trim();
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      andConditions.push({
        $or: [
          { name: rx },
          { provider: rx },
          { description: rx },
          { stateApplicability: rx },
          { courseApplicability: rx },
          { educationLevels: rx },
          { tags: rx }
        ]
      });
    }

    // 2. State / Location-based matching
    const state = (q.state || '').trim();
    const onlyState = q.onlyState === 'true';
    if (state && state !== 'All' && state !== 'All India (National)') {
      const stateRx = new RegExp(`^${escapeRegex(state)}$`, 'i');
      if (onlyState) {
        andConditions.push({
          $or: [
            { stateApplicability: stateRx },
            { additionalStates: stateRx }
          ]
        });
      } else {
        // Default smart location matching: user's state + All-India central/private schemes
        andConditions.push({
          $or: [
            { stateApplicability: stateRx },
            { additionalStates: stateRx },
            { isAllIndia: true }
          ]
        });
      }
    }

    // 3. Provider Category (Central / State / UT / NSP / Private / NGO / Bank / University)
    const providerCategory = (q.providerCategory || q.type || '').trim();
    if (providerCategory && providerCategory !== 'All' && providerCategory !== 'all') {
      const list = providerCategory.split(',').map((s) => s.trim()).filter(Boolean);
      andConditions.push({ providerCategory: { $in: list } });
    }

    // 4. Provider name filter
    const provider = (q.provider || '').trim();
    if (provider) {
      andConditions.push({ provider: new RegExp(escapeRegex(provider), 'i') });
    }

    // 5. Course filter
    const course = (q.course || '').trim();
    if (course && course !== 'All' && course !== 'all') {
      const cRx = new RegExp(escapeRegex(course), 'i');
      andConditions.push({
        $or: [
          { courseApplicability: cRx },
          { courseApplicability: /all courses/i },
          { name: cRx },
          { description: cRx }
        ]
      });
    }

    // 6. Education Level filter
    const education = (q.educationLevel || q.education || '').trim();
    if (education && education !== 'All' && education !== 'all') {
      const eduList = education.split(',').map((s) => s.trim()).filter(Boolean);
      andConditions.push({
        $or: eduList.map((e) => ({ educationLevels: new RegExp(escapeRegex(e), 'i') }))
      });
    }

    // 7. Social Category filter
    const category = (q.category || '').trim();
    if (category && category !== 'all' && category !== 'All' && category !== 'All Categories') {
      const catRx = new RegExp(escapeRegex(category), 'i');
      andConditions.push({
        $or: [
          { categories: catRx },
          { categories: /all categories/i }
        ]
      });
    }

    // 8. Income ceiling filter (show schemes where user's income is <= maxFamilyIncome or open)
    if (q.maxIncome && q.maxIncome !== 'all') {
      const inc = Number(q.maxIncome);
      if (Number.isFinite(inc) && inc > 0) {
        andConditions.push({
          $or: [
            { maxFamilyIncome: { $lte: inc } },
            { maxFamilyIncome: { $gte: 9999999 } }
          ]
        });
      }
    }

    // 9. Gender filter
    if (q.gender && q.gender !== 'All') {
      andConditions.push({
        $or: [{ gender: 'All' }, { gender: q.gender }]
      });
    }

    // 10. Featured flag
    if (q.featured === 'true') {
      filter.isFeatured = true;
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    // Sort configuration
    let sortObj = { isFeatured: -1, name: 1 };
    const sortBy = q.sortBy || 'featured';
    if (sortBy === 'name-asc') sortObj = { name: 1 };
    else if (sortBy === 'name-desc') sortObj = { name: -1 };
    else if (sortBy === 'amount-high') sortObj = { amountNumericEstimate: -1, name: 1 };
    else if (sortBy === 'deadline') sortObj = { lastDate: 1, isFeatured: -1, name: 1 };
    else if (sortBy === 'recent') sortObj = { updatedAt: -1 };

    const { page, limit, skip } = parsePagination(q, 50, 200);

    // Fetch all matching records when filtering by computed deadlineStatus
    const deadlineFilter = (q.status || '').trim().toLowerCase();
    let docs;
    let total;

    if (deadlineFilter && deadlineFilter !== 'all') {
      const rawDocs = await Scholarship.find(filter).sort(sortObj);
      const enriched = rawDocs.map((d) => attachDeadlineInfo(d)).filter((d) => {
        const ds = d.deadlineStatus.toLowerCase();
        if (deadlineFilter === 'open') return ds === 'open' || ds === 'closing soon';
        if (deadlineFilter === 'closing') return ds === 'closing soon';
        if (deadlineFilter === 'upcoming') return ds === 'upcoming';
        if (deadlineFilter === 'closed') return ds === 'closed';
        if (deadlineFilter === 'unverified') return ds === 'deadline not verified';
        return true;
      });
      total = enriched.length;
      docs = enriched.slice(skip, skip + limit);
    } else {
      total = await Scholarship.countDocuments(filter);
      const rawDocs = await Scholarship.find(filter).sort(sortObj).skip(skip).limit(limit);
      docs = rawDocs.map((d) => attachDeadlineInfo(d));
    }

    // When location-matching is requested, sort state-specific matches before All-India
    if (state && !onlyState && sortBy === 'featured') {
      const sLow = state.toLowerCase();
      docs.sort((a, b) => {
        const aState =
          a.stateApplicability.toLowerCase() === sLow ||
          (a.additionalStates || []).some((x) => x.toLowerCase() === sLow)
            ? 0
            : 1;
        const bState =
          b.stateApplicability.toLowerCase() === sLow ||
          (b.additionalStates || []).some((x) => x.toLowerCase() === sLow)
            ? 0
            : 1;
        return aState - bState;
      });
    }

    return res.json({
      success: true,
      count: docs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: docs
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/scholarships/stats
 * Public summary statistics for homepage & directory counters (real DB counts!)
 */
async function getStats(req, res, next) {
  try {
    const [
      total,
      centralCount,
      stateCount,
      utCount,
      privateCount,
      sourceCount,
      upcomingOrOpenDocs
    ] = await Promise.all([
      Scholarship.countDocuments({ isActive: true }),
      Scholarship.countDocuments({ isActive: true, providerCategory: { $in: ['Central Government', 'NSP Scheme'] } }),
      Scholarship.countDocuments({ isActive: true, providerCategory: 'State Government' }),
      Scholarship.countDocuments({ isActive: true, providerCategory: 'UT Government' }),
      Scholarship.countDocuments({
        isActive: true,
        providerCategory: { $in: ['Private / CSR', 'NGO / Foundation / Trust', 'Bank Education Scholarship', 'University / College'] }
      }),
      ScholarshipSource.countDocuments(),
      Scholarship.find({ isActive: true, lastDate: { $ne: null } }).select('openingDate lastDate deadlineExtended')
    ]);

    let verifiedOpenCount = 0;
    let verifiedClosedCount = 0;
    for (const d of upcomingOrOpenDocs) {
      const info = attachDeadlineInfo(d);
      if (info.deadlineStatus === 'Open' || info.deadlineStatus === 'Closing Soon') verifiedOpenCount++;
      else if (info.deadlineStatus === 'Closed') verifiedClosedCount++;
    }

    return res.json({
      success: true,
      data: {
        totalScholarships: total,
        centralSchemes: centralCount,
        stateSchemes: stateCount,
        utSchemes: utCount,
        privateAndOthers: privateCount,
        trackedSources: sourceCount,
        statesAndUTsCovered: 36,
        verifiedOpenDeadlines: verifiedOpenCount,
        verifiedClosedDeadlines: verifiedClosedCount,
        deadlinesNotVerified: total - verifiedOpenCount - verifiedClosedCount
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/scholarships/:id (accepts Mongo ObjectId OR slug)
 */
async function getScholarshipById(req, res, next) {
  try {
    const { id } = req.params;
    const query = isValidObjectId(id) ? { _id: id } : { slug: id };
    const doc = await Scholarship.findOne(query);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'Scholarship not found.'
      });
    }
    return res.json({
      success: true,
      data: attachDeadlineInfo(doc)
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/scholarships (Admin only)
 */
async function createScholarship(req, res, next) {
  try {
    const check = validateScholarshipPayload(req.body, false);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.errors[0], errors: check.errors });
    }

    const body = req.body;
    const baseSlug = slugify(body.slug || body.name) || 'scholarship';
    const existingSlug = await Scholarship.findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-5)}` : baseSlug;

    const toArray = (val, fallback = []) => {
      if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
      if (typeof val === 'string' && val.trim()) {
        return val.split(/[,\n]/).map((v) => v.trim()).filter(Boolean);
      }
      return fallback;
    };

    const stateApp = (body.stateApplicability || 'All India (National)').trim();

    const doc = await Scholarship.create({
      slug,
      name: body.name.trim(),
      provider: body.provider.trim(),
      providerCategory: body.providerCategory || 'Central Government',
      schemeType: body.schemeType || 'Merit-cum-Means',
      description: body.description.trim(),
      stateApplicability: stateApp,
      isAllIndia: body.isAllIndia !== undefined ? Boolean(body.isAllIndia) : stateApp.toLowerCase().includes('all india'),
      additionalStates: toArray(body.additionalStates),
      educationLevels: toArray(body.educationLevels, ['Undergraduate']),
      courseApplicability: toArray(body.courseApplicability, ['All Courses']),
      categories: toArray(body.categories, ['All Categories']),
      gender: body.gender || 'All',
      disabilityOnly: Boolean(body.disabilityOnly),
      minorityOnly: Boolean(body.minorityOnly),
      minMarks: body.minMarks === '' || body.minMarks === null || body.minMarks === undefined ? null : Number(body.minMarks),
      minMarksNote: body.minMarksNote || '',
      maxFamilyIncome:
        body.maxFamilyIncome === '' || body.maxFamilyIncome === null || body.maxFamilyIncome === undefined
          ? null
          : Number(body.maxFamilyIncome),
      incomeLimitText: body.incomeLimitText || 'Not Verified',
      scholarshipAmount: body.scholarshipAmount || 'Not Verified',
      amountNumericEstimate: Number(body.amountNumericEstimate) || 0,
      amountVerified: Boolean(body.amountVerified),
      openingDate: body.openingDate ? new Date(body.openingDate) : null,
      lastDate: body.lastDate ? new Date(body.lastDate) : null,
      lastDateNote: body.lastDateNote || (body.lastDate ? '' : 'Deadline Not Verified — Check official portal.'),
      deadlineExtended: Boolean(body.deadlineExtended),
      eligibilityConditions: toArray(body.eligibilityConditions),
      requiredDocuments: toArray(body.requiredDocuments),
      applicationProcess: body.applicationProcess || '',
      officialWebsite: body.officialWebsite || body.officialApplyUrl || 'https://scholarships.gov.in/',
      officialApplyUrl: body.officialApplyUrl || body.officialWebsite || 'https://scholarships.gov.in/',
      sourceName: body.sourceName || body.provider,
      sourceUrl: body.sourceUrl || body.officialWebsite || '',
      dataSourceType: body.dataSourceType || 'Manually Maintained',
      verificationStatus: body.verificationStatus || 'Manually Maintained',
      lastVerifiedDate: body.lastVerifiedDate ? new Date(body.lastVerifiedDate) : new Date(),
      isFeatured: Boolean(body.isFeatured),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      tags: toArray(body.tags),
      updatedBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: 'Scholarship created successfully.',
      data: attachDeadlineInfo(doc)
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/scholarships/:id (Admin only)
 */
async function updateScholarship(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid scholarship ID.' });
    }
    const check = validateScholarshipPayload(req.body, true);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.errors[0], errors: check.errors });
    }

    const existing = await Scholarship.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Scholarship not found.' });
    }

    const toArray = (val) => {
      if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
      if (typeof val === 'string') return val.split(/[,\n]/).map((v) => v.trim()).filter(Boolean);
      return [];
    };

    const allowedScalar = [
      'name', 'provider', 'providerCategory', 'schemeType', 'description',
      'stateApplicability', 'isAllIndia', 'gender', 'disabilityOnly', 'minorityOnly',
      'minMarksNote', 'incomeLimitText', 'scholarshipAmount', 'amountNumericEstimate',
      'amountVerified', 'lastDateNote', 'deadlineExtended', 'applicationProcess',
      'officialWebsite', 'officialApplyUrl', 'sourceName', 'sourceUrl',
      'dataSourceType', 'verificationStatus', 'isFeatured', 'isActive'
    ];

    for (const key of allowedScalar) {
      if (req.body[key] !== undefined) existing[key] = req.body[key];
    }

    if (req.body.stateApplicability !== undefined && req.body.isAllIndia === undefined) {
      existing.isAllIndia = String(req.body.stateApplicability).toLowerCase().includes('all india');
    }

    for (const arrKey of ['additionalStates', 'educationLevels', 'courseApplicability', 'categories', 'eligibilityConditions', 'requiredDocuments', 'tags']) {
      if (req.body[arrKey] !== undefined) existing[arrKey] = toArray(req.body[arrKey]);
    }

    if (req.body.minMarks !== undefined) {
      existing.minMarks = req.body.minMarks === '' || req.body.minMarks === null ? null : Number(req.body.minMarks);
    }
    if (req.body.maxFamilyIncome !== undefined) {
      existing.maxFamilyIncome = req.body.maxFamilyIncome === '' || req.body.maxFamilyIncome === null ? null : Number(req.body.maxFamilyIncome);
    }
    if (req.body.openingDate !== undefined) {
      existing.openingDate = req.body.openingDate ? new Date(req.body.openingDate) : null;
    }
    if (req.body.lastDate !== undefined) {
      existing.lastDate = req.body.lastDate ? new Date(req.body.lastDate) : null;
    }
    if (req.body.lastVerifiedDate !== undefined) {
      existing.lastVerifiedDate = req.body.lastVerifiedDate ? new Date(req.body.lastVerifiedDate) : null;
    } else if (req.body.verificationStatus === 'Recently Verified') {
      existing.lastVerifiedDate = new Date();
    }

    existing.updatedBy = req.user._id;
    await existing.save();

    return res.json({
      success: true,
      message: 'Scholarship updated successfully.',
      data: attachDeadlineInfo(existing)
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/scholarships/:id (Admin only)
 */
async function deleteScholarship(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid scholarship ID.' });
    }
    const deleted = await Scholarship.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Scholarship not found.' });
    }
    return res.json({
      success: true,
      message: 'Scholarship deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listScholarships,
  getStats,
  getScholarshipById,
  createScholarship,
  updateScholarship,
  deleteScholarship
};
