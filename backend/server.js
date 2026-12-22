/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Express REST API Server
 * Serves:
 *   1. All REST API endpoints under /api/*
 *   2. The existing HTML/CSS/Vanilla JS frontend from the project root
 * ==========================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { connectDB, getDBStatus } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { startSourceReviewScheduler } = require('./services/sourceSyncService');
const { ALL_STATES_AND_UTS } = require('./utils/safeHelpers');

// Import API Route Modules
const authRoutes = require('./routes/authRoutes');
const scholarshipRoutes = require('./routes/scholarshipRoutes');
const eligibilityRoutes = require('./routes/eligibilityRoutes');
const savedScholarshipRoutes = require('./routes/savedScholarshipRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const userRoutes = require('./routes/userRoutes');
const documentRoutes = require('./routes/documentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const sourceRoutes = require('./routes/sourceRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp() {
  const app = express();

  // Security Headers (relaxed CSP for inline handlers/Google Fonts used in vanilla HTML pages)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    })
  );

  // CORS configuration allowing HttpOnly cookies from configured origins
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5000,http://127.0.0.1:5000,http://127.0.0.1:5500')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: function checkOrigin(origin, callback) {
        // Allow same-origin / curl / server-to-server requests with no Origin header
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} not allowed by CORS policy.`));
      },
      credentials: true
    })
  );

  // General API rate limiter
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 5000 : 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please slow down and try again.' }
  });
  app.use('/api/', apiLimiter);

  // Body & cookie parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Health Check endpoint (truthfully reports DB status)
  app.get('/api/health', (req, res) => {
    const db = getDBStatus();
    const statusCode = db.connected ? 200 : 503;
    res.status(statusCode).json({
      success: db.connected,
      service: 'ScholarTrack / ScholarSathi REST API',
      timestamp: new Date().toISOString(),
      database: db
    });
  });

  // Public metadata endpoint (all 28 states + 8 UTs)
  app.get('/api/meta/states', (req, res) => {
    res.json({
      success: true,
      count: ALL_STATES_AND_UTS.length,
      data: ALL_STATES_AND_UTS
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/scholarships', scholarshipRoutes);
  app.use('/api/eligibility', eligibilityRoutes);
  app.use('/api/saved-scholarships', savedScholarshipRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/sources', sourceRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/admin', adminRoutes);

  // 404 handler for unknown /api/* routes
  app.use(notFoundHandler);

  // Serve existing frontend static files from project root (safely ignoring /backend)
  const frontendRoot = path.join(__dirname, '..');
  app.use((req, res, next) => {
    if (req.path.startsWith('/backend') || req.path.includes('.env')) {
      return res.status(403).send('Forbidden');
    }
    next();
  });
  app.use(express.static(frontendRoot, { dotfiles: 'ignore' }));

  // Global error handler
  app.use(errorHandler);

  return app;
}

const app = createApp();

// Only bind HTTP port when executed directly (allows importing app in tests)
if (require.main === module) {
  const PORT = parseInt(process.env.PORT, 10) || 5000;
  (async () => {
    await connectDB();

    // Optional: auto-seed ONLY when running in-memory fallback so classroom demo works out of the box
    if (getDBStatus().mode === 'in-memory') {
      const { seedDatabase } = require('./seed/seed');
      await seedDatabase({ closeAfter: false });
    }

    if (process.env.NODE_ENV !== 'test') {
      startSourceReviewScheduler();
    }

    app.listen(PORT, () => {
      console.log(`========================================================`);
      console.log(` ScholarTrack / ScholarSathi Server running!`);
      console.log(` Website URL : http://localhost:${PORT}`);
      console.log(` API Health  : http://localhost:${PORT}/api/health`);
      console.log(` DB Status   : ${getDBStatus().connected ? 'CONNECTED (' + getDBStatus().mode + ')' : 'DISCONNECTED'}`);
      console.log(`========================================================`);
    });
  })();
}

module.exports = { app, createApp };
