'use strict';

document.querySelectorAll('input[type="password"]').forEach((input) => {
  const wrapper = document.createElement('span');
  wrapper.className = 'password-input-wrapper';
  input.parentElement.insertBefore(wrapper, input);
  wrapper.append(input);

  const toggle = document.createElement('button');
  toggle.className = 'password-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.innerHTML = `
    <svg class="password-toggle-icon password-toggle-icon--show" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
    <svg class="password-toggle-icon password-toggle-icon--hide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m3 3 18 18"></path>
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
      <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.9"></path>
      <path d="M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 3-.4"></path>
    </svg>`;
  wrapper.append(toggle);

  const updateLabel = () => {
    const label = input.type === 'password' ? 'Show password' : 'Hide password';
    toggle.setAttribute('aria-label', window.JengaLinkI18n?.translate(label) || label);
  };
  updateLabel();
  document.querySelectorAll('[data-language-switch]').forEach((languageSwitch) => {
    languageSwitch.addEventListener('change', updateLabel);
  });

  toggle.addEventListener('click', () => {
    const isVisible = input.type === 'password';
    input.type = isVisible ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(isVisible));
    updateLabel();
  });
});
