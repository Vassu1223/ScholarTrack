/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Smart National Scholarship Search Controller
 * Searches Central, all 28 States, all 8 UTs, Private/CSR, NGO, Bank & Univ
 * schemes directly from MongoDB via GET /api/scholarships.
 * ==========================================================================
 */

let currentScholarships = [];
let savedIdsSet = new Set();
let debounceTimer = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('scholarshipCardsGrid')) return;

  populateStateOptions();
  parseInitialUrlParams();
  bindFilterListeners();

  // Load user's saved scholarship IDs if logged in
  if (window._authLoadedPromise) await window._authLoadedPromise;
  if (window.currentUser) {
    const savedRes = await apiClient.getSavedScholarships();
    if (savedRes.success && Array.isArray(savedRes.data)) {
      savedIdsSet = new Set(savedRes.data.map((item) => item.scholarship?._id).filter(Boolean));
    }
  }

  await fetchAndRenderScholarships();
});

function populateStateOptions() {
  const stateSelect = document.getElementById('filterState');
  if (!stateSelect || typeof INDIAN_STATES_AND_UTS === 'undefined') return;
  const current = stateSelect.value;
  stateSelect.innerHTML = `<option value="">All States & UTs (National)</option>`;
  INDIAN_STATES_AND_UTS.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    stateSelect.appendChild(opt);
  });
  if (current) stateSelect.value = current;
}

function parseInitialUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || params.get('search');
  const state = params.get('state');
  const category = params.get('category');
  const type = params.get('type') || params.get('providerCategory');
  const edu = params.get('edu') || params.get('educationLevel');
  const onlyState = params.get('onlyState');

  if (q && document.getElementById('scholarshipSearchInput')) {
    document.getElementById('scholarshipSearchInput').value = q;
  }
  if (state && document.getElementById('filterState')) {
    document.getElementById('filterState').value = state;
  }
  if (category) {
    const radio = document.querySelector(`input[name="filterCategory"][value="${category}"]`);
    if (radio) radio.checked = true;
  }
  if (type) {
    type.split(',').forEach((t) => {
      const cb = document.querySelector(`input[name="filterType"][value="${t.trim()}"]`);
      if (cb) cb.checked = true;
    });
  }
  if (edu) {
    const cb = document.querySelector(`input[name="filterEdu"][value="${edu}"]`);
    if (cb) cb.checked = true;
  }
  if (onlyState === 'true' && document.getElementById('filterOnlyState')) {
    document.getElementById('filterOnlyState').checked = true;
  }
}

function bindFilterListeners() {
  const searchInput = document.getElementById('scholarshipSearchInput');
  const sortSelect = document.getElementById('scholarshipSort');
  const stateSelect = document.getElementById('filterState');
  const statusSelect = document.getElementById('filterStatus');
  const courseInput = document.getElementById('filterCourse');
  const providerInput = document.getElementById('filterProvider');
  const onlyStateCb = document.getElementById('filterOnlyState');
  const resetBtn = document.getElementById('resetFiltersBtn');

  const triggerDebounced = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(fetchAndRenderScholarships, 250);
  };

  if (searchInput) searchInput.addEventListener('input', triggerDebounced);
  if (courseInput) courseInput.addEventListener('input', triggerDebounced);
  if (providerInput) providerInput.addEventListener('input', triggerDebounced);
  if (sortSelect) sortSelect.addEventListener('change', fetchAndRenderScholarships);
  if (stateSelect) stateSelect.addEventListener('change', fetchAndRenderScholarships);
  if (statusSelect) statusSelect.addEventListener('change', fetchAndRenderScholarships);
  if (onlyStateCb) onlyStateCb.addEventListener('change', fetchAndRenderScholarships);

  document
    .querySelectorAll('.filter-card input[type="checkbox"], .filter-card input[type="radio"]')
    .forEach((el) => {
      if (el.id !== 'filterOnlyState') {
        el.addEventListener('change', fetchAndRenderScholarships);
      }
    });

  if (resetBtn) {
    resetBtn.addEventListener('click', resetAllFilters);
  }
}

function collectQueryParams() {
  const search = document.getElementById('scholarshipSearchInput')?.value.trim() || '';
  const state = document.getElementById('filterState')?.value || '';
  const onlyState = document.getElementById('filterOnlyState')?.checked ? 'true' : 'false';
  const sortBy = document.getElementById('scholarshipSort')?.value || 'featured';
  const status = document.getElementById('filterStatus')?.value || '';
  const course = document.getElementById('filterCourse')?.value.trim() || '';
  const provider = document.getElementById('filterProvider')?.value.trim() || '';

  const category = document.querySelector('input[name="filterCategory"]:checked')?.value || 'all';
  const types = Array.from(document.querySelectorAll('input[name="filterType"]:checked')).map((el) => el.value);
  const edus = Array.from(document.querySelectorAll('input[name="filterEdu"]:checked')).map((el) => el.value);
  const maxIncome = document.querySelector('input[name="filterIncome"]:checked')?.value || 'all';

  return {
    search,
    state,
    onlyState: state ? onlyState : '',
    category: category !== 'all' ? category : '',
    providerCategory: types.join(','),
    educationLevel: edus.join(','),
    maxIncome: maxIncome !== 'all' ? maxIncome : '',
    status: status !== 'all' ? status : '',
    course,
    provider,
    sortBy,
    limit: 160
  };
}

async function fetchAndRenderScholarships() {
  const grid = document.getElementById('scholarshipCardsGrid');
  const countEl = document.getElementById('resultsCount');
  if (!grid) return;

  grid.innerHTML = `<div class="loading-state" style="grid-column: 1 / -1;"><div class="spinner"></div>Loading scholarships from database...</div>`;

  const params = collectQueryParams();
  const res = await apiClient.getScholarships(params);

  if (!res.success) {
    if (countEl) countEl.textContent = 'Unavailable';
    grid.innerHTML = `
      <div class="empty-state-box" style="grid-column: 1 / -1;">
        <h3>Could Not Load Scholarships</h3>
        <p>${escapeHtml(res.message)}</p>
        <button class="btn btn-primary btn-sm" style="margin-top: 12px;" onclick="fetchAndRenderScholarships()">Retry</button>
      </div>`;
    return;
  }

  currentScholarships = res.data || [];
  if (countEl) {
    countEl.textContent = `${res.total} Scholarship${res.total === 1 ? '' : 's'} Found`;
  }
  renderActiveFilterPills(params);
  renderScholarshipCards(currentScholarships);
}

function renderActiveFilterPills(params) {
  const container = document.getElementById('activeFilterPills');
  if (!container) return;
  const pills = [];
  if (params.search) pills.push(`<span class="filter-pill">Search: "${escapeHtml(params.search)}"</span>`);
  if (params.state) pills.push(`<span class="filter-pill">State: ${escapeHtml(params.state)}${params.onlyState === 'true' ? ' (Only)' : ' + All India'}</span>`);
  if (params.category) pills.push(`<span class="filter-pill">Category: ${escapeHtml(params.category)}</span>`);
  if (params.course) pills.push(`<span class="filter-pill">Course: ${escapeHtml(params.course)}</span>`);
  if (params.status) pills.push(`<span class="filter-pill">Status: ${escapeHtml(params.status)}</span>`);
  container.innerHTML = pills.join('');
}

function renderScholarshipCards(list) {
  const grid = document.getElementById('scholarshipCardsGrid');
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state-box" style="grid-column: 1 / -1;">
        <h3>No Matching Scholarships Found</h3>
        <p>Try broadening your state, category, income, or course filters.</p>
        <button class="btn btn-primary btn-sm" style="margin-top: 12px;" onclick="resetAllFilters()">Clear All Filters</button>
      </div>`;
    return;
  }

  grid.innerHTML = list
    .map((sch) => {
      const id = escapeHtml(sch._id);
      const isSaved = savedIdsSet.has(sch._id);
      const eduText = (sch.educationLevels || []).slice(0, 2).join(', ');
      const catText = (sch.categories || ['All Categories']).slice(0, 2).join(', ');
      const docCount = (sch.requiredDocuments || []).length;
      const verifiedDate = formatDateIN(sch.lastVerifiedDate);

      return `
        <article class="scholarship-card animate-fade-in" data-id="${id}">
          <div class="card-top">
            <div class="card-provider-info">
              <span class="badge badge-primary">${escapeHtml(sch.providerCategory)}</span>
              <span class="card-provider-name">${escapeHtml(sch.stateApplicability)}</span>
              ${getDeadlineBadgeHtml(sch)}
            </div>
            <button class="bookmark-btn ${isSaved ? 'bookmarked' : ''}"
                    onclick="handleSaveToggle('${id}')"
                    title="${isSaved ? 'Remove from Saved' : 'Save Scholarship'}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>

          <h3 class="card-title">
            <a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}">${escapeHtml(sch.name)}</a>
          </h3>
          <div style="font-size: var(--text-xs); color: var(--color-gray-500); margin-top: -6px; margin-bottom: 10px;">
            ${escapeHtml(sch.provider)}
          </div>

          <div class="card-tags">
            <span class="badge badge-neutral">${escapeHtml(catText)}</span>
            <span class="badge badge-purple">${escapeHtml(eduText || 'All Levels')}</span>
            ${sch.gender === 'Female' ? '<span class="badge badge-warning">Girls Special</span>' : ''}
            ${getVerificationBadgeHtml(sch.verificationStatus)}
          </div>

          <div class="card-details-box">
            <div>
              <div class="detail-item-title">Scholarship Amount</div>
              <div class="detail-item-value">${escapeHtml(sch.scholarshipAmount)}</div>
            </div>
            <div>
              <div class="detail-item-title">Deadline</div>
              <div class="detail-item-value deadline">${escapeHtml(sch.lastDateFormatted || 'Not Verified')}</div>
            </div>
          </div>

          <div class="card-eligibility-preview">
            <strong>Income:</strong> ${escapeHtml(sch.incomeLimitText || 'Not Verified')} &bull;
            <strong>Docs:</strong> ${docCount} listed &bull;
            <strong>Verified:</strong> ${escapeHtml(verifiedDate)}
          </div>

          <div class="card-actions">
            <a href="scholarship-details.html?id=${encodeURIComponent(sch._id)}" class="btn btn-secondary btn-sm">
              View Details
            </a>
            <a href="${safeUrl(sch.officialApplyUrl || sch.officialWebsite)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
              Official Link &nearr;
            </a>
          </div>
        </article>`;
    })
    .join('');
}

window.handleSaveToggle = async function handleSaveToggle(scholarshipId) {
  if (!window.currentUser) {
    showToast('Login Required', 'Please log in to save scholarships to your dashboard.', 'warning');
    setTimeout(() => {
      window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search)}`;
    }, 800);
    return;
  }

  if (savedIdsSet.has(scholarshipId)) {
    const res = await apiClient.removeSavedScholarship(scholarshipId);
    if (res.success) {
      savedIdsSet.delete(scholarshipId);
      showToast('Removed', 'Scholarship removed from your saved list.', 'info');
      renderScholarshipCards(currentScholarships);
    } else {
      showToast('Error', res.message || 'Could not remove saved scholarship.', 'error');
    }
  } else {
    const res = await apiClient.saveScholarship(scholarshipId);
    if (res.success) {
      savedIdsSet.add(scholarshipId);
      showToast('Saved!', 'Scholarship saved to your personal dashboard.', 'success');
      renderScholarshipCards(currentScholarships);
    } else {
      showToast('Error', res.message || 'Could not save scholarship.', 'error');
    }
  }
};

window.resetAllFilters = function resetAllFilters() {
  ['scholarshipSearchInput', 'filterState', 'filterCourse', 'filterProvider'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const statusEl = document.getElementById('filterStatus');
  if (statusEl) statusEl.value = 'all';
  const onlyState = document.getElementById('filterOnlyState');
  if (onlyState) onlyState.checked = false;
  const allCat = document.querySelector('input[name="filterCategory"][value="all"]');
  if (allCat) allCat.checked = true;
  const allInc = document.querySelector('input[name="filterIncome"][value="all"]');
  if (allInc) allInc.checked = true;
  document.querySelectorAll('.filter-card input[type="checkbox"]').forEach((cb) => (cb.checked = false));
  fetchAndRenderScholarships();
};

window.fetchAndRenderScholarships = fetchAndRenderScholarships;
