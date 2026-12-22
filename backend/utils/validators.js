/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Server-Side Input Validation Helpers
 * Simple, dependency-free validators for MCA-friendly readability.
 * ==========================================================================
 */

const { isSafeHttpUrl } = require('./safeHelpers');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

function normalizePhone(raw) {
  if (!raw) return '';
  return String(raw).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
}

function validateRegistration(body = {}) {
  const errors = [];
  const fullName = String(body.fullName || body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const mobile = normalizePhone(body.mobile || body.phone || '');
  const password = String(body.password || '');
  const confirmPassword = body.confirmPassword !== undefined ? String(body.confirmPassword) : password;
  const state = String(body.state || '').trim();
  const course = String(body.course || '').trim();

  if (fullName.length < 2 || fullName.length > 100) {
    errors.push('Full name must be between 2 and 100 characters.');
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (!PHONE_REGEX.test(mobile)) {
    errors.push('Please enter a valid 10-digit Indian mobile number.');
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.push('Password must contain at least one letter and one number.');
  }
  if (password !== confirmPassword) {
    errors.push('Password and Confirm Password do not match.');
  }
  if (!state) {
    errors.push('Please select your State / Union Territory.');
  }
  if (!course) {
    errors.push('Please enter or select your Course / Education level.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { fullName, email, mobile, password, state, course }
  };
}

function validateLogin(body = {}) {
  const errors = [];
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!EMAIL_REGEX.test(email)) {
    errors.push('Please enter a valid registered email address.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return { valid: errors.length === 0, errors, data: { email, password } };
}

function validateProfileUpdate(body = {}) {
  const errors = [];
  const allowed = {};

  if (body.fullName !== undefined || body.name !== undefined) {
    const fullName = String(body.fullName || body.name).trim();
    if (fullName.length < 2 || fullName.length > 100) {
      errors.push('Full name must be between 2 and 100 characters.');
    } else {
      allowed.fullName = fullName;
    }
  }

  if (body.mobile !== undefined || body.phone !== undefined) {
    const mobile = normalizePhone(body.mobile || body.phone);
    if (!PHONE_REGEX.test(mobile)) {
      errors.push('Please enter a valid 10-digit Indian mobile number.');
    } else {
      allowed.mobile = mobile;
    }
  }

  if (body.state !== undefined) allowed.state = String(body.state).trim();
  if (body.district !== undefined) allowed.district = String(body.district).trim();
  if (body.course !== undefined) allowed.course = String(body.course).trim();
  if (body.educationLevel !== undefined) allowed.educationLevel = String(body.educationLevel).trim();
  if (body.college !== undefined) allowed.college = String(body.college).trim();
  if (body.collegeType !== undefined) allowed.collegeType = String(body.collegeType).trim();
  if (body.category !== undefined) allowed.category = String(body.category).trim();
  if (body.gender !== undefined) {
    const g = String(body.gender).trim();
    if (['All', 'Male', 'Female', 'Transgender', 'Other', ''].includes(g)) {
      allowed.gender = g;
    } else {
      errors.push('Invalid gender value.');
    }
  }

  if (body.annualFamilyIncome !== undefined || body.familyIncome !== undefined) {
    const raw = body.annualFamilyIncome !== undefined ? body.annualFamilyIncome : body.familyIncome;
    if (raw === '' || raw === null) {
      allowed.annualFamilyIncome = null;
    } else {
      const inc = Number(raw);
      if (!Number.isFinite(inc) || inc < 0 || inc > 100000000) {
        errors.push('Annual family income must be a valid non-negative number.');
      } else {
        allowed.annualFamilyIncome = inc;
      }
    }
  }

  if (body.previousMarks !== undefined || body.percentage !== undefined) {
    const raw = body.previousMarks !== undefined ? body.previousMarks : body.percentage;
    if (raw === '' || raw === null) {
      allowed.previousMarks = null;
    } else {
      const marks = Number(raw);
      if (!Number.isFinite(marks) || marks < 0 || marks > 100) {
        errors.push('Previous marks percentage must be between 0 and 100.');
      } else {
        allowed.previousMarks = marks;
      }
    }
  }

  if (body.hasDisability !== undefined) {
    allowed.hasDisability = body.hasDisability === null ? null : Boolean(body.hasDisability);
  }
  if (body.isDomicile !== undefined) {
    allowed.isDomicile = body.isDomicile === null ? null : Boolean(body.isDomicile);
  }
  if (body.isMinority !== undefined) {
    allowed.isMinority = body.isMinority === null ? null : Boolean(body.isMinority);
  }
  if (body.hostelResident !== undefined) {
    allowed.hostelResident = body.hostelResident === null ? null : Boolean(body.hostelResident);
  }

  return { valid: errors.length === 0, errors, data: allowed };
}

function validateScholarshipPayload(body = {}, isUpdate = false) {
  const errors = [];

  if (!isUpdate || body.name !== undefined) {
    if (!body.name || String(body.name).trim().length < 3) {
      errors.push('Scholarship name is required (at least 3 characters).');
    }
  }
  if (!isUpdate || body.provider !== undefined) {
    if (!body.provider || String(body.provider).trim().length < 2) {
      errors.push('Scholarship provider is required.');
    }
  }
  if (!isUpdate || body.description !== undefined) {
    if (!body.description || String(body.description).trim().length < 10) {
      errors.push('Description is required (at least 10 characters).');
    }
  }
  if (body.officialWebsite && !isSafeHttpUrl(body.officialWebsite)) {
    errors.push('Official website must be a valid http:// or https:// URL.');
  }
  if (body.officialApplyUrl && !isSafeHttpUrl(body.officialApplyUrl)) {
    errors.push('Official application link must be a valid http:// or https:// URL.');
  }
  if (body.sourceUrl && !isSafeHttpUrl(body.sourceUrl)) {
    errors.push('Source URL must be a valid http:// or https:// URL.');
  }
  if (body.minMarks !== undefined && body.minMarks !== null && body.minMarks !== '') {
    const m = Number(body.minMarks);
    if (!Number.isFinite(m) || m < 0 || m > 100) {
      errors.push('Minimum marks must be between 0 and 100.');
    }
  }
  if (body.maxFamilyIncome !== undefined && body.maxFamilyIncome !== null && body.maxFamilyIncome !== '') {
    const inc = Number(body.maxFamilyIncome);
    if (!Number.isFinite(inc) || inc < 0) {
      errors.push('Maximum family income must be a non-negative number.');
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateContactMessage(body = {}) {
  const errors = [];
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();

  if (name.length < 2) errors.push('Please enter your name.');
  if (!EMAIL_REGEX.test(email)) errors.push('Please enter a valid email address.');
  if (subject.length < 3) errors.push('Please enter a subject.');
  if (message.length < 10) errors.push('Message must be at least 10 characters.');

  return { valid: errors.length === 0, errors, data: { name, email, subject, message } };
}

module.exports = {
  normalizePhone,
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
  validateScholarshipPayload,
  validateContactMessage
};
