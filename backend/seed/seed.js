/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Idempotent MongoDB Seeder
 * Usage: npm run seed
 *
 * Populates:
 * 1. Official Data Sources (Central + All 28 States + All 8 UTs + Private)
 * 2. Genuine Indian Scholarship Schemes (100+ schemes)
 * 3. Default Student & Admin accounts (bcrypt-hashed passwords)
 * ==========================================================================
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Scholarship = require('../models/Scholarship');
const ScholarshipSource = require('../models/ScholarshipSource');
const SCHOLARSHIPS_SEED = require('./scholarshipsData');
const SCHOLARSHIP_SOURCES = require('./sourcesData');

async function seedDatabase({ closeAfter = false } = {}) {
  // 1. Seed Official Data Sources (upsert by stateOrRegion)
  let sourcesUpserted = 0;
  for (const src of SCHOLARSHIP_SOURCES) {
    await ScholarshipSource.updateOne(
      { stateOrRegion: src.stateOrRegion },
      { $setOnInsert: src },
      { upsert: true }
    );
    sourcesUpserted++;
  }

  // 2. Seed Scholarships (upsert by unique slug so re-running never duplicates)
  let scholarshipsUpserted = 0;
  for (const sch of SCHOLARSHIPS_SEED) {
    await Scholarship.updateOne(
      { slug: sch.slug },
      { $setOnInsert: sch },
      { upsert: true }
    );
    scholarshipsUpserted++;
  }

  // 3. Seed default Admin account (password hashed automatically by User pre-save hook)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@scholartrack.in').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@2026';
  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      fullName: process.env.SEED_ADMIN_NAME || 'ScholarTrack Admin',
      email: adminEmail,
      mobile: '9876543200',
      password: adminPassword,
      role: 'admin',
      state: 'Uttar Pradesh',
      course: 'Administrator',
      educationLevel: 'Postgraduate'
    });
    console.log(`[Seed] Created Admin account: ${adminEmail}`);
  } else {
    console.log(`[Seed] Admin account already exists: ${adminEmail}`);
  }

  // 4. Seed default Demo Student account
  const studentEmail = (process.env.SEED_STUDENT_EMAIL || 'aman.verma@example.in').toLowerCase();
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || 'Scholar@2026';
  let studentUser = await User.findOne({ email: studentEmail });
  if (!studentUser) {
    studentUser = await User.create({
      fullName: process.env.SEED_STUDENT_NAME || 'Aman Verma',
      email: studentEmail,
      mobile: '9876543210',
      password: studentPassword,
      role: 'student',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      course: 'MCA',
      educationLevel: 'Postgraduate',
      college: 'Dr. A.P.J. Abdul Kalam Technical University (Affiliated)',
      collegeType: 'Government-Aided',
      category: 'OBC (Other Backward Classes)',
      gender: 'Male',
      annualFamilyIncome: 190000,
      previousMarks: 78.5,
      isDomicile: true,
      hasDisability: false,
      isMinority: false
    });
    console.log(`[Seed] Created Demo Student account: ${studentEmail}`);
  } else {
    console.log(`[Seed] Demo Student account already exists: ${studentEmail}`);
  }

  const totalScholarships = await Scholarship.countDocuments();
  const totalSources = await ScholarshipSource.countDocuments();
  console.log(`[Seed] Done! Sources processed: ${sourcesUpserted} (DB total: ${totalSources}), Scholarships processed: ${scholarshipsUpserted} (DB total: ${totalScholarships})`);

  if (closeAfter) {
    await disconnectDB();
  }

  return { totalScholarships, totalSources, adminEmail, studentEmail };
}

// Allow running directly: node seed/seed.js
if (require.main === module) {
  (async () => {
    const db = await connectDB();
    if (!db.connected) {
      console.error('[Seed] Aborting: Could not connect to MongoDB. Configure MONGODB_URI in backend/.env and ensure MongoDB is running.');
      process.exit(1);
    }
    await seedDatabase({ closeAfter: true });
    process.exit(0);
  })().catch((err) => {
    console.error('[Seed] Error:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
