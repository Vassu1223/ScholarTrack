/**
 * My Applications & 10-Stage Application Tracker Controller (Protected)
 * All manual student updates are explicitly labeled "User Updated".
 */

let trackedApps = [];
let trackerStages = [];

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('applicationsListContainer');
  if (!container) return;
  const user = await requireAuthPage();
  if (!user) return;
  await loadApplicationsPage();
});

async function loadApplicationsPage() {
  const container = document.getElementById('applicationsListContainer');
  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading your tracked applications...</div>`;

  const res = await apiClient.getApplications();
  if (!res.success) {
    container.innerHTML = `<div class="empty-state-box"><h3>Error</h3><p>${escapeHtml(res.message)}</p></div>`;
    return;
  }

  trackedApps = res.data || [];
  trackerStages = res.stages || window.APPLICATION_STAGE_LIST || [];

  if (!trackedApps.length) {
    container.innerHTML = `
      <div class="empty-state-box">
        <h3>No Applications Tracked Yet</h3>
        <p>Add any scholarship from its Details page to track all 10 stages from selection to disbursement.</p>
        <a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Browse Scholarships</a>
      </div>`;
    return;
  }

  container.innerHTML = trackedApps
    .map((app) => {
      const sch = app.scholarship || {};
      const currentIdx = trackerStages.indexOf(app.currentStage);

      const pills = trackerStages
        .map((stage, idx) => {
          let cls = '';
          if (stage === 'Rejected' && app.currentStage === 'Rejected') cls = 'rejected';
          else if (idx < currentIdx && app.currentStage !== 'Rejected') cls = 'done';
          else if (stage === app.currentStage) cls = 'current';
          return `<span class="stage-pill ${cls}">${idx + 1}. ${escapeHtml(stage)}</span>`;
        })
        .join('');

      const timelineHtml = (app.timeline || [])
        .slice()
        .reverse()
        .map(
          (ev) => `
            <div class="stage-timeline-item">
              <div style="font-size:var(--text-xs); font-weight:700; color:var(--color-gray-900);">
                ${escapeHtml(ev.stage)}
                <span class="badge badge-info" style="font-size:10px; margin-left:6px;">${escapeHtml(ev.sourceLabel)}</span>
              </div>
              <div style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(formatDateIN(ev.updatedAt))}${ev.note ? ` — ${escapeHtml(ev.note)}` : ''}</div>
            </div>`
        )
        .join('');

      return `
        <article class="timeline-card" style="margin-bottom:20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
            <div>
              <div class="flex items-center gap-2 flex-wrap" style="margin-bottom:6px;">
                <span class="badge badge-primary">${escapeHtml(app.currentStage)}</span>
                <span class="badge badge-info">${escapeHtml(app.statusVerificationLabel)}</span>
                ${app.applicationReference ? `<span class="badge badge-neutral">Ref: ${escapeHtml(app.applicationReference)}</span>` : ''}
              </div>
              <h3 style="font-size:var(--text-lg); font-weight:700;">
                <a href="scholarship-details.html?id=${encodeURIComponent(sch._id || '')}">${escapeHtml(sch.name || 'Scholarship')}</a>
              </h3>
              <div style="font-size:var(--text-xs); color:var(--color-gray-500);">
                Applied Date: ${escapeHtml(app.appliedDate ? formatDateIN(app.appliedDate) : 'Not entered')}
                &bull; Last Updated: ${escapeHtml(formatDateIN(app.updatedAt))}
              </div>
            </div>
            <div class="flex gap-2">
              <a href="${safeUrl(sch.officialApplyUrl || sch.officialWebsite)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Official Portal &nearr;</a>
              <button type="button" class="btn btn-danger btn-sm" onclick="removeTrackedApp('${escapeHtml(app._id)}')">Remove</button>
            </div>
          </div>

          <div class="stage-progress-pills">${pills}</div>

          <div style="background:var(--color-primary-25); border:1px solid var(--color-primary-100); border-radius:var(--radius-md); padding:10px 14px; font-size:var(--text-xs); margin-bottom:14px;">
            <strong>Next Step:</strong> ${escapeHtml(app.nextStep || 'Check official portal instructions.')}
          </div>

          <form onsubmit="handleUpdateApp(event, '${escapeHtml(app._id)}')" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px; align-items:end; background:var(--color-gray-50); padding:12px; border-radius:var(--radius-lg); border:1px solid var(--color-gray-200);">
            <div>
              <label class="form-label" style="font-size:11px;">Update Stage (User Updated)</label>
              <select name="currentStage" class="form-select" style="font-size:var(--text-xs); padding:7px 10px;">
                ${trackerStages.map((st) => `<option value="${escapeHtml(st)}" ${st === app.currentStage ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Portal Reference / App ID (No Passwords!)</label>
              <input name="applicationReference" class="form-input" style="font-size:var(--text-xs); padding:7px 10px;" value="${escapeHtml(app.applicationReference || '')}" placeholder="e.g. NSP-2026-XXXXX">
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Applied Date</label>
              <input name="appliedDate" type="date" class="form-input" style="font-size:var(--text-xs); padding:7px 10px;" value="${app.appliedDate ? new Date(app.appliedDate).toISOString().split('T')[0] : ''}">
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Notes</label>
              <input name="notes" class="form-input" style="font-size:var(--text-xs); padding:7px 10px;" value="${escapeHtml(app.notes || '')}" placeholder="Optional personal note">
            </div>
            <div>
              <button type="submit" class="btn btn-primary btn-sm btn-block">Save Update</button>
            </div>
          </form>

          <details style="margin-top:12px;">
            <summary style="font-size:var(--text-xs); font-weight:700; color:var(--color-primary-700); cursor:pointer;">View Timeline History (${(app.timeline || []).length} events)</summary>
            <div class="stage-timeline">${timelineHtml}</div>
          </details>
        </article>`;
    })
    .join('');
}

window.handleUpdateApp = async function handleUpdateApp(event, appId) {
  event.preventDefault();
  const fd = new FormData(event.target);
  const payload = {
    currentStage: fd.get('currentStage'),
    applicationReference: fd.get('applicationReference'),
    appliedDate: fd.get('appliedDate') || null,
    notes: fd.get('notes')
  };
  const res = await apiClient.updateApplication(appId, payload);
  showToast(res.success ? 'Updated (User Updated)' : 'Error', res.message, res.success ? 'success' : 'error');
  if (res.success) loadApplicationsPage();
};

window.removeTrackedApp = async function removeTrackedApp(appId) {
  if (!confirm('Remove this application from your tracker?')) return;
  const res = await apiClient.deleteApplication(appId);
  showToast(res.success ? 'Removed' : 'Error', res.message, res.success ? 'info' : 'error');
  if (res.success) loadApplicationsPage();
};
