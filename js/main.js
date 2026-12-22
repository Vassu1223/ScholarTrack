/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Shared Global UI & Auth Controller
 * - Server-verified auth state via GET /api/auth/me (HttpOnly cookie)
 * - XSS-safe HTML escaping helper
 * - Shared navigation header & mobile drawer injection
 * - Shared modals, toasts, deadline/verification badges, & auth guards
 * ==========================================================================
 */

window.currentUser = null;
window._authLoadedPromise = null;

document.addEventListener('DOMContentLoaded', () => {
  initSharedHeaderFooterIfNeeded();
  initHeaderScroll();
  initMobileDrawer();
  initGlobalModals();
  window._authLoadedPromise = loadAuthState();
});

/**
 * Safely escape HTML to prevent XSS when rendering DB strings
 */
function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeHtml = escapeHtml;

function safeUrl(url) {
  if (!url) return '#';
  const trimmed = String(url).trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}
window.safeUrl = safeUrl;

function formatDateIN(dateValue) {
  if (!dateValue) return 'Not Verified';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 'Not Verified';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
window.formatDateIN = formatDateIN;

function getDeadlineBadgeHtml(sch) {
  const status = sch.deadlineStatus || 'Deadline Not Verified';
  const days = sch.daysRemaining;
  if (status === 'Closing Soon') {
    return `<span class="badge badge-danger badge-pulse">Closing Soon${days !== null ? ` (${days}d)` : ''}</span>`;
  }
  if (status === 'Open') {
    return `<span class="badge badge-success">Open${days !== null ? ` (${days}d left)` : ''}</span>`;
  }
  if (status === 'Upcoming') {
    return `<span class="badge badge-info">Upcoming</span>`;
  }
  if (status === 'Closed') {
    return `<span class="badge badge-neutral">Closed</span>`;
  }
  return `<span class="badge badge-warning">Deadline Not Verified</span>`;
}
window.getDeadlineBadgeHtml = getDeadlineBadgeHtml;

function getVerificationBadgeHtml(status) {
  const s = status || 'Manually Maintained';
  if (s === 'Recently Verified' || s === 'API Connected') {
    return `<span class="badge badge-success">${escapeHtml(s)}</span>`;
  }
  if (s === 'Manually Maintained' || s === 'Manually Updated') {
    return `<span class="badge badge-info">${escapeHtml(s)}</span>`;
  }
  if (s === 'Expired' || s === 'Source Unavailable') {
    return `<span class="badge badge-danger">${escapeHtml(s)}</span>`;
  }
  return `<span class="badge badge-warning">${escapeHtml(s)}</span>`;
}
window.getVerificationBadgeHtml = getVerificationBadgeHtml;

/**
 * Ensures consistent navigation links across all existing and new pages
 */
function initSharedHeaderFooterIfNeeded() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navMenu = document.querySelector('.nav-menu');
  const mobileLinks = document.querySelector('.mobile-nav-links');

  const navItems = [
    { href: 'index.html', label: 'Home' },
    { href: 'scholarships.html', label: 'Scholarships' },
    { href: 'states.html', label: 'States & Portals' },
    { href: 'eligibility.html', label: 'Eligibility' },
    { href: 'documents.html', label: 'Documents' },
    { href: 'about.html', label: 'About' },
    { href: 'contact.html', label: 'Contact' }
  ];

  // Only standardize full site navbars (leave minimal login/register headers alone)
  if (navMenu && !navMenu.hasAttribute('data-custom-nav')) {
    navMenu.innerHTML = navItems
      .map(
        (item) =>
          `<li><a href="${item.href}" class="nav-link ${currentPath === item.href ? 'active' : ''}">${item.label}</a></li>`
      )
      .join('');
  }

  if (mobileLinks && !mobileLinks.hasAttribute('data-custom-nav')) {
    mobileLinks.innerHTML = [
      ...navItems,
      { href: 'dashboard.html', label: 'My Dashboard' },
      { href: 'saved-scholarships.html', label: 'Saved Scholarships' },
      { href: 'applications.html', label: 'My Applications' },
      { href: 'profile.html', label: 'User Profile' }
    ]
      .map(
        (item) =>
          `<a href="${item.href}" class="mobile-nav-link ${currentPath === item.href ? 'active' : ''}">${item.label}</a>`
      )
      .join('');
  }
}

/**
 * Fetch current authenticated user from backend (/api/auth/me)
 */
async function loadAuthState() {
  const authContainer = document.getElementById('headerAuthContainer');
  const mobileAuthContainer = document.getElementById('mobileAuthContainer');

  if (!window.apiClient) return null;

  const res = await apiClient.getMe();
  const user = res && res.success ? res.user : null;
  window.currentUser = user;

  if (authContainer) {
    if (user) {
      const initial = escapeHtml((user.fullName || user.name || 'S').charAt(0).toUpperCase());
      const firstName = escapeHtml((user.fullName || user.name || 'Student').split(' ')[0]);
      const dashLink = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      const dashLabel = user.role === 'admin' ? 'Admin' : firstName;
      authContainer.innerHTML = `
        <a href="${dashLink}" class="user-menu-btn" title="Open Dashboard">
          <div class="user-avatar">${initial}</div>
          <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-gray-800);">${dashLabel}</span>
        </a>
        <button type="button" onclick="handleLogout()" class="btn btn-secondary btn-sm">Logout</button>
      `;
    } else {
      authContainer.innerHTML = `
        <a href="login.html" class="btn btn-outline btn-sm">Login</a>
        <a href="register.html" class="btn btn-primary btn-sm">Register</a>
      `;
    }
  }

  if (mobileAuthContainer) {
    if (user) {
      const dashLink = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      mobileAuthContainer.innerHTML = `
        <div style="padding: 12px; background: var(--color-primary-50); border-radius: var(--radius-lg); margin-top: 12px;">
          <div style="font-weight: 700; color: var(--color-primary-900); font-size: var(--text-sm);">
            ${escapeHtml(user.fullName || user.name)}
          </div>
          <div style="font-size: 11px; color: var(--color-gray-600);">${escapeHtml(user.email)} (${escapeHtml(user.role)})</div>
          <div style="margin-top: 8px; display: flex; gap: 8px;">
            <a href="${dashLink}" class="btn btn-primary btn-sm" style="flex:1;">Dashboard</a>
            <button type="button" onclick="handleLogout()" class="btn btn-secondary btn-sm">Logout</button>
          </div>
        </div>
      `;
    } else {
      mobileAuthContainer.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 16px;">
          <a href="login.html" class="btn btn-outline btn-block">Login</a>
          <a href="register.html" class="btn btn-primary btn-block">Register Free</a>
        </div>
      `;
    }
  }

  return user;
}

/**
 * Auth Guard for protected pages (redirects guests cleanly to login.html)
 */
window.requireAuthPage = async function requireAuthPage({ adminOnly = false } = {}) {
  const user = await (window._authLoadedPromise || loadAuthState());
  if (!user) {
    const next = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
    window.location.replace(`login.html?next=${next}`);
    return null;
  }
  if (adminOnly && user.role !== 'admin') {
    showToast('Access Denied', 'Administrator privileges are required.', 'error');
    setTimeout(() => window.location.replace('dashboard.html'), 700);
    return null;
  }
  return user;
};

/**
 * Logout handler (clears HttpOnly cookie on server)
 */
window.handleLogout = async function handleLogout() {
  if (window.apiClient) {
    await apiClient.logout();
  }
  window.currentUser = null;
  showToast('Logged Out', 'You have been signed out securely.', 'info');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 400);
};

function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const handleScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
}

function initMobileDrawer() {
  const toggleBtn = document.getElementById('mobileMenuToggle');
  const drawer = document.getElementById('mobileDrawer');
  const overlay = document.getElementById('mobileOverlay');
  const closeBtn = document.getElementById('mobileDrawerClose');
  if (!toggleBtn || !drawer || !overlay) return;

  const openDrawer = () => {
    drawer.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeDrawer = () => {
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  toggleBtn.addEventListener('click', openDrawer);
  overlay.addEventListener('click', closeDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
  });
}

function initGlobalModals() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-modal]')) {
      const modal = e.target.closest('.modal-backdrop');
      if (modal) closeModal(modal.id);
    }
    if (e.target.classList.contains('modal-backdrop')) {
      closeModal(e.target.id);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openM = document.querySelector('.modal-backdrop.open');
      if (openM) closeModal(openM.id);
    }
  });
}

window.openModal = function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
};

window.closeModal = function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
};

window.showToast = function showToast(title, message, type = 'info', duration = 3800) {
  let container = document.getElementById('globalToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'globalToastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const iconSvg = {
    success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>`,
    warning: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    error: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
  }[type] || '';

  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-message">${escapeHtml(message)}</div>
    </div>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
};
