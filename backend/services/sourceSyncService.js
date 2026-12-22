/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Scheduled Data-Review & Source Sync Service
 *
 * Honesty & Compliance Rules:
 * - Never scrapes protected sites, bypasses CAPTCHAs, or violates portal ToS.
 * - For sources with an officially provided public JSON apiEndpoint, performs
 *   a safe health/reachability check with timeout and graceful error handling.
 * - For manually maintained portals (no public API), checks lastVerificationDate
 *   and flags records older than 60 days as needing admin verification review.
 * ==========================================================================
 */

const cron = require('node-cron');
const ScholarshipSource = require('../models/ScholarshipSource');
const Scholarship = require('../models/Scholarship');
const { getDBStatus } = require('../config/db');
const { isSafeHttpUrl } = require('../utils/safeHelpers');

const STALE_DAYS_THRESHOLD = 60;

async function runSourceReviewCycle() {
  if (!getDBStatus().connected) {
    return { skipped: true, reason: 'Database not connected' };
  }

  const now = new Date();
  const staleCutoff = new Date(now.getTime() - STALE_DAYS_THRESHOLD * 24 * 60 * 60 * 1000);

  const sources = await ScholarshipSource.find({});
  let apiChecked = 0;
  let apiReachable = 0;
  let apiFailed = 0;
  let manualMarkedPending = 0;

  for (const src of sources) {
    // Only call an endpoint if it was explicitly configured as an official public API
    if (src.apiEndpoint && isSafeHttpUrl(src.apiEndpoint)) {
      apiChecked++;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(src.apiEndpoint, {
          method: 'HEAD',
          signal: controller.signal
        });
        clearTimeout(timer);

        if (resp.ok) {
          src.integrationStatus = 'API Connected';
          src.lastSuccessfulUpdate = now;
          apiReachable++;
        } else {
          src.integrationStatus = 'Source Unavailable';
          src.notes = `Last automated API check returned HTTP ${resp.status} at ${now.toISOString()}.`;
          apiFailed++;
        }
        await src.save();
      } catch (err) {
        src.integrationStatus = 'Source Unavailable';
        src.notes = `Last automated API check failed (${err.message}) at ${now.toISOString()}.`;
        await src.save();
        apiFailed++;
      }
    } else if (
      src.integrationStatus === 'Manually Updated' &&
      src.lastVerificationDate &&
      new Date(src.lastVerificationDate) < staleCutoff
    ) {
      src.integrationStatus = 'Verification Pending';
      await src.save();
      manualMarkedPending++;
    }
  }

  // Flag expired scholarships where lastDate has clearly passed
  const expiredResult = await Scholarship.updateMany(
    {
      lastDate: { $ne: null, $lt: now },
      verificationStatus: { $ne: 'Expired' }
    },
    { $set: { verificationStatus: 'Expired' } }
  );

  return {
    checkedAt: now.toISOString(),
    totalSources: sources.length,
    apiChecked,
    apiReachable,
    apiFailed,
    manualMarkedPending,
    scholarshipsMarkedExpired: expiredResult.modifiedCount || 0
  };
}

let scheduledTask = null;

function startSourceReviewScheduler() {
  const cronExpr = process.env.SOURCE_REVIEW_CRON || '0 3 * * *';
  if (!cron.validate(cronExpr)) {
    console.warn(`[SourceSync] Invalid cron expression "${cronExpr}". Scheduler not started.`);
    return null;
  }

  scheduledTask = cron.schedule(cronExpr, async () => {
    try {
      const summary = await runSourceReviewCycle();
      console.log('[SourceSync] Scheduled review finished:', JSON.stringify(summary));
    } catch (err) {
      console.error('[SourceSync] Scheduled review error:', err.message);
    }
  });

  console.log(`[SourceSync] Daily source-review scheduler active (${cronExpr}).`);
  return scheduledTask;
}

module.exports = {
  runSourceReviewCycle,
  startSourceReviewScheduler
};
