/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Document Guidance & Checklist Controller
 * Loads master guides from GET /api/documents and saves personal statuses
 * (Pending / Ready / Uploaded) to MongoDB via PUT /api/documents/checklist.
 * Never marks self-uploaded documents as "Verified".
 * ==========================================================================
 */

let allDocs = [];
let eDistrictPortals = [];
let activeCategory = 'All';
let activeSearch = '';

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('documentCardsContainer')) return;
  if (window._authLoadedPromise) await window._authLoadedPromise;
  initFilters();
  await loadDocuments();
});

async function loadDocuments() {
  const container = document.getElementById('documentCardsContainer');
  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading document guides...</div>`;

  const res = await apiClient.getDocuments();
  if (!res.success) {
    container.innerHTML = `<div class="empty-state-box"><h3>Could Not Load Document Guides</h3><p>${escapeHtml(res.message)}</p></div>`;
    return;
  }

  allDocs = res.data || [];
  eDistrictPortals = res.eDistrictPortals || [];
  renderDocs();
  updateReadinessMeter();
  renderEDistrictLinks();
}

function renderDocs() {
  const container = document.getElementById('documentCardsContainer');
  let list = allDocs;
  if (activeCategory !== 'All') {
    list = list.filter((d) => d.category === activeCategory);
  }
  if (activeSearch) {
    const q = activeSearch.toLowerCase();
    list = list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.whyRequired.toLowerCase().includes(q) ||
        d.issuingAuthority.toLowerCase().includes(q)
    );
  }

  if (!list.length) {
    container.innerHTML = `<div class="empty-state-box"><h4>No Documents Match</h4><p>Try a different keyword or select "All".</p></div>`;
    return;
  }

  container.innerHTML = list
    .map((doc) => {
      const status = doc.userStatus?.status || 'Pending';
      const badgeCls =
        status === 'Verified'
          ? 'badge-success'
          : status === 'Uploaded'
          ? 'badge-info'
          : status === 'Ready'
          ? 'badge-success'
          : 'badge-warning';

      return `
        <div class="document-guide-card" style="background:white; border:1px solid var(--color-gray-200); border-radius:var(--radius-xl); padding:var(--space-6); margin-bottom:var(--space-5); box-shadow:var(--shadow-sm);">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:12px;">
            <div>
              <div class="flex items-center gap-2 flex-wrap" style="margin-bottom:6px;">
                <span class="badge badge-primary">${escapeHtml(doc.category)}</span>
                <span class="badge ${doc.isMandatoryDefault ? 'badge-danger' : 'badge-neutral'}">${doc.isMandatoryDefault ? 'Generally Mandatory' : 'Scheme-Specific / Optional'}</span>
                <span class="badge ${badgeCls}">${escapeHtml(status)}${status === 'Uploaded' ? ' (Not Verified)' : ''}</span>
              </div>
              <h3 style="font-size:var(--text-xl); font-weight:700; color:var(--color-gray-900);">${escapeHtml(doc.name)}</h3>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              <select class="form-select" style="width:auto; font-size:var(--text-xs); padding:6px 10px;"
                      onchange="updateDocStatus('${escapeHtml(doc.docKey)}', '${escapeHtml(doc.name).replace(/'/g, '')}', this.value)"
                      aria-label="Document status">
                <option value="Pending" ${status === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Ready" ${status === 'Ready' ? 'selected' : ''}>Ready</option>
                <option value="Uploaded" ${status === 'Uploaded' ? 'selected' : ''}>Uploaded (Self-marked)</option>
                ${status === 'Verified' ? '<option value="Verified" selected>Verified (Admin)</option>' : ''}
              </select>
            </div>
          </div>

          <div style="background:var(--color-primary-25); border:1px solid var(--color-primary-100); border-radius:var(--radius-md); padding:10px 14px; margin-bottom:12px; font-size:var(--text-sm);">
            <strong>Where to Obtain:</strong> ${escapeHtml(doc.whereToObtain)}
            ${doc.officialUrl ? ` &bull; <a href="${safeUrl(doc.officialUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--color-primary-600); font-weight:600;">Official Portal &nearr;</a>` : ''}
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; font-size:var(--text-sm); margin-bottom:12px;">
            <div><strong>Why Required:</strong> ${escapeHtml(doc.whyRequired)}</div>
            <div><strong>Issuing Authority:</strong> ${escapeHtml(doc.issuingAuthority)}</div>
            <div><strong>Validity:</strong> ${escapeHtml(doc.validityPeriod)}</div>
          </div>

          <div style="margin-bottom:10px;">
            <strong style="font-size:var(--text-sm);">Steps:</strong>
            <ol style="list-style:decimal; padding-left:20px; font-size:var(--text-sm); color:var(--color-gray-700); line-height:1.6;">
              ${(doc.steps || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ol>
          </div>

          ${(doc.commonMistakes || []).length ? `
            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:var(--radius-md); padding:10px 14px; font-size:var(--text-xs); color:#92400e;">
              <strong>Common Mistakes to Avoid:</strong>
              <ul style="list-style:disc; padding-left:18px; margin-top:4px;">
                ${doc.commonMistakes.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
              </ul>
            </div>` : ''}
        </div>`;
    })
    .join('');
}

window.updateDocStatus = async function updateDocStatus(docKey, docName, status) {
  if (!window.currentUser) {
    showToast('Login Required', 'Please log in to save your personal document checklist.', 'warning');
    return setTimeout(() => (window.location.href = 'login.html?next=documents.html'), 700);
  }
  const res = await apiClient.updateDocumentChecklist({ docKey, docName, status });
  if (res.success) {
    const doc = allDocs.find((d) => d.docKey === docKey);
    if (doc) doc.userStatus = { ...(doc.userStatus || {}), status };
    renderDocs();
    updateReadinessMeter();
    showToast('Saved', res.message, 'success');
  } else {
    showToast('Error', res.message, 'error');
    renderDocs();
  }
};

function updateReadinessMeter() {
  const total = allDocs.length || 1;
  const ready = allDocs.filter((d) => ['Ready', 'Uploaded', 'Verified'].includes(d.userStatus?.status)).length;
  const verified = allDocs.filter((d) => d.userStatus?.status === 'Verified').length;
  const pct = Math.round((ready / total) * 100);

  const bar = document.getElementById('readinessProgressBar');
  const txt = document.getElementById('readinessPercentageText');
  const frac = document.getElementById('readinessFractionText');
  if (bar) bar.style.width = `${pct}%`;
  if (txt) txt.textContent = `${pct}% Prepared (${ready}/${total})`;
  if (frac) {
    frac.textContent = window.currentUser
      ? `${ready} Ready/Uploaded • ${total - ready} Pending • ${verified} Officially Verified`
      : 'Log in to save your personal checklist progress to MongoDB.';
  }
}

function renderEDistrictLinks() {
  const container = document.getElementById('eDistrictLinksGrid');
  if (!container || !eDistrictPortals.length) return;
  container.innerHTML = eDistrictPortals
    .map(
      (p) => `
        <a href="${safeUrl(p.url)}" target="_blank" rel="noopener noreferrer"
           style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:white; border:1px solid var(--color-gray-200); border-radius:var(--radius-lg); color:var(--color-gray-800); font-size:var(--text-sm);">
          <span><strong>${escapeHtml(p.state)}</strong><br><span style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(p.portal)}</span></span>
          <span style="color:var(--color-primary-600); font-weight:700;">&nearr;</span>
        </a>`
    )
    .join('');
}

function initFilters() {
  document.querySelectorAll('.doc-filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.doc-filter-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategory = tab.dataset.category || 'All';
      renderDocs();
    });
  });
  const input = document.getElementById('docSearchInput');
  if (input) {
    input.addEventListener('input', (e) => {
      activeSearch = e.target.value.trim();
      renderDocs();
    });
  }
}

window.printDocumentChecklist = () => window.print();
