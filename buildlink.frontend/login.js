'use strict';

function trimmedFormValue(formData, name) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

const loginForm = document.querySelector('#standalone-login-form');
const loginStatus = document.querySelector('#standalone-login-status');
try {
  const pending = JSON.parse(localStorage.getItem('buildlink-pending-project-claim') || 'null');
  if (typeof pending?.email === 'string') loginForm.elements.email.value = pending.email;
} catch {
  // Continue without a saved project email if browser storage is unavailable.
}
if (new URLSearchParams(window.location.search).has('signed-out')) {
  loginStatus.textContent = 'You have signed out.';
  window.JengaLinkI18n?.translateElement(loginStatus);
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  const formData = new FormData(loginForm);
  button.disabled = true;
  loginStatus.textContent = 'Signing in…';
  loginStatus.classList.remove('is-error', 'is-success');
  window.JengaLinkI18n?.translateElement(loginStatus);
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: trimmedFormValue(formData, 'email'),
        password: formData.get('password'),
      }),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The server returned an unreadable response. Please try again.');
    }
    if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
    window.location.assign('/app');
  } catch (error) {
    loginStatus.textContent = error.message;
    loginStatus.classList.add('is-error');
    window.JengaLinkI18n?.translateElement(loginStatus);
  } finally {
    button.disabled = false;
  }
});

