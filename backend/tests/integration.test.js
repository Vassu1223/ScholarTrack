/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - End-to-End Integration Tests
 * Uses real Express server + MongoDB (uses MONGODB_URI if set, else
 * starts an isolated MongoMemoryServer strictly for automated testing).
 * Run: npm run test:integration
 * ==========================================================================
 */

process.env.NODE_ENV = 'test';
process.env.ALLOW_IN_MEMORY_FALLBACK = 'true';
process.env.JWT_SECRET = 'integration-test-secret-key-minimum-32-chars';

const assert = require('assert');
const http = require('http');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../seed/seed');
const { app } = require('../server');

let server;
let baseUrl;
let passed = 0;
let failed = 0;

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return '';
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return list.map((c) => c.split(';')[0]).join('; ');
}

async function api(path, options = {}) {
  const resp = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.headers || {})
    }
  });
  const json = await resp.json().catch(() => ({}));
  return {
    status: resp.status,
    json,
    setCookie: resp.headers.getSetCookie ? resp.headers.getSetCookie() : resp.headers.get('set-cookie'),
    cookie: extractCookie(resp.headers.getSetCookie ? resp.headers.getSetCookie() : resp.headers.get('set-cookie'))
  };
}

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}\n        -> ${err.message}`);
  }
}

(async () => {
  console.log('\n=== ScholarTrack Full-Stack Integration Tests ===\n');

  // Step 0: Verify honest 503 when database is disconnected
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  await runTest('DB disconnected: /api/health & DB routes return honest HTTP 503', async () => {
    const h = await api('/api/health');
    assert.strictEqual(h.status, 503);
    assert.strictEqual(h.json.database.connected, false);
    const s = await api('/api/scholarships');
    assert.strictEqual(s.status, 503);
  });

  // Connect to DB (real MONGODB_URI or test-only in-memory MongoDB)
  const dbInfo = await connectDB(process.env.TEST_MONGODB_URI || null);
  assert.ok(dbInfo.connected, 'Database failed to connect for integration tests');
  console.log(`  INFO  Test DB mode: ${dbInfo.mode}`);

  await seedDatabase({ closeAfter: false });

  let studentCookie = '';
  let adminCookie = '';
  let sampleScholarshipId = '';
  let savedId = '';
  let appId = '';
  let createdAdminSchId = '';

  await runTest('Health check returns 200 when connected', async () => {
    const r = await api('/api/health');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.json.database.connected, true);
  });

  await runTest('Public scholarships listing returns 100+ genuine records', async () => {
    const r = await api('/api/scholarships?limit=200');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.json.success, true);
    assert.ok(r.json.total >= 100, `Expected >=100 scholarships, got ${r.json.total}`);
    sampleScholarshipId = r.json.data[0]._id;
  });

  await runTest('Scholarship search & state filter work against DB', async () => {
    const r = await api('/api/scholarships?state=Uttar%20Pradesh&search=MCA');
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.count >= 1);
  });

  await runTest('Sources endpoint returns Central + all 28 States + 8 UTs + Private', async () => {
    const r = await api('/api/sources');
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.count >= 40, `Expected >=40 sources, got ${r.json.count}`);
  });

  await runTest('Protected route /api/users/dashboard rejects unauthenticated user (401)', async () => {
    const r = await api('/api/users/dashboard');
    assert.strictEqual(r.status, 401);
  });

  await runTest('User registration persists to DB and issues HttpOnly cookie', async () => {
    const r = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Priya Singh',
        email: 'priya.singh.test@example.in',
        mobile: '9876543211',
        password: 'StrongPassword123',
        confirmPassword: 'StrongPassword123',
        state: 'Uttar Pradesh',
        course: 'MCA',
        educationLevel: 'Postgraduate'
      })
    });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.json.user.role, 'student');
    assert.ok(r.json.user.password === undefined, 'Password hash must never be exposed');
    const rawSetCookie = Array.isArray(r.setCookie) ? r.setCookie.join(';') : String(r.setCookie || '');
    assert.ok(/HttpOnly/i.test(rawSetCookie), 'Session cookie must be HttpOnly');
    studentCookie = r.cookie;
  });

  await runTest('Duplicate email registration is blocked (409)', async () => {
    const r = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Duplicate User',
        email: 'priya.singh.test@example.in',
        mobile: '9876543212',
        password: 'StrongPassword123',
        confirmPassword: 'StrongPassword123',
        state: 'Bihar',
        course: 'B.Tech'
      })
    });
    assert.strictEqual(r.status, 409);
  });

  await runTest('Incorrect password login fails (401)', async () => {
    const r = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'priya.singh.test@example.in',
        password: 'WrongPassword999'
      })
    });
    assert.strictEqual(r.status, 401);
  });

  await runTest('Correct login succeeds and sets HttpOnly cookie', async () => {
    const r = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'priya.singh.test@example.in',
        password: 'StrongPassword123'
      })
    });
    assert.strictEqual(r.status, 200);
    assert.ok(r.cookie.includes('scholartrack_session='));
    studentCookie = r.cookie;
  });

  await runTest('Profile update persists changes in MongoDB', async () => {
    const r = await api('/api/users/profile', {
      method: 'PUT',
      cookie: studentCookie,
      body: JSON.stringify({
        category: 'OBC (Other Backward Classes)',
        gender: 'Female',
        annualFamilyIncome: 180000,
        previousMarks: 82,
        isDomicile: true
      })
    });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.json.data.annualFamilyIncome, 180000);
    const me = await api('/api/auth/me', { cookie: studentCookie });
    assert.strictEqual(me.json.user.previousMarks, 82);
  });

  await runTest('Eligibility check evaluates DB rules & saves history for logged-in user', async () => {
    const r = await api('/api/eligibility/check', {
      method: 'POST',
      cookie: studentCookie,
      body: JSON.stringify({
        student: {
          state: 'Uttar Pradesh',
          category: 'OBC (Other Backward Classes)',
          gender: 'Female',
          annualFamilyIncome: 180000,
          previousMarks: 82,
          educationLevel: 'Postgraduate',
          course: 'MCA',
          isDomicile: true
        }
      })
    });
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.summary.totalChecked >= 100);
    assert.ok(r.json.summary.eligibleCount >= 1);
    assert.strictEqual(r.json.savedToHistory, true);

    const hist = await api('/api/eligibility/history', { cookie: studentCookie });
    assert.strictEqual(hist.status, 200);
    assert.ok(hist.json.count >= 1);
  });

  await runTest('Save, list, and remove scholarship work for authenticated user', async () => {
    const save = await api('/api/saved-scholarships', {
      method: 'POST',
      cookie: studentCookie,
      body: JSON.stringify({ scholarshipId: sampleScholarshipId })
    });
    assert.strictEqual(save.status, 201);
    savedId = save.json.data._id;

    const list = await api('/api/saved-scholarships', { cookie: studentCookie });
    assert.strictEqual(list.status, 200);
    assert.strictEqual(list.json.count, 1);

    const del = await api(`/api/saved-scholarships/${savedId}`, {
      method: 'DELETE',
      cookie: studentCookie
    });
    assert.strictEqual(del.status, 200);
  });

  await runTest('Document checklist allows Uploaded, blocks user self-Verified (403)', async () => {
    const up = await api('/api/documents/checklist', {
      method: 'PUT',
      cookie: studentCookie,
      body: JSON.stringify({ docKey: 'doc-income', status: 'Uploaded', uploadedFileName: 'income-cert.pdf' })
    });
    assert.strictEqual(up.status, 200);
    assert.strictEqual(up.json.data.status, 'Uploaded');

    const hack = await api('/api/documents/checklist', {
      method: 'PUT',
      cookie: studentCookie,
      body: JSON.stringify({ docKey: 'doc-income', status: 'Verified' })
    });
    assert.strictEqual(hack.status, 403);
  });

  await runTest('Application tracker creates & updates with "User Updated" label', async () => {
    const c = await api('/api/applications', {
      method: 'POST',
      cookie: studentCookie,
      body: JSON.stringify({ scholarshipId: sampleScholarshipId, notes: 'Checking eligibility' })
    });
    assert.strictEqual(c.status, 201);
    assert.strictEqual(c.json.data.statusVerificationLabel, 'User Updated');
    appId = c.json.data._id;

    const u = await api(`/api/applications/${appId}`, {
      method: 'PUT',
      cookie: studentCookie,
      body: JSON.stringify({ currentStage: 'Applied on Official Portal', applicationReference: 'TEST-REF-001' })
    });
    assert.strictEqual(u.status, 200);
    assert.strictEqual(u.json.data.currentStage, 'Applied on Official Portal');
    assert.strictEqual(u.json.data.statusVerificationLabel, 'User Updated');
    assert.strictEqual(u.json.data.timeline.length, 2);
  });

  await runTest('RBAC: Normal student is forbidden from Admin routes (403)', async () => {
    const ov = await api('/api/admin/overview', { cookie: studentCookie });
    assert.strictEqual(ov.status, 403);
    const cr = await api('/api/scholarships', {
      method: 'POST',
      cookie: studentCookie,
      body: JSON.stringify({ name: 'Unauthorized', provider: 'X', description: 'Should fail cleanly' })
    });
    assert.strictEqual(cr.status, 403);
  });

  await runTest('Admin login & CRUD scholarship operations succeed', async () => {
    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@scholartrack.in', password: 'Admin@2026' })
    });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.json.user.role, 'admin');
    adminCookie = login.cookie;

    const create = await api('/api/scholarships', {
      method: 'POST',
      cookie: adminCookie,
      body: JSON.stringify({
        name: 'Integration Test State Scholarship',
        provider: 'Test Higher Education Dept',
        providerCategory: 'State Government',
        stateApplicability: 'Uttar Pradesh',
        description: 'Created during automated integration testing.',
        officialWebsite: 'https://scholarship.up.gov.in/',
        lastDate: '2027-02-28'
      })
    });
    assert.strictEqual(create.status, 201);
    createdAdminSchId = create.json.data._id;

    const upd = await api(`/api/scholarships/${createdAdminSchId}`, {
      method: 'PUT',
      cookie: adminCookie,
      body: JSON.stringify({ verificationStatus: 'Recently Verified' })
    });
    assert.strictEqual(upd.status, 200);
    assert.strictEqual(upd.json.data.verificationStatus, 'Recently Verified');

    const del = await api(`/api/scholarships/${createdAdminSchId}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert.strictEqual(del.status, 200);
  });

  await runTest('Contact Us form saves message to MongoDB', async () => {
    const r = await api('/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Ravi Kumar',
        email: 'ravi@example.in',
        subject: 'Scholarship question',
        message: 'Can MCA students apply for Post-Matric schemes in UP?'
      })
    });
    assert.strictEqual(r.status, 201);
  });

  await runTest('Invalid scholarship ID returns 404 (not 500)', async () => {
    const r = await api('/api/scholarships/non-existent-slug-xyz');
    assert.strictEqual(r.status, 404);
  });

  await runTest('Logout clears HttpOnly session cookie', async () => {
    const r = await api('/api/auth/logout', { method: 'POST', cookie: studentCookie });
    assert.strictEqual(r.status, 200);
    const raw = Array.isArray(r.setCookie) ? r.setCookie.join(';') : String(r.setCookie || '');
    assert.ok(raw.includes('scholartrack_session=;'), 'Cookie should be cleared on logout');
  });

  await new Promise((resolve) => server.close(resolve));
  await disconnectDB();

  console.log(`\nIntegration Test Summary: ${passed} passed, ${failed} failed.\n`);
  process.exit(failed > 0 ? 1 : 0);
})().catch(async (err) => {
  console.error('Fatal test runner error:', err);
  if (server) server.close();
  await disconnectDB();
  process.exit(1);
});
