/**
 * Contact Us Page Controller — persists messages to MongoDB via POST /api/contact
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusBox = document.getElementById('contactStatusBox');
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending...';

    const payload = {
      name: document.getElementById('contactName').value.trim(),
      email: document.getElementById('contactEmail').value.trim(),
      subject: document.getElementById('contactSubject').value.trim(),
      message: document.getElementById('contactMessage').value.trim()
    };

    const res = await apiClient.submitContact(payload);
    if (res.success) {
      statusBox.innerHTML = `<div class="alert-banner success">${escapeHtml(res.message)}</div>`;
      form.reset();
      showToast('Message Sent', 'Your message has been saved to our database.', 'success');
    } else {
      statusBox.innerHTML = `<div class="alert-banner error">${escapeHtml(res.message)}</div>`;
      showToast('Failed', res.message, 'error');
    }

    btn.disabled = false;
    btn.textContent = 'Send Message';
  });
});
