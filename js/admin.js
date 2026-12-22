/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Protected Admin Dashboard Controller
 * Requires real authenticated admin role (enforced both here AND on backend).
 * Manages: Scholarships CRUD, Official Sources, Users, & Contact Messages.
 * ==========================================================================
 */

let adminScholarships = [];
let adminSources = [];
let deleteTargetId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('adminScholarshipTableBody')) return;

  const user = await requireAuthPage({ adminOnly: true });
  if (!user) return;

  initAdminTabs();
  initScholarshipFormModal();
  initSourceFormModal();
  initDeleteConfirmModal();
  initTableFilters();

  await Promise.all([loadAdminOverview(), loadAdminScholarships(), loadAdminSources(), loadAdminUsers(), loadAdminMessages()]);
});

function initAdminTabs() {
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.admin-tab-btn').forEach((b) => {
        b.classList.toggle('btn-primary', b.dataset.tab === target);
        b.classList.toggle('btn-secondary', b.dataset.tab !== target);
      });
      document.querySelectorAll('.admin-tab-pane').forEach((p) => {
        p.style.display = p.id === `adminPane-${target}` ? 'block' : 'none';
      });
    });
  });
}

async function loadAdminOverview() {
  const res = await apiClient.getAdminOverview();
  if (!res.success || !res.data) return;
  const d = res.data;
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set('adminStatTotal', d.totalScholarships);
  set('adminStatCentral', d.centralSchemes);
  set('adminStatState', d.stateSchemes + d.utSchemes);
  set('adminStatPrivate', d.privateSchemes);
  set('adminStatUsers', d.totalUsers);
  set('adminStatPending', d.pendingVerification);
  set('adminStatMessages', d.openMessages);
}

async function loadAdminScholarships() {
  const res = await apiClient.getScholarships({ limit: 200, includeInactive: 'true' });
  if (!res.success) return;
  adminScholarships = res.data || [];
  renderAdminScholarshipsTable(adminScholarships);
}

function renderAdminScholarshipsTable(list) {
  const tbody = document.getElementById('adminScholarshipTableBody');
  const countEl = document.getElementById('adminTableCount');
  if (countEl) countEl.textContent = `Showing ${list.length} Schemes`;
  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--color-gray-500);">No schemes match your search.</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map(
      (s) => `
        <tr>
          <td>
            <div style="font-weight:700;">${escapeHtml(s.name)}</div>
            <div style="font-size:var(--text-xs); color:var(--color-gray-500);">${escapeHtml(s.provider)}</div>
          </td>
          <td>
            <span class="badge badge-primary">${escapeHtml(s.providerCategory)}</span>
            <div style="font-size:var(--text-xs); color:var(--color-gray-500); margin-top:2px;">${escapeHtml(s.stateApplicability)}</div>
          </td>
          <td>${getVerificationBadgeHtml(s.verificationStatus)}<div style="font-size:11px; color:var(--color-gray-400);">${escapeHtml(formatDateIN(s.lastVerifiedDate))}</div></td>
          <td style="font-size:var(--text-xs); font-weight:600;">${escapeHtml(s.scholarshipAmount)}</td>
          <td><div>${escapeHtml(s.lastDateFormatted || 'Not Verified')}</div>${getDeadlineBadgeHtml(s)}</td>
          <td>
            <div class="table-actions">
              <button type="button" class="btn btn-secondary btn-sm" onclick="openEditScholarshipModal('${escapeHtml(s._id)}')">Edit</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="confirmDeleteScholarship('${escapeHtml(s._id)}', '${escapeHtml(s.name).replace(/'/g, '')}')">Delete</button>
            </div>
          </td>
        </tr>`
    )
    .join('');
}

function initTableFilters() {
  const search = document.getElementById('adminTableSearch');
  const type = document.getElementById('adminTableTypeFilter');
  const filterFn = () => {
    const q = (search?.value || '').toLowerCase().trim();
    const t = type?.value || 'All';
    const filtered = adminScholarships.filter((s) => {
      const mQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.stateApplicability.toLowerCase().includes(q);
      const mT = t === 'All' || s.providerCategory === t;
      return mQ && mT;
    });
    renderAdminScholarshipsTable(filtered);
  };
  search?.addEventListener('input', filterFn);
  type?.addEventListener('change', filterFn);
}

function initScholarshipFormModal() {
  const form = document.getElementById('scholarshipForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('formSchId').value;
    const payload = {
      name: document.getElementById('formSchName').value.trim(),
      provider: document.getElementById('formSchProvider').value.trim(),
      providerCategory: document.getElementById('formSchType').value,
      stateApplicability: document.getElementById('formSchState').value.trim(),
      educationLevels: document.getElementById('formSchEdu').value,
      courseApplicability: document.getElementById('formSchCourses').value.trim(),
      categories: document.getElementById('formSchCategory').value,
      gender: document.getElementById('formSchGender').value,
      scholarshipAmount: document.getElementById('formSchAmount').value.trim(),
      maxFamilyIncome: document.getElementById('formSchIncome').value,
      incomeLimitText: document.getElementById('formSchIncomeText').value.trim(),
      minMarks: document.getElementById('formSchMarks').value,
      lastDate: document.getElementById('formSchLastDate').value || null,
      requiredDocuments: document.getElementById('formSchDocs').value.trim(),
      eligibilityConditions: document.getElementById('formSchConds').value.trim(),
      description: document.getElementById('formSchDesc').value.trim(),
      officialWebsite: document.getElementById('formSchUrl').value.trim(),
      officialApplyUrl: document.getElementById('formSchUrl').value.trim(),
      verificationStatus: document.getElementById('formSchVerifStatus').value
    };

    const res = id
      ? await apiClient.updateScholarship(id, payload)
      : await apiClient.createScholarship(payload);

    if (res.success) {
      closeModal('scholarshipFormModal');
      showToast(id ? 'Updated' : 'Created', res.message, 'success');
      await Promise.all([loadAdminScholarships(), loadAdminOverview()]);
    } else {
      showToast('Validation Error', res.message, 'error');
    }
  });
}

window.openAddScholarshipModal = function openAddScholarshipModal() {
  document.getElementById('scholarshipForm').reset();
  document.getElementById('formSchId').value = '';
  document.getElementById('scholarshipFormModalTitle').textContent = 'Add New Scholarship Scheme';
  openModal('scholarshipFormModal');
};

window.openEditScholarshipModal = function openEditScholarshipModal(id) {
  const s = adminScholarships.find((x) => x._id === id);
  if (!s) return;
  const set = (fid, val) => {
    const el = document.getElementById(fid);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };
  set('formSchId', s._id);
  set('formSchName', s.name);
  set('formSchProvider', s.provider);
  set('formSchType', s.providerCategory);
  set('formSchState', s.stateApplicability);
  set('formSchEdu', (s.educationLevels || []).join(', '));
  set('formSchCourses', (s.courseApplicability || []).join(', '));
  set('formSchCategory', (s.categories || []).join(', '));
  set('formSchGender', s.gender || 'All');
  set('formSchAmount', s.scholarshipAmount);
  set('formSchIncome', s.maxFamilyIncome !== null ? s.maxFamilyIncome : '');
  set('formSchIncomeText', s.incomeLimitText);
  set('formSchMarks', s.minMarks !== null ? s.minMarks : '');
  set('formSchLastDate', s.lastDate ? new Date(s.lastDate).toISOString().split('T')[0] : '');
  set('formSchDocs', (s.requiredDocuments || []).join('\n'));
  set('formSchConds', (s.eligibilityConditions || []).join('\n'));
  set('formSchDesc', s.description);
  set('formSchUrl', s.officialWebsite);
  set('formSchVerifStatus', s.verificationStatus || 'Manually Maintained');
  document.getElementById('scholarshipFormModalTitle').textContent = 'Edit Scholarship Scheme';
  openModal('scholarshipFormModal');
};

function initDeleteConfirmModal() {
  document.getElementById('confirmDeleteBtn')?.addEventListener('click', async () => {
    if (!deleteTargetId) return;
    const res = await apiClient.deleteScholarship(deleteTargetId);
    closeModal('deleteConfirmModal');
    deleteTargetId = null;
    showToast(res.success ? 'Deleted' : 'Error', res.message, res.success ? 'info' : 'error');
    if (res.success) await Promise.all([loadAdminScholarships(), loadAdminOverview()]);
  });
}

window.confirmDeleteScholarship = function confirmDeleteScholarship(id, name) {
  deleteTargetId = id;
  document.getElementById('deleteTargetName').textContent = name;
  openModal('deleteConfirmModal');
};

// --- OFFICIAL DATA SOURCES ---
async function loadAdminSources() {
  const res = await apiClient.getSources();
  if (!res.success) return;
  adminSources = res.data || [];
  const tbody = document.getElementById('adminSourcesTableBody');
  if (!tbody) return;
  tbody.innerHTML = adminSources
    .map(
      (s) => `
        <tr>
          <td><strong>${escapeHtml(s.stateOrRegion)}</strong><div style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(s.regionType)}</div></td>
          <td>${escapeHtml(s.portalName)}<div style="font-size:11px;"><a href="${safeUrl(s.officialPortalUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--color-primary-600);">${escapeHtml(s.officialPortalUrl)}</a></div></td>
          <td>${getVerificationBadgeHtml(s.integrationStatus)}</td>
          <td style="font-size:var(--text-xs);">${escapeHtml(s.apiEndpoint || 'None (Manual)')}</td>
          <td style="font-size:var(--text-xs);">${escapeHtml(formatDateIN(s.lastVerificationDate))}</td>
          <td><button type="button" class="btn btn-secondary btn-sm" onclick="openEditSourceModal('${escapeHtml(s._id)}')">Update</button></td>
        </tr>`
    )
    .join('');
}

function initSourceFormModal() {
  document.getElementById('sourceEditForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('srcId').value;
    const res = await apiClient.updateSource(id, {
      officialPortalUrl: document.getElementById('srcUrl').value.trim(),
      apiEndpoint: document.getElementById('srcApi').value.trim(),
      integrationStatus: document.getElementById('srcStatus').value,
      notes: document.getElementById('srcNotes').value.trim()
    });
    if (res.success) {
      closeModal('sourceEditModal');
      showToast('Source Updated', res.message, 'success');
      loadAdminSources();
    } else {
      showToast('Error', res.message, 'error');
    }
  });
}

window.openEditSourceModal = function openEditSourceModal(id) {
  const s = adminSources.find((x) => x._id === id);
  if (!s) return;
  document.getElementById('srcId').value = s._id;
  document.getElementById('srcTitle').textContent = s.stateOrRegion;
  document.getElementById('srcUrl').value = s.officialPortalUrl || '';
  document.getElementById('srcApi').value = s.apiEndpoint || '';
  document.getElementById('srcStatus').value = s.integrationStatus || 'Manually Updated';
  document.getElementById('srcNotes').value = s.notes || '';
  openModal('sourceEditModal');
};

window.runManualSourceReview = async function runManualSourceReview() {
  const res = await apiClient.triggerSourceReview();
  if (res.success) {
    showToast('Review Complete', `Checked ${res.data.totalSources} sources (${res.data.apiChecked} APIs checked).`, 'success');
    await Promise.all([loadAdminSources(), loadAdminScholarships(), loadAdminOverview()]);
  } else {
    showToast('Error', res.message, 'error');
  }
};

// --- USERS ---
async function loadAdminUsers() {
  const res = await apiClient.getAdminUsers();
  const tbody = document.getElementById('adminUsersTableBody');
  if (!res.success || !tbody) return;
  tbody.innerHTML = (res.data || [])
    .map(
      (u) => `
        <tr>
          <td><strong>${escapeHtml(u.fullName)}</strong><div style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(u.email)}</div></td>
          <td>${escapeHtml(u.mobile)}</td>
          <td>${escapeHtml(u.state)}</td>
          <td>${escapeHtml(u.course)}</td>
          <td><span class="badge ${u.role === 'admin' ? 'badge-warning' : 'badge-primary'}">${escapeHtml(u.role)}</span></td>
          <td style="font-size:var(--text-xs);">${escapeHtml(formatDateIN(u.createdAt))}</td>
        </tr>`
    )
    .join('');
}

// --- CONTACT MESSAGES ---
async function loadAdminMessages() {
  const res = await apiClient.getAdminMessages();
  const tbody = document.getElementById('adminMessagesTableBody');
  if (!res.success || !tbody) return;
  const list = res.data || [];
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--color-gray-500);">No contact messages received yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = list
    .map(
      (m) => `
        <tr>
          <td><strong>${escapeHtml(m.name)}</strong><div style="font-size:11px; color:var(--color-gray-500);">${escapeHtml(m.email)}</div></td>
          <td><strong>${escapeHtml(m.subject)}</strong><div style="font-size:11px; color:var(--color-gray-600);">${escapeHtml(m.message)}</div></td>
          <td style="font-size:var(--text-xs);">${escapeHtml(formatDateIN(m.createdAt))}</td>
          <td><span class="badge badge-info">${escapeHtml(m.status)}</span></td>
          <td>
            <select class="form-select" style="font-size:11px; padding:4px 8px; width:auto;" onchange="updateMsgStatus('${escapeHtml(m._id)}', this.value)">
              ${['New', 'Reviewed', 'Resolved'].map((st) => `<option value="${st}" ${m.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </td>
        </tr>`
    )
    .join('');
}

window.updateMsgStatus = async function updateMsgStatus(id, status) {
  const res = await apiClient.updateAdminMessageStatus(id, status);
  if (res.success) {
    showToast('Updated', 'Message status saved.', 'success');
    loadAdminOverview();
  }
};
