/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Dedicated Scholarship Details Controller
 * Loads scheme from GET /api/scholarships/:id, supports personal eligibility
 * check, saving, adding to My Applications, and document checklist review.
 * ==========================================================================
 */

let activeScholarship = null;

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('scholarshipDetailsContainer');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    container.innerHTML = `<div class="empty-state-box"><h3>No Scholarship Selected</h3><p>Please choose a scholarship from the directory.</p><a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Browse Scholarships</a></div>`;
    return;
  }

  if (window._authLoadedPromise) await window._authLoadedPromise;

  const res = await apiClient.getScholarshipById(id);
  if (!res.success || !res.data) {
    container.innerHTML = `<div class="empty-state-box"><h3>Scholarship Not Found</h3><p>${escapeHtml(res.message || 'Record unavailable.')}</p><a href="scholarships.html" class="btn btn-primary btn-sm" style="margin-top:12px;">Back to Directory</a></div>`;
    return;
  }

  activeScholarship = res.data;
  document.title = `${activeScholarship.name} | ScholarTrack`;
  renderDetails(activeScholarship);
});

function renderDetails(sch) {
  const container = document.getElementById('scholarshipDetailsContainer');
  const conditions = (sch.eligibilityConditions || []).length
    ? sch.eligibilityConditions.map((c) => `<li>${escapeHtml(c)}</li>`).join('')
    : `<li>Verify detailed eligibility rules on the official portal.</li>`;
  const docs = (sch.requiredDocuments || []).length
    ? sch.requiredDocuments
        .map(
          (d) => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:var(--color-gray-50); border:1px solid var(--color-gray-200); border-radius:var(--radius-md);">
            <span style="font-size:var(--text-sm); font-weight:600; color:var(--color-gray-800);">${escapeHtml(d)}</span>
            <a href="documents.html" style="font-size:var(--text-xs); color:var(--color-primary-600); font-weight:600;">How to obtain &rarr;</a>
          </div>`
        )
        .join('')
    : `<p style="font-size:var(--text-sm); color:var(--color-gray-600);">Refer to official notification for the required document list.</p>`;

  container.innerHTML = `
    <div style="background:white; border:1px solid var(--color-gray-200); border-radius:var(--radius-2xl); padding:var(--space-8); box-shadow:var(--shadow-sm);">
      <div class="flex items-center gap-2 flex-wrap" style="margin-bottom:12px;">
        <span class="badge badge-primary">${escapeHtml(sch.providerCategory)}</span>
        <span class="badge badge-neutral">${escapeHtml(sch.stateApplicability)}</span>
        <span class="badge badge-purple">${escapeHtml(sch.schemeType)}</span>
        ${getDeadlineBadgeHtml(sch)}
        ${getVerificationBadgeHtml(sch.verificationStatus)}
      </div>

      <h1 style="font-size:clamp(1.5rem, 2.5vw, 2.1rem); font-weight:800; color:var(--color-gray-900); margin-bottom:6px;">
        ${escapeHtml(sch.name)}
      </h1>
      <p style="font-size:var(--text-base); color:var(--color-gray-600); margin-bottom:20px;">
        Provider: <strong>${escapeHtml(sch.provider)}</strong>
      </p>

      <div class="flex items-center gap-3 flex-wrap" style="margin-bottom:24px;">
        <a href="${safeUrl(sch.officialApplyUrl || sch.officialWebsite)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
          Apply on Official Portal &nearr;
        </a>
        <button type="button" class="btn btn-outline" onclick="saveCurrentScholarship()">Save Scholarship</button>
        <button type="button" class="btn btn-secondary" onclick="trackCurrentScholarship()">+ Add to My Applications</button>
        <button type="button" class="btn btn-secondary" onclick="checkMyEligibilityHere()">Check My Eligibility</button>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px; background:var(--color-primary-25); border:1px solid var(--color-primary-100); border-radius:var(--radius-xl); padding:18px; margin-bottom:24px;">
        <div>
          <div class="detail-item-title">Scholarship Amount</div>
          <div class="detail-item-value">${escapeHtml(sch.scholarshipAmount)}</div>
        </div>
        <div>
          <div class="detail-item-title">Opening Date</div>
          <div class="detail-item-value">${escapeHtml(sch.openingDateFormatted || 'Not Verified')}</div>
        </div>
        <div>
          <div class="detail-item-title">Last Application Date</div>
          <div class="detail-item-value deadline">${escapeHtml(sch.lastDateFormatted || 'Not Verified')}</div>
        </div>
        <div>
          <div class="detail-item-title">Max Family Income</div>
          <div class="detail-item-value">${escapeHtml(sch.incomeLimitText || 'Not Verified')}</div>
        </div>
        <div>
          <div class="detail-item-title">Minimum Marks</div>
          <div class="detail-item-value">${sch.minMarks !== null && sch.minMarks !== undefined ? escapeHtml(sch.minMarks + '%') : 'Not Verified / Merit-Specific'}</div>
        </div>
        <div>
          <div class="detail-item-title">Last Verified Date</div>
          <div class="detail-item-value">${escapeHtml(formatDateIN(sch.lastVerifiedDate))}</div>
        </div>
      </div>

      ${sch.lastDateNote ? `<div class="alert-banner warning"><div><strong>Deadline Notice:</strong> ${escapeHtml(sch.lastDateNote)}</div></div>` : ''}

      <div id="inlineEligibilityResult" style="margin-bottom:24px;"></div>

      <section style="margin-bottom:24px;">
        <h2 style="font-size:var(--text-xl); font-weight:700; margin-bottom:8px;">Overview</h2>
        <p style="color:var(--color-gray-700); line-height:1.7;">${escapeHtml(sch.description)}</p>
      </section>

      <section style="margin-bottom:24px;">
        <h2 style="font-size:var(--text-xl); font-weight:700; margin-bottom:10px;">Applicability</h2>
        <div class="flex flex-wrap gap-2">
          ${(sch.educationLevels || []).map((e) => `<span class="badge badge-purple">Level: ${escapeHtml(e)}</span>`).join('')}
          ${(sch.courseApplicability || []).map((c) => `<span class="badge badge-neutral">${escapeHtml(c)}</span>`).join('')}
          ${(sch.categories || []).map((c) => `<span class="badge badge-primary">${escapeHtml(c)}</span>`).join('')}
          <span class="badge badge-info">Gender: ${escapeHtml(sch.gender || 'All')}</span>
        </div>
      </section>

      <section style="margin-bottom:24px;">
        <h2 style="font-size:var(--text-xl); font-weight:700; margin-bottom:10px;">Eligibility Conditions</h2>
        <ul style="list-style:disc; padding-left:22px; color:var(--color-gray-700); line-height:1.7;">
          ${conditions}
        </ul>
        ${sch.minMarksNote ? `<p style="font-size:var(--text-xs); color:var(--color-gray-600); margin-top:8px;"><em>Note: ${escapeHtml(sch.minMarksNote)}</em></p>` : ''}
      </section>

      <section style="margin-bottom:24px;">
        <h2 style="font-size:var(--text-xl); font-weight:700; margin-bottom:10px;">Required Documents</h2>
        <div style="display:flex; flex-direction:column; gap:8px;">${docs}</div>
      </section>

      <section style="margin-bottom:24px;">
        <h2 style="font-size:var(--text-xl); font-weight:700; margin-bottom:8px;">How to Apply</h2>
        <p style="color:var(--color-gray-700); background:var(--color-gray-50); padding:14px; border-left:3px solid var(--color-primary-500); border-radius:var(--radius-md); line-height:1.6;">
          ${escapeHtml(sch.applicationProcess)}
        </p>
      </section>

      <section style="background:var(--color-gray-50); border:1px solid var(--color-gray-200); border-radius:var(--radius-lg); padding:16px;">
        <h3 style="font-size:var(--text-sm); font-weight:700; color:var(--color-gray-900); margin-bottom:6px;">Source & Transparency</h3>
        <div style="font-size:var(--text-xs); color:var(--color-gray-600); line-height:1.7;">
          <div><strong>Official Website:</strong> <a href="${safeUrl(sch.officialWebsite)}" target="_blank" rel="noopener noreferrer" style="color:var(--color-primary-600);">${escapeHtml(sch.officialWebsite)}</a></div>
          <div><strong>Information Source:</strong> ${escapeHtml(sch.sourceName)} (${escapeHtml(sch.dataSourceType)})</div>
          <div><strong>Verification Status:</strong> ${escapeHtml(sch.verificationStatus)} &bull; <strong>Last Verified:</strong> ${escapeHtml(formatDateIN(sch.lastVerifiedDate))}</div>
        </div>
      </section>
    </div>
  `;
}

window.saveCurrentScholarship = async function saveCurrentScholarship() {
  if (!window.currentUser) {
    showToast('Login Required', 'Please log in to save scholarships.', 'warning');
    return setTimeout(() => (window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search)}`), 700);
  }
  const res = await apiClient.saveScholarship(activeScholarship._id);
  showToast(res.success ? 'Saved' : 'Error', res.message, res.success ? 'success' : 'error');
};

window.trackCurrentScholarship = async function trackCurrentScholarship() {
  if (!window.currentUser) {
    showToast('Login Required', 'Please log in to track applications.', 'warning');
    return setTimeout(() => (window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search)}`), 700);
  }
  const res = await apiClient.createApplication({ scholarshipId: activeScholarship._id });
  if (res.success) {
    showToast('Added to Tracker', 'View progress in My Applications.', 'success');
  } else {
    showToast('Error', res.message, 'error');
  }
};

window.checkMyEligibilityHere = async function checkMyEligibilityHere() {
  const out = document.getElementById('inlineEligibilityResult');
  if (!window.currentUser) {
    window.location.href = 'eligibility.html';
    return;
  }
  out.innerHTML = `<div class="alert-banner info">Checking your saved profile against this scholarship's rules...</div>`;
  const res = await apiClient.checkEligibility(window.currentUser, activeScholarship._id);
  if (!res.success) {
    out.innerHTML = `<div class="alert-banner error">${escapeHtml(res.message)}</div>`;
    return;
  }
  const ev = res.evaluation;
  const cls = ev.status === 'Eligible' ? 'success' : ev.status === 'Not Eligible' ? 'error' : 'warning';
  out.innerHTML = `
    <div class="alert-banner ${cls}" style="flex-direction:column; gap:8px;">
      <div style="font-weight:800; font-size:var(--text-base);">Result: ${escapeHtml(ev.status)}</div>
      <div>${escapeHtml(ev.summaryReason)}</div>
      ${ev.matchedCriteria.length ? `<div><strong>Matched:</strong><ul style="list-style:disc;padding-left:20px;">${ev.matchedCriteria.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul></div>` : ''}
      ${ev.unmatchedCriteria.length ? `<div><strong>Did Not Match:</strong><ul style="list-style:disc;padding-left:20px;">${ev.unmatchedCriteria.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul></div>` : ''}
      ${ev.missingInfo.length ? `<div><strong>Missing / Needs Confirmation:</strong><ul style="list-style:disc;padding-left:20px;">${ev.missingInfo.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul></div>` : ''}
      <div><a href="profile.html" style="text-decoration:underline; font-weight:600;">Update your profile details &rarr;</a></div>
    </div>`;
};
