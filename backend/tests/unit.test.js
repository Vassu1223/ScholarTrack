/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Pure Unit Tests
 * Tests: Eligibility Engine, Deadline Calculations, Input Validators
 * Run: npm run test:unit
 * ==========================================================================
 */

const assert = require('assert');
const { evaluateEligibility } = require('../utils/eligibilityEngine');
const { computeDeadlineInfo } = require('../utils/deadlineUtils');
const { validateRegistration, validateLogin, validateScholarshipPayload } = require('../utils/validators');
const { ALL_STATES_AND_UTS } = require('../utils/safeHelpers');
const SCHOLARSHIPS_SEED = require('../seed/scholarshipsData');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}\n        -> ${err.message}`);
  }
}

console.log('\n=== ScholarTrack Unit Tests ===\n');

// 1. Seed Integrity
test('Seed covers all 28 Indian States and 8 Union Territories (36 total)', () => {
  assert.strictEqual(ALL_STATES_AND_UTS.length, 36);
  const covered = new Set();
  SCHOLARSHIPS_SEED.forEach((s) => {
    covered.add(s.stateApplicability);
    (s.additionalStates || []).forEach((a) => covered.add(a));
  });
  const missing = ALL_STATES_AND_UTS.filter((st) => !covered.has(st));
  assert.deepStrictEqual(missing, [], `Missing states/UTs: ${missing.join(', ')}`);
});

test('Seed contains at least 100 unique genuine scholarship records', () => {
  assert.ok(SCHOLARSHIPS_SEED.length >= 100, `Expected >=100, got ${SCHOLARSHIPS_SEED.length}`);
  const slugs = new Set(SCHOLARSHIPS_SEED.map((s) => s.slug));
  assert.strictEqual(slugs.size, SCHOLARSHIPS_SEED.length, 'Duplicate slugs found');
});

// 2. Eligibility Engine
const sampleScheme = {
  name: 'UP Post-Matric OBC Test',
  provider: 'UP Social Welfare',
  stateApplicability: 'Uttar Pradesh',
  isAllIndia: false,
  categories: ['OBC (Other Backward Classes)'],
  educationLevels: ['Postgraduate'],
  courseApplicability: ['MCA', 'B.Tech'],
  gender: 'All',
  minMarks: 55,
  maxFamilyIncome: 200000,
  incomeLimitText: 'Up to ₹2,00,000 / year',
  officialWebsite: 'https://scholarship.up.gov.in/'
};

test('Eligibility: returns "Eligible" when all mandatory criteria match', () => {
  const res = evaluateEligibility(
    {
      state: 'Uttar Pradesh',
      isDomicile: true,
      category: 'OBC (Other Backward Classes)',
      educationLevel: 'Postgraduate',
      course: 'MCA',
      annualFamilyIncome: 150000,
      previousMarks: 76,
      gender: 'Male'
    },
    sampleScheme
  );
  assert.strictEqual(res.status, 'Eligible');
  assert.strictEqual(res.unmatchedCriteria.length, 0);
  assert.strictEqual(res.missingInfo.length, 0);
  assert.ok(res.matchedCriteria.length >= 4);
});

test('Eligibility: returns "Not Eligible" when income exceeds ceiling or state mismatches', () => {
  const res = evaluateEligibility(
    {
      state: 'Bihar',
      isDomicile: true,
      category: 'General / Open',
      educationLevel: 'Postgraduate',
      course: 'MCA',
      annualFamilyIncome: 500000,
      previousMarks: 40
    },
    sampleScheme
  );
  assert.strictEqual(res.status, 'Not Eligible');
  assert.ok(res.unmatchedCriteria.length >= 3);
});

test('Eligibility: returns "Needs Verification" when mandatory info is missing', () => {
  const res = evaluateEligibility(
    {
      state: 'Uttar Pradesh',
      category: 'OBC (Other Backward Classes)',
      educationLevel: 'Postgraduate',
      course: 'MCA'
      // missing income, marks, domicile confirmation
    },
    sampleScheme
  );
  assert.strictEqual(res.status, 'Needs Verification');
  assert.strictEqual(res.unmatchedCriteria.length, 0);
  assert.ok(res.missingInfo.length >= 2);
});

test('Eligibility: marks girl-only scheme as Not Eligible for male applicant', () => {
  const girlsScheme = SCHOLARSHIPS_SEED.find((s) => s.slug === 'aicte-pragati-girls-degree');
  const res = evaluateEligibility(
    {
      state: 'Uttar Pradesh',
      gender: 'Male',
      educationLevel: 'Undergraduate',
      course: 'B.Tech',
      annualFamilyIncome: 300000,
      previousMarks: 80
    },
    girlsScheme
  );
  assert.strictEqual(res.status, 'Not Eligible');
  assert.ok(res.unmatchedCriteria.some((r) => r.toLowerCase().includes('gender')));
});

// 3. Deadline Calculations
const ref = new Date('2026-12-10T12:00:00Z');

test('Deadline: returns "Deadline Not Verified" when lastDate is null', () => {
  const info = computeDeadlineInfo({ lastDate: null }, ref);
  assert.strictEqual(info.deadlineStatus, 'Deadline Not Verified');
  assert.strictEqual(info.daysRemaining, null);
});

test('Deadline: returns "Upcoming" when openingDate is in the future', () => {
  const info = computeDeadlineInfo({ openingDate: '2026-12-20', lastDate: '2027-01-31' }, ref);
  assert.strictEqual(info.deadlineStatus, 'Upcoming');
  assert.strictEqual(info.daysUntilOpen, 10);
});

test('Deadline: returns "Closing Soon" when <= 15 days remaining', () => {
  const info = computeDeadlineInfo({ openingDate: '2026-10-01', lastDate: '2026-12-18' }, ref);
  assert.strictEqual(info.deadlineStatus, 'Closing Soon');
  assert.strictEqual(info.daysRemaining, 8);
});

test('Deadline: returns "Open" when > 15 days remaining', () => {
  const info = computeDeadlineInfo({ openingDate: '2026-10-01', lastDate: '2027-01-25' }, ref);
  assert.strictEqual(info.deadlineStatus, 'Open');
  assert.ok(info.daysRemaining > 15);
});

test('Deadline: returns "Closed" when lastDate has passed', () => {
  const info = computeDeadlineInfo({ lastDate: '2026-11-30' }, ref);
  assert.strictEqual(info.deadlineStatus, 'Closed');
  assert.ok(info.daysRemaining < 0);
});

// 4. Validators
test('Validator: rejects weak password or mismatched confirmPassword', () => {
  const res = validateRegistration({
    fullName: 'Test Student',
    email: 'test@example.in',
    mobile: '9876543210',
    password: 'short',
    confirmPassword: 'other',
    state: 'Uttar Pradesh',
    course: 'MCA'
  });
  assert.strictEqual(res.valid, false);
  assert.ok(res.errors.length >= 2);
});

test('Validator: rejects javascript: URL in scholarship payload', () => {
  const res = validateScholarshipPayload({
    name: 'Fake Scheme',
    provider: 'Test',
    description: 'Valid description text',
    officialWebsite: 'javascript:alert(1)'
  });
  assert.strictEqual(res.valid, false);
});

test('Validator: accepts valid login payload', () => {
  const res = validateLogin({ email: 'aman@example.in', password: 'Password123' });
  assert.strictEqual(res.valid, true);
});

console.log(`\nUnit Test Summary: ${passed} passed, ${failed} failed.\n`);
process.exit(failed > 0 ? 1 : 0);
