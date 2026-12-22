/**
 * State-Wise & Official Data Sources Directory Controller
 * Displays Central + all 28 States + all 8 UTs + Private portals with
 * truthful API integration status (never pretends manual data is live API).
 */

let allSources = [];

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('sourcesDirectoryGrid');
  if (!container) return;

  await loadSources();
  document.getElementById('sourceTypeFilter')?.addEventListener('change', renderSources);
  document.getElementById('sourceSearchInput')?.addEventListener('input', renderSources);
});

async function loadSources() {
  const container = document.getElementById('sourcesDirectoryGrid');
  container.innerHTML = `<div class="loading-state" style="grid-column:1/-1;"><div class="spinner"></div>Loading official portal directory...</div>`;
  const res = await apiClient.getSources();
  if (!res.success) {
    container.innerHTML = `<div class="empty-state-box" style="grid-column:1/-1;"><h3>Could Not Load Sources</h3><p>${escapeHtml(res.message)}</p></div>`;
    return;
  }
  allSources = res.data || [];
  renderSources();
}

function renderSources() {
  const container = document.getElementById('sourcesDirectoryGrid');
  const typeVal = document.getElementById('sourceTypeFilter')?.value || 'All';
  const q = (document.getElementById('sourceSearchInput')?.value || '').trim().toLowerCase();

  let list = allSources;
  if (typeVal !== 'All') list = list.filter((s) => s.regionType === typeVal);
  if (q) {
    list = list.filter(
      (s) =>
        s.stateOrRegion.toLowerCase().includes(q) ||
        s.portalName.toLowerCase().includes(q) ||
        (s.notes || '').toLowerCase().includes(q)
    );
  }

  const countEl = document.getElementById('sourcesCount');
  if (countEl) countEl.textContent = `Showing ${list.length} official portals & data sources`;

  container.innerHTML = list
    .map((src) => {
      const isStateOrUt = src.regionType === 'State' || src.regionType === 'Union Territory';
      const searchHref = isStateOrUt
        ? `scholarships.html?state=${encodeURIComponent(src.stateOrRegion)}`
        : src.regionType === 'Private / Foundation'
        ? `scholarships.html?type=${encodeURIComponent('Private / CSR,NGO / Foundation / Trust,Bank Education Scholarship,University / College')}`
        : `scholarships.html?type=${encodeURIComponent('Central Government,NSP Scheme')}`;

      return `
        <article class="state-source-card">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="badge badge-primary">${escapeHtml(src.regionType)}</span>
            ${getVerificationBadgeHtml(src.integrationStatus)}
          </div>
          <h3 style="font-size:var(--text-lg); font-weight:700; color:var(--color-gray-900);">${escapeHtml(src.stateOrRegion)}</h3>
          <div style="font-size:var(--text-sm); font-weight:600; color:var(--color-primary-700);">${escapeHtml(src.portalName)}</div>
          <div style="font-size:var(--text-xs); color:var(--color-gray-600); line-height:1.5;">
            <div><strong>Source Type:</strong> ${escapeHtml(src.dataSourceType)}</div>
            <div><strong>API Endpoint:</strong> ${src.apiEndpoint ? escapeHtml(src.apiEndpoint) : 'None (No public open API)'}</div>
            <div><strong>Last Verified:</strong> ${escapeHtml(formatDateIN(src.lastVerificationDate))}</div>
            ${isStateOrUt ? `<div><strong>Database Records:</strong> ${src.stateSchemeCount || 0} state/UT + ${src.allIndiaSchemeCount || 0} All-India schemes</div>` : ''}
          </div>
          ${src.notes ? `<p style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(src.notes)}</p>` : ''}
          <div class="flex gap-2" style="margin-top:auto; padding-top:8px;">
            <a href="${searchHref}" class="btn btn-primary btn-sm" style="flex:1;">View Schemes</a>
            <a href="${safeUrl(src.officialPortalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Portal &nearr;</a>
          </div>
        </article>`;
    })
    .join('');
}
