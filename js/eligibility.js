/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Smart Eligibility Checker Controller
 * Calls backend POST /api/eligibility/check (deterministic rules on MongoDB).
 * Zero randomness or hardcoded results.
 * ==========================================================================
 */

let currentStep = 1;
const totalSteps = 3;
let lastResults = [];

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('eligibilityForm')) return;
  populateStates();
  initIncomeSlider();
  initWizardNav();

  if (window._authLoadedPromise) await window._authLoadedPromise;
  if (window.currentUser) {
    prefillFromUser(window.currentUser);
  }
});

function populateStates() {
  const select = document.getElementById('eligState');
  if (!select || typeof INDIAN_STATES_AND_UTS === 'undefined') return;
  select.innerHTML = `<option value="">Select Your State / Union Territory</option>`;
  INDIAN_STATES_AND_UTS.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    select.appendChild(opt);
  });
}

function prefillFromUser(u) {
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el && v !== undefined && v !== null && v !== '') el.value = v;
  };
  set('eligName', u.fullName);
  set('eligState', u.state);
  set('eligDistrict', u.district);
  set('eligGender', u.gender);
  set('eligClass', u.educationLevel);
  set('eligCourse', u.course);
  set('eligMarks', u.previousMarks);
  set('eligCategory', u.category);
  set('eligIncome', u.annualFamilyIncome);
  set('eligIncomeRange', u.annualFamilyIncome);
  set('eligCollegeType', u.collegeType);
  if (u.annualFamilyIncome !== null && u.annualFamilyIncome !== undefined) {
    updateIncomeBadge(u.annualFamilyIncome);
  }
  if (document.getElementById('eligDisability') && u.hasDisability !== null) {
    document.getElementById('eligDisability').checked = Boolean(u.hasDisability);
  }
  if (document.getElementById('eligDomicile') && u.isDomicile !== null) {
    document.getElementById('eligDomicile').checked = Boolean(u.isDomicile);
  }
}

function initIncomeSlider() {
  const slider = document.getElementById('eligIncomeRange');
  const num = document.getElementById('eligIncome');
  if (!slider || !num) return;
  slider.addEventListener('input', (e) => {
    num.value = e.target.value;
    updateIncomeBadge(e.target.value);
  });
  num.addEventListener('input', (e) => {
    slider.value = e.target.value;
    updateIncomeBadge(e.target.value);
  });
}

function updateIncomeBadge(val) {
  const badge = document.getElementById('incomeDisplayBadge');
  if (!badge) return;
  const n = Number(val || 0);
  badge.textContent = `₹${(n / 100000).toFixed(2)} Lakhs / year`;
}

function initWizardNav() {
  document.getElementById('stepNextBtn1')?.addEventListener('click', () => goToStep(2));
  document.getElementById('stepNextBtn2')?.addEventListener('click', () => goToStep(3));
  document.getElementById('stepPrevBtn2')?.addEventListener('click', () => goToStep(1));
  document.getElementById('stepPrevBtn3')?.addEventListener('click', () => goToStep(2));

  document.getElementById('eligibilityForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await runServerEligibilityCheck();
  });
}

function goToStep(step) {
  currentStep = step;
  document.querySelectorAll('.wizard-step-pane').forEach((pane, idx) => {
    pane.style.display = idx + 1 === step ? 'block' : 'none';
  });
  document.querySelectorAll('.wizard-step').forEach((s, idx) => {
    const i = idx + 1;
    s.classList.remove('active', 'completed');
    if (i === step) s.classList.add('active');
    else if (i < step) s.classList.add('completed');
  });
  const bar = document.getElementById('wizardProgressLine');
  if (bar) bar.style.width = `${((step - 1) / (totalSteps - 1)) * 100}%`;
  document.getElementById('eligibilityWizardContainer')?.scrollIntoView({ behavior: 'smooth' });
}

async function runServerEligibilityCheck() {
  const marksRaw = document.getElementById('eligMarks')?.value;
  const incomeRaw = document.getElementById('eligIncome')?.value;

  const student = {
    name: document.getElementById('eligName')?.value.trim() || 'Student',
    gender: document.getElementById('eligGender')?.value || '',
    state: document.getElementById('eligState')?.value || '',
    district: document.getElementById('eligDistrict')?.value.trim() || '',
    educationLevel: document.getElementById('eligClass')?.value || '',
    course: document.getElementById('eligCourse')?.value.trim() || '',
    collegeType: document.getElementById('eligCollegeType')?.value || '',
    previousMarks: marksRaw !== '' && marksRaw !== undefined ? Number(marksRaw) : null,
    category: document.getElementById('eligCategory')?.value || '',
    annualFamilyIncome: incomeRaw !== '' && incomeRaw !== undefined ? Number(incomeRaw) : null,
    hasDisability: Boolean(document.getElementById('eligDisability')?.checked),
    isDomicile: document.getElementById('eligDomicile')?.checked ? true : null
  };

  const wizard = document.getElementById('eligibilityWizardContainer');
  const results = document.getElementById('eligibilityResultsContainer');
  const listEl = document.getElementById('matchedCardsList');

  if (wizard) wizard.style.display = 'none';
  if (results) results.style.display = 'block';
  if (listEl) listEl.innerHTML = `<div class="loading-state"><div class="spinner"></div>Evaluating your details against verified scholarship rules...</div>`;

  const res = await apiClient.checkEligibility(student);
  if (!res.success) {
    listEl.innerHTML = `<div class="empty-state-box"><h3>Eligibility Check Failed</h3><p>${escapeHtml(res.message)}</p><button class="btn btn-primary btn-sm" style="margin-top:12px;" onclick="restartEligibilityWizard()">Back to Form</button></div>`;
    return;
  }

  lastResults = res.data || [];
  const s = res.summary || {};
  const nameEl = document.getElementById('resultsStudentName');
  const badgeEl = document.getElementById('matchCountBadge');
  if (nameEl) nameEl.textContent = student.name;
  if (badgeEl) {
    badgeEl.textContent = `${s.eligibleCount || 0} Eligible | ${s.needsVerificationCount || 0} Needs Verification | ${s.notEligibleCount || 0} Not Eligible`;
  }

  renderFilteredEligibilityResults('All');
  showToast('Check Complete', `Checked ${s.totalChecked || 0} schemes from MongoDB.${res.savedToHistory ? ' Saved to your history.' : ''}`, 'success');
}

window.filterEligResults = function filterEligResults(statusFilter) {
  renderFilteredEligibilityResults(statusFilter);
};

function renderFilteredEligibilityResults(statusFilter) {
  const listEl = document.getElementById('matchedCardsList');
  if (!listEl) return;

  const filtered =
    statusFilter === 'All'
      ? lastResults
      : lastResults.filter((item) => item.evaluation.status === statusFilter);

  const filterBar = `
    <div class="flex flex-wrap gap-2" style="margin-bottom:18px;">
      ${['All', 'Eligible', 'Needs Verification', 'Not Eligible']
        .map(
          (st) =>
            `<button type="button" class="btn ${statusFilter === st ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="filterEligResults('${st}')">${st} (${st === 'All' ? lastResults.length : lastResults.filter((r) => r.evaluation.status === st).length})</button>`
        )
        .join('')}
    </div>`;

  if (!filtered.length) {
    listEl.innerHTML = `${filterBar}<div class="empty-state-box"><h4>No schemes in "${escapeHtml(statusFilter)}"</h4></div>`;
    return;
  }

  const cards = filtered
    .slice(0, 60)
    .map(({ scholarship: sch, evaluation: ev }) => {
      const badgeCls = ev.status === 'Eligible' ? 'badge-success' : ev.status === 'Not Eligible' ? 'badge-danger' : 'badge-warning';
      const borderCol = ev.status === 'Eligible' ? 'var(--color-accent-green)' : ev.status === 'Not Eligible' ? 'var(--color-accent-red)' : 'var(--color-accent-amber)';

      return `
        <div class="scholarship-card" style="border-left:5px solid ${borderCol}; margin-bottom:16px;">
          <div class="card-top">
            <div class="card-provider-info">
              <span class="badge ${badgeCls}">${escapeHtml(ev.status)}</span>
              <span class="badge badge-primary">${escapeHtml(sch.providerCategory)}</span>
              <span class="card-provider-name">${escapeHtml(sch.stateApplicability)}</span>
            </div>
            ${getDeadlineBadgeHtml(sch)}
          </div>
          <h3 class="card-title"><a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}">${escapeHtml(sch.name)}</a></h3>
          <p style="font-size:var(--text-sm); color:var(--color-gray-700); margin-bottom:10px;"><strong>Summary:</strong> ${escapeHtml(ev.summaryReason)}</p>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; font-size:var(--text-xs); margin-bottom:12px;">
            ${ev.matchedCriteria.length ? `<div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px; color:#166534;"><strong>Matched (${ev.matchedCriteria.length}):</strong><ul style="list-style:disc;padding-left:16px;margin-top:4px;">${ev.matchedCriteria.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
            ${ev.unmatchedCriteria.length ? `<div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:10px; color:#991b1b;"><strong>Did Not Match (${ev.unmatchedCriteria.length}):</strong><ul style="list-style:disc;padding-left:16px;margin-top:4px;">${ev.unmatchedCriteria.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
            ${ev.missingInfo.length ? `<div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:10px; color:#92400e;"><strong>Missing / Needs Verification (${ev.missingInfo.length}):</strong><ul style="list-style:disc;padding-left:16px;margin-top:4px;">${ev.missingInfo.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
          </div>

          <div style="font-size:var(--text-xs); color:var(--color-gray-600); margin-bottom:12px;">
            <strong>Next Steps:</strong> ${(ev.nextSteps || []).map(escapeHtml).join(' • ')}<br>
            <strong>Official Source:</strong> <a href="${safeUrl(ev.officialSource?.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--color-primary-600);">${escapeHtml(ev.officialSource?.name || 'Official Portal')}</a>
          </div>

          <div class="card-actions">
            <a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}" class="btn btn-secondary btn-sm">View Details & Docs</a>
            <a href="${safeUrl(sch.officialApplyUrl || sch.officialWebsite)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Official Portal &nearr;</a>
          </div>
        </div>`;
    })
    .join('');

  listEl.innerHTML = filterBar + cards;
}

window.restartEligibilityWizard = function restartEligibilityWizard() {
  document.getElementById('eligibilityResultsContainer').style.display = 'none';
  document.getElementById('eligibilityWizardContainer').style.display = 'block';
  goToStep(1);
};
