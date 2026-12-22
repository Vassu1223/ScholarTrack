/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Deterministic Backend Eligibility Engine
 * Compares verified student profile details against actual MongoDB
 * scholarship criteria. ZERO randomness, ZERO AI-invented rules.
 *
 * Returns one of three strict statuses:
 * - "Eligible"           : All available mandatory criteria matched.
 * - "Not Eligible"       : One or more mandatory conditions failed.
 * - "Needs Verification" : No mandatory failure, but some info is missing,
 *                          unclear, or unverified in our database.
 * ==========================================================================
 */

function norm(value) {
  return String(value || '').toLowerCase().trim();
}

/**
 * Check whether student's category matches the scheme's allowed categories
 */
function matchesCategory(studentCategory, schemeCategories = []) {
  const sCat = norm(studentCategory);
  if (!Array.isArray(schemeCategories) || schemeCategories.length === 0) {
    return { matched: true, allOpen: true };
  }
  const hasAll = schemeCategories.some((c) => {
    const nc = norm(c);
    return nc === 'all' || nc.includes('all categories') || nc === 'general/all';
  });
  if (hasAll) return { matched: true, allOpen: true };

  if (!sCat) return { missing: true };

  const tokens = {
    sc: ['sc', 'scheduled caste'],
    st: ['st', 'scheduled tribe'],
    obc: ['obc', 'backward', 'bc', 'ebc', 'mbc', 'sebc', 'vjnt', 'nt'],
    ews: ['ews', 'economically weaker', 'ebc'],
    minority: ['minority', 'muslim', 'christian', 'sikh', 'buddhist', 'jain', 'parsi'],
    general: ['general', 'open', 'unreserved'],
    pwd: ['pwd', 'specially-abled', 'disability', 'divyang']
  };

  for (const allowed of schemeCategories) {
    const aNorm = norm(allowed);
    if (aNorm === sCat || aNorm.includes(sCat) || sCat.includes(aNorm)) {
      return { matched: true };
    }
    for (const [, keywords] of Object.entries(tokens)) {
      const allowedHas = keywords.some((k) => {
        const re = new RegExp(`\\b${k}\\b`, 'i');
        return re.test(aNorm);
      });
      const studentHas = keywords.some((k) => {
        const re = new RegExp(`\\b${k}\\b`, 'i');
        return re.test(sCat);
      });
      if (allowedHas && studentHas) return { matched: true };
    }
  }

  return { matched: false };
}

/**
 * Map free-text education/course string to canonical stages
 */
function detectStages(text) {
  const t = norm(text);
  const stages = new Set();
  if (!t) return stages;

  if (/pre[- ]?matric|school|class\s*([1-9]|10)\b|primary|middle|secondary|9th|10th/.test(t) && !/higher secondary|11|12/.test(t)) {
    stages.add('school');
  }
  if (/higher secondary|intermediate|class\s*(11|12)|11th|12th|\+2|hsc|puc/.test(t)) {
    stages.add('hs');
  }
  if (/iti|diploma|polytechnic/.test(t)) {
    stages.add('diploma');
  }
  if (/undergraduate|b\.?\s?tech|b\.?\s?e\b|b\.?\s?sc|b\.?\s?a\b|b\.?\s?com|bba|bca|mbbs|bds|b\.?\s?pharm|llb|b\.?\s?arch|b\.?\s?des|bachelor|ug\b|degree|graduation|nursing/.test(t)) {
    stages.add('ug');
  }
  if (/postgraduate|post[- ]?grad|master|m\.?\s?tech|m\.?\s?e\b|m\.?\s?sc|m\.?\s?a\b|m\.?\s?com|mba|mca|md\b|ms\b|llm|m\.?\s?pharm|pg\b/.test(t)) {
    stages.add('pg');
  }
  if (/ph\.?\s?d|doctoral|research|fellowship|m\.?\s?phil/.test(t)) {
    stages.add('phd');
  }
  return stages;
}

/**
 * Check whether student's course satisfies course applicability list
 */
function checkCourseMatch(studentCourse, studentEduLevel, schemeCourses = []) {
  if (!Array.isArray(schemeCourses) || schemeCourses.length === 0) {
    return { status: 'PASS', reason: 'Open to all eligible courses.' };
  }
  const openToAll = schemeCourses.some((c) => {
    const nc = norm(c);
    return nc.includes('all course') || nc.includes('all stream') || nc === 'all' || nc.includes('any ');
  });
  if (openToAll) {
    return { status: 'PASS', reason: 'Open to all recognized courses/streams.' };
  }
  const combined = norm(`${studentCourse || ''} ${studentEduLevel || ''}`);
  if (!combined) {
    return {
      status: 'MISSING',
      reason: `Course information missing. Eligible courses include: ${schemeCourses.join(', ')}.`
    };
  }

  // Exact/substring match
  const directMatch = schemeCourses.some((sc) => {
    const nsc = norm(sc).replace(/\./g, '');
    const nComb = combined.replace(/\./g, '');
    return nComb.includes(nsc) || nsc.includes(norm(studentCourse).replace(/\./g, '')) && norm(studentCourse).length >= 2;
  });
  if (directMatch) {
    return { status: 'PASS', reason: `Course (${studentCourse || studentEduLevel}) matches eligible courses (${schemeCourses.slice(0, 4).join(', ')}).` };
  }

  // Domain keyword grouping
  const groups = [
    ['btech', 'be', 'engineering', 'technical', 'cse', 'ece', 'mechanical', 'civil', 'electrical', 'it', 'ai', 'data science', 'computer science', 'software'],
    ['mca', 'bca', 'computer application', 'information technology', 'software'],
    ['mbbs', 'bds', 'medical', 'healthcare', 'nursing', 'pharmacy', 'bpharm', 'mpharm', 'ayush', 'bams', 'bhms', 'allied health'],
    ['mba', 'bba', 'management', 'commerce', 'bcom', 'mcom', 'finance', 'ca', 'cs', 'cma', 'economics'],
    ['llb', 'llm', 'law', 'legal'],
    ['bsc', 'msc', 'basic science', 'natural science', 'physics', 'chemistry', 'mathematics', 'biology', 'agriculture', 'biotech', 'science'],
    ['ba', 'ma', 'arts', 'humanities', 'social science'],
    ['diploma', 'polytechnic', 'iti', 'vocational'],
    ['architecture', 'barch', 'design', 'bdes'],
    ['phd', 'research', 'fellowship', 'doctoral']
  ];

  const stripDots = (s) => norm(s).replace(/\./g, '').replace(/\s+/g, ' ');
  const studentNorm = stripDots(combined);
  const schemeNormList = schemeCourses.map(stripDots);

  for (const grp of groups) {
    const studentInGroup = grp.some((kw) => new RegExp(`\\b${kw}\\b`).test(studentNorm));
    const schemeInGroup = schemeNormList.some((sn) => grp.some((kw) => new RegExp(`\\b${kw}\\b`).test(sn)));
    if (studentInGroup && schemeInGroup) {
      return { status: 'PASS', reason: `Course (${studentCourse || studentEduLevel}) falls under an eligible stream (${schemeCourses.slice(0, 4).join(', ')}).` };
    }
  }

  return {
    status: 'FAIL',
    reason: `Course mismatch: Scheme specifies ${schemeCourses.slice(0, 5).join(', ')}, while entered course is "${studentCourse || studentEduLevel}".`
  };
}

/**
 * Evaluate a student against a single scholarship record.
 *
 * @param {Object} student - Student inputs
 * @param {Object} scholarship - Scholarship record from MongoDB
 * @returns {Object} Structured, explainable eligibility evaluation
 */
function evaluateEligibility(student = {}, scholarship = {}) {
  const matchedCriteria = [];
  const unmatchedCriteria = [];
  const missingInfo = [];
  const nextSteps = [];
  const criteriaBreakdown = {};

  // Normalize incoming student keys (supports both new and legacy frontend field names)
  const s = {
    state: (student.state || '').trim(),
    category: (student.category || '').trim(),
    gender: (student.gender || '').trim(),
    annualFamilyIncome:
      student.annualFamilyIncome !== undefined && student.annualFamilyIncome !== '' && student.annualFamilyIncome !== null
        ? Number(student.annualFamilyIncome)
        : student.familyIncome !== undefined && student.familyIncome !== '' && student.familyIncome !== null
        ? Number(student.familyIncome)
        : null,
    previousMarks:
      student.previousMarks !== undefined && student.previousMarks !== '' && student.previousMarks !== null
        ? Number(student.previousMarks)
        : student.percentage !== undefined && student.percentage !== '' && student.percentage !== null
        ? Number(student.percentage)
        : student.marks !== undefined && student.marks !== '' && student.marks !== null
        ? Number(student.marks)
        : null,
    educationLevel: (student.educationLevel || student.classLevel || '').trim(),
    course: (student.course || student.stream || '').trim(),
    collegeType: (student.collegeType || '').trim(),
    hasDisability:
      student.hasDisability === undefined || student.hasDisability === null || student.hasDisability === ''
        ? null
        : student.hasDisability === true || student.hasDisability === 'true',
    isDomicile:
      student.isDomicile === undefined || student.isDomicile === null || student.isDomicile === ''
        ? null
        : student.isDomicile === true || student.isDomicile === 'true',
    isMinority:
      student.isMinority === undefined || student.isMinority === null || student.isMinority === ''
        ? null
        : student.isMinority === true || student.isMinority === 'true'
  };

  // 1. State / Domicile
  const schState = scholarship.stateApplicability || scholarship.state || 'All India (National)';
  const isAllIndia =
    Boolean(scholarship.isAllIndia) ||
    norm(schState).includes('all india') ||
    norm(schState) === 'national';
  const additionalStates = Array.isArray(scholarship.additionalStates) ? scholarship.additionalStates : [];

  if (isAllIndia) {
    const msg = 'State/Region: Open to students across all Indian States and Union Territories.';
    matchedCriteria.push(msg);
    criteriaBreakdown.state = { status: 'PASS', message: msg };
  } else if (!s.state) {
    const msg = `State/Domicile missing: Scheme is for ${schState} residents. Please enter your state.`;
    missingInfo.push(msg);
    criteriaBreakdown.state = { status: 'MISSING', message: msg };
  } else {
    const stateMatch =
      norm(s.state) === norm(schState) ||
      additionalStates.some((st) => norm(st) === norm(s.state));
    if (!stateMatch) {
      const msg = `State/Domicile mismatch: Scheme applies to ${[schState, ...additionalStates].join(', ')}, not ${s.state}.`;
      unmatchedCriteria.push(msg);
      criteriaBreakdown.state = { status: 'FAIL', message: msg };
    } else if (s.isDomicile === false) {
      const msg = `Domicile proof missing: Scheme requires a valid ${schState} Domicile/Residence certificate.`;
      unmatchedCriteria.push(msg);
      criteriaBreakdown.state = { status: 'FAIL', message: msg };
    } else if (s.isDomicile === null) {
      const msg = `Domicile confirmation needed: State matches ${schState}, please confirm you hold a valid Domicile certificate.`;
      missingInfo.push(msg);
      criteriaBreakdown.state = { status: 'MISSING', message: msg };
    } else {
      const msg = `State/Domicile matched: Confirmed ${s.state} domicile.`;
      matchedCriteria.push(msg);
      criteriaBreakdown.state = { status: 'PASS', message: msg };
    }
  }

  // 2. Category
  const schCategories = scholarship.categories || (scholarship.category ? [scholarship.category] : ['All Categories']);
  const catRes = matchesCategory(s.category, schCategories);
  if (catRes.allOpen) {
    const msg = 'Category: Open to all social categories.';
    matchedCriteria.push(msg);
    criteriaBreakdown.category = { status: 'PASS', message: msg };
  } else if (catRes.missing) {
    const msg = `Category missing: Scheme is targeted at ${schCategories.join(', ')}.`;
    missingInfo.push(msg);
    criteriaBreakdown.category = { status: 'MISSING', message: msg };
  } else if (catRes.matched) {
    const msg = `Category matched: ${s.category} satisfies (${schCategories.join(', ')}).`;
    matchedCriteria.push(msg);
    criteriaBreakdown.category = { status: 'PASS', message: msg };
  } else {
    const msg = `Category mismatch: Scheme is restricted to ${schCategories.join(', ')}, entered category is ${s.category}.`;
    unmatchedCriteria.push(msg);
    criteriaBreakdown.category = { status: 'FAIL', message: msg };
  }

  // 3. Minority check (when scheme explicitly marks minorityOnly)
  if (scholarship.minorityOnly) {
    const sCatMinority = /minority|muslim|christian|sikh|buddhist|jain|parsi/.test(norm(s.category));
    if (s.isMinority === true || sCatMinority) {
      const msg = 'Minority status matched: Eligible under notified minority community criteria.';
      matchedCriteria.push(msg);
      criteriaBreakdown.minority = { status: 'PASS', message: msg };
    } else if (s.isMinority === false && s.category) {
      const msg = 'Minority community required: Scheme is reserved for notified minority communities.';
      unmatchedCriteria.push(msg);
      criteriaBreakdown.minority = { status: 'FAIL', message: msg };
    } else {
      const msg = 'Minority community status needs confirmation.';
      missingInfo.push(msg);
      criteriaBreakdown.minority = { status: 'MISSING', message: msg };
    }
  }

  // 4. Gender
  const schGender = scholarship.gender || 'All';
  if (schGender !== 'All') {
    if (!s.gender) {
      const msg = `Gender missing: Scheme is exclusively for ${schGender} students.`;
      missingInfo.push(msg);
      criteriaBreakdown.gender = { status: 'MISSING', message: msg };
    } else if (norm(s.gender) === norm(schGender)) {
      const msg = `Gender matched: Scheme is for ${schGender} students.`;
      matchedCriteria.push(msg);
      criteriaBreakdown.gender = { status: 'PASS', message: msg };
    } else {
      const msg = `Gender mismatch: Scheme is exclusively for ${schGender} students, entered gender is ${s.gender}.`;
      unmatchedCriteria.push(msg);
      criteriaBreakdown.gender = { status: 'FAIL', message: msg };
    }
  } else {
    const msg = 'Gender: Open to all genders.';
    matchedCriteria.push(msg);
    criteriaBreakdown.gender = { status: 'PASS', message: msg };
  }

  // 5. Disability (PwD)
  if (scholarship.disabilityOnly) {
    const catPwd = /pwd|disab|specially/.test(norm(s.category));
    if (s.hasDisability === true || catPwd) {
      const msg = 'Disability (PwD) status matched (40%+ UDID certificate required at application).';
      matchedCriteria.push(msg);
      criteriaBreakdown.disability = { status: 'PASS', message: msg };
    } else if (s.hasDisability === false) {
      const msg = 'Disability requirement not met: Scheme is reserved for PwD (40%+ disability) students.';
      unmatchedCriteria.push(msg);
      criteriaBreakdown.disability = { status: 'FAIL', message: msg };
    } else {
      const msg = 'Disability (PwD) status not specified. Scheme requires 40%+ benchmark disability.';
      missingInfo.push(msg);
      criteriaBreakdown.disability = { status: 'MISSING', message: msg };
    }
  }

  // 6. Family Annual Income
  const maxIncome = scholarship.maxFamilyIncome !== undefined ? scholarship.maxFamilyIncome : scholarship.incomeLimit;
  const incomeText = scholarship.incomeLimitText || '';
  if (maxIncome === null || maxIncome === undefined) {
    if (norm(incomeText).includes('no income')) {
      const msg = 'Family Income: No income ceiling specified (merit/category-based).';
      matchedCriteria.push(msg);
      criteriaBreakdown.income = { status: 'PASS', message: msg };
    } else {
      const msg = 'Income limit is not officially verified in our records. Please confirm on the official portal.';
      missingInfo.push(msg);
      criteriaBreakdown.income = { status: 'UNVERIFIED', message: msg };
    }
  } else if (Number(maxIncome) >= 9999999) {
    const msg = 'Family Income: No upper income limit.';
    matchedCriteria.push(msg);
    criteriaBreakdown.income = { status: 'PASS', message: msg };
  } else if (s.annualFamilyIncome === null || Number.isNaN(s.annualFamilyIncome)) {
    const msg = `Family income missing: Scheme ceiling is ₹${Number(maxIncome).toLocaleString('en-IN')}/year.`;
    missingInfo.push(msg);
    criteriaBreakdown.income = { status: 'MISSING', message: msg };
  } else if (s.annualFamilyIncome <= Number(maxIncome)) {
    const msg = `Family income matched: ₹${s.annualFamilyIncome.toLocaleString('en-IN')}/yr is within limit of ₹${Number(maxIncome).toLocaleString('en-IN')}/yr.`;
    matchedCriteria.push(msg);
    criteriaBreakdown.income = { status: 'PASS', message: msg };
  } else {
    const msg = `Family income exceeds limit: ₹${s.annualFamilyIncome.toLocaleString('en-IN')}/yr exceeds maximum ₹${Number(maxIncome).toLocaleString('en-IN')}/yr.`;
    unmatchedCriteria.push(msg);
    criteriaBreakdown.income = { status: 'FAIL', message: msg };
  }

  // 7. Minimum Marks
  const minMarks = scholarship.minMarks !== undefined ? scholarship.minMarks : scholarship.minPercentage;
  if (minMarks === null || minMarks === undefined) {
    const msg = scholarship.minMarksNote
      ? `Academic marks require verification: ${scholarship.minMarksNote}`
      : 'Minimum marks cutoff is not verified in our records. Check official guidelines.';
    missingInfo.push(msg);
    criteriaBreakdown.marks = { status: 'UNVERIFIED', message: msg };
  } else if (Number(minMarks) <= 0) {
    const msg = 'Academic marks: Pass grade required (no strict high cutoff percentage).';
    matchedCriteria.push(msg);
    criteriaBreakdown.marks = { status: 'PASS', message: msg };
  } else if (s.previousMarks === null || Number.isNaN(s.previousMarks)) {
    const msg = `Previous marks missing: Scheme requires at least ${minMarks}%.`;
    missingInfo.push(msg);
    criteriaBreakdown.marks = { status: 'MISSING', message: msg };
  } else if (s.previousMarks >= Number(minMarks)) {
    const msg = `Academic marks matched: ${s.previousMarks}% meets/exceeds minimum ${minMarks}%.`;
    matchedCriteria.push(msg);
    criteriaBreakdown.marks = { status: 'PASS', message: msg };
  } else {
    const msg = `Academic marks below cutoff: ${s.previousMarks}% is below the required ${minMarks}%.`;
    unmatchedCriteria.push(msg);
    criteriaBreakdown.marks = { status: 'FAIL', message: msg };
  }

  // 8. Education Level & Course Match
  const eduLevels = scholarship.educationLevels || [];
  const studentStages = detectStages(`${s.educationLevel} ${s.course}`);
  const schemeStages = new Set();
  eduLevels.forEach((lvl) => {
    detectStages(lvl).forEach((st) => schemeStages.add(st));
  });

  if (schemeStages.size > 0) {
    if (studentStages.size === 0) {
      const msg = `Education level missing: Scheme covers ${eduLevels.join(', ')}.`;
      missingInfo.push(msg);
      criteriaBreakdown.educationLevel = { status: 'MISSING', message: msg };
    } else {
      const overlap = [...studentStages].some((st) => schemeStages.has(st));
      if (overlap) {
        const msg = `Education level matched: Eligible for ${eduLevels.join(', ')}.`;
        matchedCriteria.push(msg);
        criteriaBreakdown.educationLevel = { status: 'PASS', message: msg };
      } else {
        const msg = `Education level mismatch: Scheme covers ${eduLevels.join(', ')}, entered level is "${s.educationLevel || s.course}".`;
        unmatchedCriteria.push(msg);
        criteriaBreakdown.educationLevel = { status: 'FAIL', message: msg };
      }
    }
  } else {
    const msg = 'Education level: Broadly open (verify exact course rules on official portal).';
    matchedCriteria.push(msg);
    criteriaBreakdown.educationLevel = { status: 'PASS', message: msg };
  }

  // Course-specific check
  const courseRes = checkCourseMatch(s.course, s.educationLevel, scholarship.courseApplicability || []);
  if (courseRes.status === 'PASS') {
    matchedCriteria.push(courseRes.reason);
    criteriaBreakdown.course = { status: 'PASS', message: courseRes.reason };
  } else if (courseRes.status === 'MISSING') {
    missingInfo.push(courseRes.reason);
    criteriaBreakdown.course = { status: 'MISSING', message: courseRes.reason };
  } else {
    unmatchedCriteria.push(courseRes.reason);
    criteriaBreakdown.course = { status: 'FAIL', message: courseRes.reason };
  }

  // 9. College Type (if restricted)
  const collegeTypes = scholarship.collegeTypes || [];
  const openColleges =
    collegeTypes.length === 0 ||
    collegeTypes.some((c) => norm(c).includes('all') || norm(c).includes('any'));
  if (!openColleges) {
    if (!s.collegeType) {
      const msg = `College type confirmation needed: Scheme requires ${collegeTypes.join(', ')} institution.`;
      missingInfo.push(msg);
      criteriaBreakdown.collegeType = { status: 'MISSING', message: msg };
    } else {
      const cMatch = collegeTypes.some(
        (ct) => norm(ct).includes(norm(s.collegeType)) || norm(s.collegeType).includes(norm(ct))
      );
      if (cMatch) {
        const msg = `College type matched: ${s.collegeType} is eligible.`;
        matchedCriteria.push(msg);
        criteriaBreakdown.collegeType = { status: 'PASS', message: msg };
      } else {
        const msg = `College type mismatch: Scheme specifies ${collegeTypes.join(', ')}, entered type is ${s.collegeType}.`;
        unmatchedCriteria.push(msg);
        criteriaBreakdown.collegeType = { status: 'FAIL', message: msg };
      }
    }
  }

  // Determine Final Status
  let status = 'Eligible';
  let summaryReason = 'Your entered details satisfy all available verified eligibility conditions.';

  if (unmatchedCriteria.length > 0) {
    status = 'Not Eligible';
    summaryReason = `Does not satisfy ${unmatchedCriteria.length} mandatory condition(s): ${unmatchedCriteria[0]}`;
  } else if (missingInfo.length > 0) {
    status = 'Needs Verification';
    summaryReason = `No mandatory condition failed, but ${missingInfo.length} item(s) need confirmation or official verification.`;
  }

  // Actionable Next Steps
  if (status === 'Eligible') {
    nextSteps.push('Verify latest cycle dates and rules on the official portal link below.');
    nextSteps.push('Prepare and check off all required documents before starting the official form.');
    nextSteps.push('Save this scholarship and add it to My Applications to track your progress.');
  } else if (status === 'Needs Verification') {
    nextSteps.push('Fill in the missing profile details above and re-run the eligibility check.');
    nextSteps.push('Read the official scheme guidelines PDF/portal to confirm any unverified conditions.');
  } else {
    nextSteps.push('Review the unmatched criteria above — check if your details were entered accurately.');
    nextSteps.push('Explore other matching schemes on the Scholarships Search page.');
  }

  return {
    status,
    summaryReason,
    matchedCriteria,
    unmatchedCriteria,
    missingInfo,
    nextSteps,
    criteriaBreakdown,
    officialSource: {
      name: scholarship.sourceName || scholarship.provider || 'Official Portal',
      url: scholarship.sourceUrl || scholarship.officialWebsite || scholarship.officialApplyUrl || '',
      applyUrl: scholarship.officialApplyUrl || scholarship.officialWebsite || '',
      verificationStatus: scholarship.verificationStatus || 'Manually Maintained',
      lastVerifiedDate: scholarship.lastVerifiedDate || null
    }
  };
}

module.exports = {
  evaluateEligibility,
  matchesCategory,
  detectStages
};
