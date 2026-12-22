/**
 * ==========================================================================
 * ScholarTrack / ScholarSathi - Real Authentication Controller
 * Connects login.html & register.html to Node.js/Express/MongoDB auth APIs
 * using HttpOnly session cookies. Zero localStorage passwords or tokens.
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  populateRegisterStates();
  initLoginForm();
  initRegisterForm();
  initPasswordToggles();
});

function populateRegisterStates() {
  const select = document.getElementById('regState');
  if (!select || typeof INDIAN_STATES_AND_UTS === 'undefined') return;
  select.innerHTML = `<option value="">Select Your State / Union Territory</option>`;
  INDIAN_STATES_AND_UTS.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    select.appendChild(opt);
  });
}

function showInlineAuthError(form, message) {
  let box = form.querySelector('.auth-inline-error');
  if (!box) {
    box = document.createElement('div');
    box.className = 'alert-banner error auth-inline-error';
    form.prepend(box);
  }
  box.textContent = message;
  box.style.display = 'flex';
}

function clearInlineAuthError(form) {
  const box = form.querySelector('.auth-inline-error');
  if (box) box.style.display = 'none';
}

function initLoginForm() {
  const form = document.getElementById('studentLoginForm');
  if (!form) return;

  // Helpful dev quick-fill buttons (just fills inputs; still performs REAL bcrypt login!)
  const demoBtn = document.getElementById('demoFillLoginBtn');
  const adminDemoBtn = document.getElementById('demoFillAdminBtn');

  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      document.getElementById('loginIdentifier').value = 'aman.verma@example.in';
      document.getElementById('loginPassword').value = 'Scholar@2026';
      showToast('Demo Student Filled', 'Click Sign In to authenticate against the backend database.', 'info');
    });
  }
  if (adminDemoBtn) {
    adminDemoBtn.addEventListener('click', () => {
      document.getElementById('loginIdentifier').value = 'admin@scholartrack.in';
      document.getElementById('loginPassword').value = 'Admin@2026';
      showToast('Demo Admin Filled', 'Click Sign In to authenticate as admin against the backend database.', 'info');
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInlineAuthError(form);

    const email = document.getElementById('loginIdentifier')?.value.trim();
    const password = document.getElementById('loginPassword')?.value || '';
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!email || !password) {
      showInlineAuthError(form, 'Please enter both your email address and password.');
      return;
    }

    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    const res = await apiClient.login(email, password);
    if (res.success && res.user) {
      showToast('Welcome Back!', `Signed in as ${res.user.fullName}.`, 'success');
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      setTimeout(() => {
        if (next && !next.startsWith('http') && !next.startsWith('//')) {
          window.location.href = next;
        } else if (res.user.role === 'admin') {
          window.location.href = 'admin.html';
        } else {
          window.location.href = 'dashboard.html';
        }
      }, 400);
    } else {
      showInlineAuthError(form, res.message || 'Invalid email or password.');
      showToast('Login Failed', res.message || 'Invalid credentials.', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById('studentRegisterForm');
  if (!form) return;

  const passInput = document.getElementById('regPassword');
  if (passInput) {
    passInput.addEventListener('input', () => updatePasswordStrength(passInput.value));
  }

  const demoRegBtn = document.getElementById('demoFillRegisterBtn');
  if (demoRegBtn) {
    demoRegBtn.addEventListener('click', () => {
      const uniqueNum = Math.floor(100 + Math.random() * 900);
      document.getElementById('regName').value = 'Sneha Kumari';
      document.getElementById('regEmail').value = `sneha.demo${uniqueNum}@example.in`;
      document.getElementById('regPhone').value = '9876543210';
      document.getElementById('regState').value = 'Uttar Pradesh';
      document.getElementById('regCourse').value = 'MCA';
      document.getElementById('regPassword').value = 'Scholar@2026';
      document.getElementById('regConfirmPassword').value = 'Scholar@2026';
      const terms = document.getElementById('regTerms');
      if (terms) terms.checked = true;
      updatePasswordStrength('Scholar@2026');
      showToast('Sample Data Filled', 'Click Create Account to register in MongoDB.', 'info');
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearInlineAuthError(form);

    const fullName = document.getElementById('regName')?.value.trim();
    const email = document.getElementById('regEmail')?.value.trim();
    const mobile = document.getElementById('regPhone')?.value.trim();
    const state = document.getElementById('regState')?.value;
    const course = document.getElementById('regCourse')?.value.trim();
    const educationLevel = document.getElementById('regEduLevel')?.value || '';
    const password = document.getElementById('regPassword')?.value || '';
    const confirmPassword = document.getElementById('regConfirmPassword')?.value || '';
    const terms = document.getElementById('regTerms')?.checked;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!fullName || !email || !mobile || !state || !course || !password) {
      showInlineAuthError(form, 'Please fill in all mandatory fields.');
      return;
    }
    if (password.length < 8) {
      showInlineAuthError(form, 'Password must be at least 8 characters and include a letter and number.');
      return;
    }
    if (password !== confirmPassword) {
      showInlineAuthError(form, 'Password and Confirm Password do not match.');
      return;
    }
    if (terms === false) {
      showInlineAuthError(form, 'Please accept the Terms of Service & Privacy Policy.');
      return;
    }

    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    const res = await apiClient.register({
      fullName,
      email,
      mobile,
      state,
      course,
      educationLevel,
      password,
      confirmPassword
    });

    if (res.success && res.user) {
      showToast('Account Created!', 'Redirecting to your student dashboard...', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } else {
      showInlineAuthError(form, res.message || 'Registration failed. Please review your details.');
      showToast('Registration Failed', res.message || 'Could not register account.', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

function updatePasswordStrength(val) {
  const meter = document.getElementById('passwordStrengthBar');
  const label = document.getElementById('passwordStrengthLabel');
  if (!meter || !label) return;

  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[a-z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  if (!val) {
    meter.style.width = '0%';
    label.textContent = '';
  } else if (score <= 2) {
    meter.style.width = '33%';
    meter.style.backgroundColor = 'var(--color-accent-red)';
    label.textContent = 'Weak Password';
    label.style.color = 'var(--color-accent-red)';
  } else if (score <= 4) {
    meter.style.width = '66%';
    meter.style.backgroundColor = 'var(--color-accent-amber)';
    label.textContent = 'Medium Strength';
    label.style.color = 'var(--color-accent-amber)';
  } else {
    meter.style.width = '100%';
    meter.style.backgroundColor = 'var(--color-accent-green)';
    label.textContent = 'Strong Password';
    label.style.color = 'var(--color-accent-green)';
  }
}

function initPasswordToggles() {
  document.querySelectorAll('.password-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  });
}
