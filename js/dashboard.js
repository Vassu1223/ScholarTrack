/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Protected Student Dashboard Controller
 * ALL numbers, matches, saved schemes, applications, documents, notifications,
 * and recent activity come from authenticated user's MongoDB records.
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('dashStudentName')) return;

  const user = await requireAuthPage();
  if (!user) return;

  initDashboardTabs();
  await loadDashboardData();
});

function initDashboardTabs() {
  document.querySelectorAll('.dashboard-nav-item[data-tab], .mobile-tab-btn[data-tab]').forEach((item) => {
    item.addEventListener('click', () => {
      const tab = item.dataset.tab;
      document.querySelectorAll('.dashboard-nav-item[data-tab], .mobile-tab-btn[data-tab]').forEach((i) => {
        i.classList.toggle('active', i.dataset.tab === tab);
      });
      document.querySelectorAll('.dashboard-tab-pane').forEach((pane) => {
        pane.style.display = pane.id === `tabPane-${tab}` ? 'block' : 'none';
      });
    });
  });
}

async function loadDashboardData() {
  const res = await apiClient.getDashboardSummary();
  if (!res.success || !res.data) {
    showToast('Dashboard Error', res.message || 'Could not load dashboard data.', 'error');
    return;
  }

  const { user, stats, topMatches, savedScholarships, applications, upcomingDeadlines, recentActivity, notifications } = res.data;

  // Profile header
  document.getElementById('dashAvatar').textContent = (user.fullName || 'S').charAt(0).toUpperCase();
  document.getElementById('dashStudentName').textContent = user.fullName;
  document.getElementById('dashStudentCourse').textContent = `${user.course || 'Course not set'} ${user.previousMarks !== null ? `| ${user.previousMarks}%` : ''}`;
  document.getElementById('dashStudentState').textContent = user.state || 'Not set';
  document.getElementById('dashStudentCat').textContent = user.category || 'Not set';
  document.getElementById('dashStudentIncome').textContent =
    user.annualFamilyIncome !== null && user.annualFamilyIncome !== undefined
      ? `₹${Number(user.annualFamilyIncome).toLocaleString('en-IN')}/yr`
      : 'Not set';

  // Stats
  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setText('statMatchedCount', stats.totalMatchingCount);
  setText('statMatchedCardVal', stats.eligibleCount);
  setText('statTotalMatchVal', stats.totalMatchingCount);
  setText('statSavedCount', stats.savedCount);
  setText('statSavedCardVal', stats.savedCount);
  setText('statActiveApps', stats.activeApplicationsCount);
  setText('statActiveAppsCard', stats.activeApplicationsCount);
  setText('statUpcomingCard', stats.upcomingDeadlinesCount);
  setText('statDocsReady', `${stats.documentsReadyCount}/${stats.documentsTotalCount}`);
  setText('dashUnreadNotifCount', stats.unreadNotificationsCount);

  // Upcoming deadlines alert container
  const dlBox = document.getElementById('dashDeadlineAlertsContainer');
  if (dlBox) {
    if (upcomingDeadlines.length) {
      dlBox.innerHTML = `
        <div class="alert-banner warning" style="flex-direction:column; gap:8px;">
          <div style="font-weight:800;">Upcoming Verified Deadlines (${upcomingDeadlines.length})</div>
          ${upcomingDeadlines
            .map(
              (s) =>
                `<div style="display:flex; justify-content:space-between; width:100%; flex-wrap:wrap; gap:8px; font-size:var(--text-xs); background:white; padding:8px 12px; border-radius:8px; border:1px solid #fde68a;">
                  <span><strong>${escapeHtml(s.name)}</strong> &bull; ${escapeHtml(s.lastDateFormatted)} (${s.daysRemaining}d left)</span>
                  <a href="scholarship-details.html?id=${encodeURIComponent(s._id)}" style="color:var(--color-primary-600); font-weight:700;">View &rarr;</a>
                </div>`
            )
            .join('')}
        </div>`;
    } else {
      dlBox.innerHTML = `
        <div class="alert-banner info">
          <div>No verified upcoming deadlines are currently flagged. Many portals announce dates seasonally — always check official links on your saved schemes.</div>
        </div>`;
    }
  }

  // Matches
  const matchBox = document.getElementById('dashMatchedList');
  if (matchBox) {
    if (!topMatches.length) {
      matchBox.innerHTML = `<div class="empty-state-box"><h4>No Matches Yet</h4><p>Complete your profile (category, income, marks, education level) to see accurate matches.</p><a href="profile.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Update Profile</a></div>`;
    } else {
      matchBox.innerHTML = topMatches
        .map(({ scholarship: sch, evaluation: ev }) => {
          const badgeCls = ev.status === 'Eligible' ? 'badge-success' : 'badge-warning';
          return `
            <div class="scholarship-card" style="margin-bottom:14px;">
              <div class="card-top">
                <div class="card-provider-info">
                  <span class="badge ${badgeCls}">${escapeHtml(ev.status)}</span>
                  <span class="badge badge-primary">${escapeHtml(sch.providerCategory)}</span>
                  <span class="card-provider-name">${escapeHtml(sch.stateApplicability)}</span>
                </div>
                ${getDeadlineBadgeHtml(sch)}
              </div>
              <h3 class="card-title"><a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}">${escapeHtml(sch.name)}</a></h3>
              <p style="font-size:var(--text-xs); color:var(--color-gray-600); margin-bottom:10px;">${escapeHtml(ev.summaryReason)}</p>
              <div class="card-actions">
                <a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}" class="btn btn-secondary btn-sm">View Details</a>
                <button type="button" class="btn btn-outline btn-sm" onclick="dashSaveScheme('${escapeHtml(sch._id)}')">Save</button>
              </div>
            </div>`;
        })
        .join('');
    }
  }

  // Saved
  const savedBox = document.getElementById('dashSavedList');
  if (savedBox) {
    if (!savedScholarships.length) {
      savedBox.innerHTML = `<div class="empty-state-box"><h4>No Saved Scholarships</h4><p>Save schemes from the search page to track deadlines here.</p><a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Search Scholarships</a></div>`;
    } else {
      savedBox.innerHTML = savedScholarships
        .map(
          (item) => `
            <div class="scholarship-card" style="margin-bottom:12px;">
              <div class="flex justify-between items-center flex-wrap gap-2">
                <div>
                  <a href="scholarship-details.html?id=${encodeURIComponent(item.scholarship._id)}" style="font-weight:700; color:var(--color-gray-900);">${escapeHtml(item.scholarship.name)}</a>
                  <div style="font-size:var(--text-xs); color:var(--color-gray-500);">${escapeHtml(item.scholarship.provider)} &bull; ${escapeHtml(item.scholarship.lastDateFormatted || 'Not Verified')}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="dashRemoveSaved('${escapeHtml(item.savedId)}')">Remove</button>
              </div>
            </div>`
        )
        .join('');
    }
  }

  // Applications
  const appsBox = document.getElementById('dashApplicationList');
  if (appsBox) {
    if (!applications.length) {
      appsBox.innerHTML = `<div class="empty-state-box"><h4>No Tracked Applications Yet</h4><p>Open any scholarship and click "Add to My Applications" to track all 10 stages.</p><a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Browse Scholarships</a></div>`;
    } else {
      appsBox.innerHTML = applications
        .map(
          (app) => `
            <div class="timeline-card" style="margin-bottom:14px;">
              <div class="flex justify-between items-center flex-wrap gap-2">
                <div>
                  <h4 style="font-weight:700;">${escapeHtml(app.scholarship.name)}</h4>
                  <div style="font-size:var(--text-xs); color:var(--color-gray-500);">
                    Stage: <strong>${escapeHtml(app.currentStage)}</strong>
                    &bull; <span class="badge badge-info">${escapeHtml(app.statusVerificationLabel)}</span>
                    &bull; Updated: ${escapeHtml(formatDateIN(app.updatedAt))}
                  </div>
                </div>
                <a href="applications.html" class="btn btn-outline btn-sm">Manage Tracker &rarr;</a>
              </div>
            </div>`
        )
        .join('');
    }
  }

  // Recent Activity & Notifications
  const actBox = document.getElementById('dashActivityList');
  if (actBox) {
    if (!recentActivity.length) {
      actBox.innerHTML = `<p style="font-size:var(--text-sm); color:var(--color-gray-500);">No recent activity yet. Start by checking eligibility or saving a scholarship!</p>`;
    } else {
      actBox.innerHTML = recentActivity
        .map(
          (a) => `
            <div style="padding:10px 0; border-bottom:1px solid var(--color-gray-100); display:flex; justify-content:space-between; gap:12px; font-size:var(--text-sm);">
              <div><strong>${escapeHtml(a.title)}</strong><br><span style="font-size:var(--text-xs); color:var(--color-gray-500);">${escapeHtml(a.subtitle)}</span></div>
              <span style="font-size:11px; color:var(--color-gray-400); white-space:nowrap;">${escapeHtml(formatDateIN(a.timestamp))}</span>
            </div>`
        )
        .join('');
    }
  }

  const notifBox = document.getElementById('dashNotificationsList');
  if (notifBox) {
    if (!notifications.length) {
      notifBox.innerHTML = `<p style="font-size:var(--text-sm); color:var(--color-gray-500);">No notifications right now.</p>`;
    } else {
      notifBox.innerHTML = notifications
        .map(
          (n) => `
            <div style="padding:10px 12px; border-radius:8px; margin-bottom:8px; background:${n.isRead ? 'var(--color-gray-50)' : '#eff6ff'}; border:1px solid ${n.isRead ? 'var(--color-gray-200)' : '#bfdbfe'}; display:flex; justify-content:space-between; gap:12px;">
              <div>
                <div style="font-size:var(--text-sm); font-weight:700;">${escapeHtml(n.title)}</div>
                <div style="font-size:var(--text-xs); color:var(--color-gray-600);">${escapeHtml(n.message)}</div>
              </div>
              ${!n.isRead ? `<button type="button" class="btn btn-secondary btn-sm" onclick="markNotifRead('${escapeHtml(n._id)}')">Mark Read</button>` : ''}
            </div>`
        )
        .join('');
    }
  }
}

window.dashSaveScheme = async function dashSaveScheme(id) {
  const res = await apiClient.saveScholarship(id);
  showToast(res.success ? 'Saved' : 'Error', res.message, res.success ? 'success' : 'error');
  if (res.success) loadDashboardData();
};

window.dashRemoveSaved = async function dashRemoveSaved(savedId) {
  const res = await apiClient.removeSavedScholarship(savedId);
  showToast(res.success ? 'Removed' : 'Error', res.message, res.success ? 'info' : 'error');
  if (res.success) loadDashboardData();
};

window.markNotifRead = async function markNotifRead(id) {
  await apiClient.markNotificationRead(id);
  loadDashboardData();
};

window.markAllNotifsRead = async function markAllNotifsRead() {
  await apiClient.markAllNotificationsRead();
  loadDashboardData();
};
