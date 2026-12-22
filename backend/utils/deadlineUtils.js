/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Deadline Calculation Utility
 * Automatically computes truthful deadline statuses from current system date.
 *
 * Status labels:
 * - "Upcoming"              : Opening date is in the future
 * - "Open"                  : Currently accepting applications (> 15 days left)
 * - "Closing Soon"          : Open and 0 to 15 days remaining
 * - "Closed"                : Last date has passed
 * - "Deadline Not Verified" : Official deadline date is unknown/unavailable
 * ==========================================================================
 */

const DAY_MS = 1000 * 60 * 60 * 24;

function parseDateSafe(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDateIndian(date) {
  if (!date) return 'Not Verified';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * Compute dynamic deadline status for a scholarship record
 * @param {Object} scholarship - Mongoose doc or plain object
 * @param {Date} [referenceDate=new Date()] - Current date (injectable for unit tests)
 */
function computeDeadlineInfo(scholarship, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  const openDate = parseDateSafe(scholarship.openingDate);
  const lastDate = parseDateSafe(scholarship.lastDate);
  const isDeadlineExtended = Boolean(scholarship.deadlineExtended);

  // If no verified last date exists, be honest and mark unverified
  if (!lastDate) {
    return {
      deadlineStatus: 'Deadline Not Verified',
      daysRemaining: null,
      daysUntilOpen: openDate ? Math.ceil((startOfDay(openDate) - today) / DAY_MS) : null,
      openingDateFormatted: openDate ? formatDateIndian(openDate) : 'Not Verified',
      lastDateFormatted: scholarship.lastDateNote || 'Not Verified',
      isExtended: false
    };
  }

  const lastDay = startOfDay(lastDate);
  const daysRemaining = Math.round((lastDay - today) / DAY_MS);

  // Check if opening date is in the future
  if (openDate) {
    const openDay = startOfDay(openDate);
    if (today < openDay) {
      const daysUntilOpen = Math.round((openDay - today) / DAY_MS);
      return {
        deadlineStatus: 'Upcoming',
        daysRemaining,
        daysUntilOpen,
        openingDateFormatted: formatDateIndian(openDate),
        lastDateFormatted: formatDateIndian(lastDate),
        isExtended: isDeadlineExtended
      };
    }
  }

  let deadlineStatus = 'Open';
  if (daysRemaining < 0) {
    deadlineStatus = 'Closed';
  } else if (daysRemaining <= 15) {
    deadlineStatus = 'Closing Soon';
  }

  return {
    deadlineStatus,
    daysRemaining,
    daysUntilOpen: null,
    openingDateFormatted: openDate ? formatDateIndian(openDate) : 'Not Verified',
    lastDateFormatted: formatDateIndian(lastDate),
    isExtended: isDeadlineExtended
  };
}

/**
 * Enrich a scholarship plain object with computed deadline metadata
 */
function attachDeadlineInfo(scholarship, referenceDate = new Date()) {
  const obj = typeof scholarship.toObject === 'function' ? scholarship.toObject() : { ...scholarship };
  const info = computeDeadlineInfo(obj, referenceDate);
  return {
    ...obj,
    deadlineInfo: info,
    deadlineStatus: info.deadlineStatus,
    daysRemaining: info.daysRemaining,
    openingDateFormatted: info.openingDateFormatted,
    lastDateFormatted: info.lastDateFormatted
  };
}

module.exports = {
  computeDeadlineInfo,
  attachDeadlineInfo,
  formatDateIndian
};
