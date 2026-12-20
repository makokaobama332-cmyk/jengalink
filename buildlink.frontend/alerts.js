'use strict';

function uiText(value) {
  return window.JengaLinkI18n?.translate(value) || value;
}

function escapeAlertHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function sweetAlertClasses(danger = false) {
  return {
    popup: 'buildlink-sweet-popup',
    title: 'buildlink-sweet-title',
    htmlContainer: 'buildlink-sweet-body',
    confirmButton: danger ? 'buildlink-sweet-danger' : 'buildlink-sweet-confirm',
    cancelButton: 'buildlink-sweet-cancel',
  };
}

async function askSweetConfirm({
  title,
  text = '',
  html,
  confirmText = 'Continue',
  cancelText = 'Not yet',
  icon = 'warning',
  danger = false,
}) {
  const translatedTitle = uiText(title);
  const translatedText = text ? uiText(text) : '';
  if (typeof Swal === 'undefined') {
    return window.confirm(translatedText ? `${translatedTitle}\n\n${translatedText}` : translatedTitle);
  }
  const result = await Swal.fire({
    title: translatedTitle,
    ...(html ? { html } : { text: translatedText }),
    icon,
    showCancelButton: true,
    focusCancel: true,
    confirmButtonText: uiText(confirmText),
    cancelButtonText: uiText(cancelText),
    reverseButtons: true,
    customClass: sweetAlertClasses(danger),
  });
  return result.isConfirmed;
}

async function showSweetNotice({
  title,
  text = '',
  icon = 'success',
  confirmText = 'Continue',
}) {
  if (typeof Swal === 'undefined') return;
  await Swal.fire({
    title: uiText(title),
    text: text ? uiText(text) : '',
    icon,
    confirmButtonText: uiText(confirmText),
    customClass: sweetAlertClasses(icon === 'error'),
  });
}
