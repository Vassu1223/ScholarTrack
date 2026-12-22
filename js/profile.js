/**
 * User Profile Page Controller (Protected)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('userProfileForm');
  if (!form) return;

  const user = await requireAuthPage();
  if (!user) return;

  // Populate State dropdown
  const stateSel = document.getElementById('profState');
  if (stateSel && typeof INDIAN_STATES_AND_UTS !== 'undefined') {
    stateSel.innerHTML = `<option value="">Select State / UT</option>`;
    INDIAN_STATES_AND_UTS.forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      stateSel.appendChild(opt);
    });
  }

  const res = await apiClient.getProfile();
  const p = res.success ? res.data : user;

  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el && v !== undefined && v !== null) el.value = v;
  };
  set('profName', p.fullName);
  set('profEmail', p.email);
  set('profMobile', p.mobile);
  set('profState', p.state);
  set('profDistrict', p.district);
  set('profCourse', p.course);
  set('profEduLevel', p.educationLevel);
  set('profCollege', p.college);
  set('profCollegeType', p.collegeType);
  set('profCategory', p.category);
  set('profGender', p.gender);
  set('profIncome', p.annualFamilyIncome !== null ? p.annualFamilyIncome : '');
  set('profMarks', p.previousMarks !== null ? p.previousMarks : '');
  if (document.getElementById('profDomicile')) document.getElementById('profDomicile').checked = Boolean(p.isDomicile);
  if (document.getElementById('profDisability')) document.getElementById('profDisability').checked = Boolean(p.hasDisability);
  if (document.getElementById('profMinority')) document.getElementById('profMinority').checked = Boolean(p.isMinority);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const payload = {
      fullName: document.getElementById('profName').value.trim(),
      mobile: document.getElementById('profMobile').value.trim(),
      state: document.getElementById('profState').value,
      district: document.getElementById('profDistrict').value.trim(),
      course: document.getElementById('profCourse').value.trim(),
      educationLevel: document.getElementById('profEduLevel').value,
      college: document.getElementById('profCollege').value.trim(),
      collegeType: document.getElementById('profCollegeType').value,
      category: document.getElementById('profCategory').value,
      gender: document.getElementById('profGender').value,
      annualFamilyIncome: document.getElementById('profIncome').value === '' ? null : Number(document.getElementById('profIncome').value),
      previousMarks: document.getElementById('profMarks').value === '' ? null : Number(document.getElementById('profMarks').value),
      isDomicile: document.getElementById('profDomicile').checked,
      hasDisability: document.getElementById('profDisability').checked,
      isMinority: document.getElementById('profMinority').checked
    };

    const upd = await apiClient.updateProfile(payload);
    showToast(upd.success ? 'Profile Saved' : 'Update Failed', upd.message, upd.success ? 'success' : 'error');
    btn.disabled = false;
    btn.textContent = 'Save Profile Changes';
  });
});
