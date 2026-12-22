/**
 * Saved Scholarships Page Controller (Protected)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('savedListContainer');
  if (!container) return;
  const user = await requireAuthPage();
  if (!user) return;
  await loadSavedPage();
});

async function loadSavedPage() {
  const container = document.getElementById('savedListContainer');
  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading your saved scholarships...</div>`;

  const res = await apiClient.getSavedScholarships();
  if (!res.success) {
    container.innerHTML = `<div class="empty-state-box"><h3>Error</h3><p>${escapeHtml(res.message)}</p></div>`;
    return;
  }

  const list = res.data || [];
  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state-box">
        <h3>No Saved Scholarships Yet</h3>
        <p>Browse India's scholarship directory and bookmark schemes to keep track of them here.</p>
        <a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Explore Scholarships</a>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="grid grid-cols-1" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:var(--space-5);">
    ${list
      .map(({ savedId, savedAt, scholarship: sch }) => `
        <article class="scholarship-card">
          <div class="card-top">
            <div class="card-provider-info">
              <span class="badge badge-primary">${escapeHtml(sch.providerCategory)}</span>
              ${getDeadlineBadgeHtml(sch)}
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="removeSavedItem('${escapeHtml(savedId)}')">Remove</button>
          </div>
          <h3 class="card-title"><a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}">${escapeHtml(sch.name)}</a></h3>
          <div style="font-size:var(--text-xs); color:var(--color-gray-500); margin-bottom:10px;">
            ${escapeHtml(sch.provider)} &bull; Saved on ${escapeHtml(formatDateIN(savedAt))}
          </div>
          <div class="card-details-box">
            <div><div class="detail-item-title">Amount</div><div class="detail-item-value">${escapeHtml(sch.scholarshipAmount)}</div></div>
            <div><div class="detail-item-title">Deadline</div><div class="detail-item-value deadline">${escapeHtml(sch.lastDateFormatted || 'Not Verified')}</div></div>
          </div>
          <div class="card-actions">
            <a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}" class="btn btn-secondary btn-sm">Details</a>
            <button type="button" class="btn btn-outline btn-sm" onclick="startTrackingFromSaved('${escapeHtml(sch._id)}')">+ Track Application</button>
          </div>
        </article>`)
      .join('')}
  </div>`;
}

window.removeSavedItem = async function removeSavedItem(savedId) {
  const res = await apiClient.removeSavedScholarship(savedId);
  showToast(res.success ? 'Removed' : 'Error', res.message, res.success ? 'info' : 'error');
  if (res.success) loadSavedPage();
};

window.startTrackingFromSaved = async function startTrackingFromSaved(scholarshipId) {
  const res = await apiClient.createApplication({ scholarshipId });
  showToast(res.success ? 'Added to My Applications' : 'Error', res.message, res.success ? 'success' : 'error');
};
