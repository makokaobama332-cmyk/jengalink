'use strict';

const nav = document.querySelector('.nav');
const navToggle = document.querySelector('.nav-toggle');
const catalogData = { trades: [], supplierCategories: [], locations: {} };
const guestReviewTokensInMemory = new Map();
let pendingGuestProjectClaim = null;
let activeClientRequestId = null;
let clientAppShellBound = false;
let clientUnreadPollTimer = null;
let proAppShellBound = false;
let proProjectFilter = 'active';
let proCachedRequests = [];
let supplierAppShellBound = false;
let supplierCachedRequests = [];
let progressCategoryFilter = 'all';
let progressShowArchived = false;

const PROGRESS_NOTE_MAX_CHARS = 1000;
const MAX_PROGRESS_ATTACHMENTS = 4;
const PROGRESS_CATEGORIES = [
  { id: 'general', label: 'General update' },
  { id: 'milestone', label: 'Milestone update' },
  { id: 'weather', label: 'Weather delay' },
  { id: 'materials', label: 'Material delivery' },
  { id: 'inspection', label: 'Inspection' },
];

function trimmedText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function displayProjectType(value) {
  const labels = {
    residential: 'Residential construction',
    commercial: 'Commercial construction',
    renovation: 'Renovation or extension',
    other: 'Other',
  };
  if (labels[value]) return labels[value];
  const match = (catalogData.projectTypes || []).find((type) => type.id === value);
  return match?.label || 'Construction project';
}

function clientRequestStatusLabel(status) {
  return {
    received: 'Waiting for your professional choices',
    reviewing: 'Waiting for your professional choices',
    matched: 'Professionals selected; awaiting their responses',
    completed: 'Completed',
    archived: 'Archived',
    cancelled: 'Cancelled',
  }[status] || 'Waiting for your professional choices';
}

function clientRequestStatusShort(status) {
  return {
    received: 'Choose your team',
    reviewing: 'Choose your team',
    matched: 'Awaiting responses',
    completed: 'Completed',
    archived: 'Archived',
    cancelled: 'Cancelled',
  }[status] || 'Choose your team';
}

function choiceName(checkbox) {
  return checkbox?.closest('label')?.querySelector('strong')?.textContent?.trim() || '';
}

async function confirmTeamWithSweetAlert({ professionals, suppliers }) {
  const professionalItems = professionals.map((item) => (
    `<li><strong>${escapeAlertHtml(uiText(item.trade))}</strong> · ${escapeAlertHtml(item.name)}</li>`
  )).join('');
  const supplierItems = suppliers.length
    ? suppliers.map((item) => (
      `<li><strong>${escapeAlertHtml(uiText(item.category))}</strong> · ${escapeAlertHtml(item.name)}</li>`
    )).join('')
    : `<li>${escapeAlertHtml(uiText('No suppliers selected. You can add them later.'))}</li>`;
  const summary = `${uiText('Selected professionals and suppliers will be asked to accept this project.')}\n\n${
    uiText('Professionals')
  }: ${professionals.map((item) => `${uiText(item.trade)} · ${item.name}`).join(', ')}\n${
    uiText('Suppliers')
  }: ${suppliers.length
    ? suppliers.map((item) => `${uiText(item.category)} · ${item.name}`).join(', ')
    : uiText('No suppliers selected. You can add them later.')}`;

  if (typeof Swal === 'undefined') return window.confirm(summary);

  const result = await Swal.fire({
    title: uiText('Confirm your team?'),
    html: `
      <p class="sweet-confirm-lead">${escapeAlertHtml(uiText('Selected professionals and suppliers will be asked to accept this project.'))}</p>
      <div class="sweet-confirm-groups">
        <section>
          <h3>${escapeAlertHtml(uiText('Professionals'))}</h3>
          <ul>${professionalItems}</ul>
        </section>
        <section>
          <h3>${escapeAlertHtml(uiText('Suppliers'))}</h3>
          <ul>${supplierItems}</ul>
        </section>
      </div>
    `,
    icon: 'question',
    showCancelButton: true,
    focusCancel: true,
    confirmButtonText: uiText('Yes, confirm my team'),
    cancelButtonText: uiText('Not yet'),
    confirmButtonColor: '#c45c26',
    cancelButtonColor: '#5c564c',
    reverseButtons: true,
    customClass: {
      popup: 'buildlink-sweet-popup',
      title: 'buildlink-sweet-title',
      htmlContainer: 'buildlink-sweet-body',
      confirmButton: 'buildlink-sweet-confirm',
      cancelButton: 'buildlink-sweet-cancel',
    },
  });
  return result.isConfirmed;
}

async function showTeamConfirmedAlert() {
  await showSweetNotice({
    title: 'Team confirmed',
    text: 'Your choices have been sent. You can track their responses on this page.',
  });
}

function saveGuestReviewToken(requestId, token) {
  if (!/^[\da-f-]{36}$/i.test(requestId) || !/^[\da-f]{64}$/i.test(token)) {
    throw new Error('The private project link is invalid.');
  }
  guestReviewTokensInMemory.set(requestId, token);
  const stored = JSON.parse(localStorage.getItem('buildlink-review-tokens') || '{}');
  const tokens = stored && typeof stored === 'object' && !Array.isArray(stored)
    ? { ...stored }
    : {};
  tokens[requestId] = token;
  localStorage.setItem('buildlink-review-tokens', JSON.stringify(tokens));
}

function guestProjectAccessUrl(requestId, token) {
  if (!/^[\da-f-]{36}$/i.test(requestId) || !/^[\da-f]{64}$/i.test(token)) {
    throw new Error('The private project link is invalid.');
  }
  const link = new URL('/request', window.location.href);
  link.hash = `guest-project-access?request=${encodeURIComponent(requestId)}&token=${encodeURIComponent(token)}`;
  return link.toString();
}

function createGuestProjectLinkActions(requestId, token) {
  const actions = makeElement('div', 'guest-project-return-actions');
  const privateLink = guestProjectAccessUrl(requestId, token);
  const openLink = makeElement('a', 'btn btn-secondary', 'Open private project link');
  openLink.href = privateLink;
  openLink.target = '_blank';
  openLink.rel = 'noopener noreferrer';
  const copyButton = makeElement('button', 'btn btn-secondary', 'Copy return link');
  copyButton.type = 'button';
  const status = makeElement('p', 'portal-status');
  status.setAttribute('role', 'status');
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(privateLink);
      setStatus(status, 'Private return link copied. Keep it somewhere safe.');
    } catch {
      const input = document.createElement('input');
      input.type = 'url';
      input.readOnly = true;
      input.value = privateLink;
      actions.insertBefore(input, status);
      input.focus();
      input.select();
      setStatus(status, 'Automatic copy is unavailable. The link is selected; copy it manually.');
    }
  });
  actions.append(openLink, copyButton, status);
  return actions;
}

function rememberGuestProjectAccessLink() {
  const prefix = '#guest-project-access?';
  if (!window.location.hash.startsWith(prefix)) return false;
  const parameters = new URLSearchParams(window.location.hash.slice(prefix.length));
  const requestId = parameters.get('request') || '';
  const token = parameters.get('token') || '';
  if (!/^[\da-f-]{36}$/i.test(requestId) || !/^[\da-f]{64}$/i.test(token)) {
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
    const reviewStatus = document.querySelector('#client-reviews-status');
    if (reviewStatus) setStatus(reviewStatus, 'This private project link is invalid.', true);
    return false;
  }
  const guestProjectAccessStatus = document.querySelector('#guest-project-access-status');
  try {
    saveGuestReviewToken(requestId, token);
  } catch {
    if (guestProjectAccessStatus) {
      setStatus(guestProjectAccessStatus, 'This browser cannot save site data. Sign in to a client account to keep access to this project.');
    }
  }
  pendingGuestProjectClaim = { requestId, reviewToken: token, email: null, name: '' };
  try {
    localStorage.setItem('buildlink-pending-project-claim', JSON.stringify(pendingGuestProjectClaim));
  } catch {
    // Keep the request token in memory when browser storage is unavailable.
  }
  const accountEmail = document.querySelector('#project-account-email');
  if (accountEmail) accountEmail.readOnly = false;
  if (guestProjectAccessStatus) {
    setStatus(guestProjectAccessStatus, 'Create a client password with this private project link. Any email can save the project to your account.');
  }
  openGuestProjectDialog();
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}`,
  );
  return true;
}

if (navToggle && nav) {
  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

async function renderPublicFeedback() {
  const container = document.querySelector('#public-feedback');
  if (!container) return;
  const { feedback } = await api('/api/public/feedback');
  container.replaceChildren();
  const section = container.closest('.public-feedback-section');
  if (!feedback.length) {
    if (section) section.hidden = true;
    return;
  }
  if (section) section.hidden = false;
  feedback.forEach((entry) => {
    const card = makeElement('article', 'public-feedback-card');
    const score = Math.max(0, Math.min(5, Number(entry.rating) || 0));
    const stars = makeElement('p', 'public-feedback-rating');
    appendStarMarks(stars, score);
    stars.append(makeElement('span', 'rating-value', `${score}/5`));
    stars.setAttribute('aria-label', `${score} out of 5 stars`);
    window.JengaLinkI18n?.translateElement(stars);
    card.append(stars);
    const role = entry.targetType === 'professional' ? 'Professional'
      : entry.targetType === 'supplier' ? 'Supplier' : 'Project';
    card.append(makeElement('p', 'public-feedback-kicker', entry.targetDetail ? `${role} · ${entry.targetDetail}` : role));
    card.append(makeElement('h3', '', entry.targetName));
    if (entry.comment) card.append(makeElement('blockquote', 'public-feedback-comment', entry.comment));
    if (entry.media?.length) {
      const mediaGallery = makeElement('div', 'feedback-media-gallery');
      entry.media.forEach((media) => {
        if (media.kind === 'image') {
          const image = document.createElement('img');
          image.src = media.url;
          image.alt = `Client-shared project photo for ${role.toLowerCase()} feedback`;
          image.loading = 'lazy';
          mediaGallery.append(image);
        } else {
          const video = document.createElement('video');
          video.src = media.url;
          video.controls = true;
          video.preload = 'metadata';
          video.setAttribute('aria-label', `Client-shared project video for ${role.toLowerCase()} feedback`);
          mediaGallery.append(video);
        }
      });
      card.append(mediaGallery);
    }
    const reviewedOn = entry.createdAt ? new Date(entry.createdAt).toLocaleDateString(undefined, {
      day: 'numeric', month: 'short', year: 'numeric',
    }) : '';
    const context = [entry.projectType, entry.place || entry.region, reviewedOn].filter(Boolean).join(' · ');
    if (context) card.append(makeElement('p', 'record-meta', context));
    container.append(card);
  });
  capturePageForms(container);
}

function createStarRatingFieldset(name) {
  const stars = makeElement('fieldset', 'star-rating');
  stars.append(makeElement('legend', '', 'Rating'));
  const choices = makeElement('div', 'star-rating-choices');
  const selected = makeElement('span', 'star-rating-selected', 'Choose 1 to 5 stars');
  const paintStars = (value) => {
    choices.querySelectorAll('.star-choice').forEach((choice) => {
      const starValue = Number(choice.querySelector('input')?.value);
      choice.classList.toggle('is-filled', starValue <= value);
    });
  };
  for (let value = 1; value <= 5; value += 1) {
    const label = makeElement('label', 'star-choice');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = name;
    radio.value = String(value);
    radio.required = true;
    const visual = makeElement('span', 'star-symbol', '★');
    visual.setAttribute('aria-hidden', 'true');
    label.append(radio, visual, makeElement('span', 'visually-hidden', `${value} out of 5 stars`));
    radio.addEventListener('change', () => {
      paintStars(value);
      selected.textContent = `${value}/5`;
    });
    label.addEventListener('mouseenter', () => paintStars(value));
    choices.append(label);
  }
  choices.addEventListener('mouseleave', () => {
    const checked = choices.querySelector('input:checked');
    paintStars(checked ? Number(checked.value) : 0);
  });
  stars.append(choices, selected);
  return stars;
}

function readableError(error, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof Error && typeof error.message === 'string' && error.message.trim()) {
    return error.message;
  }
  if (typeof error === 'string' && error.trim()) return error;
  return fallback;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an unreadable response. Please try again.');
  }
  if (!response.ok) {
    const message = typeof result?.error === 'string' && result.error.trim()
      ? result.error
      : 'The request could not be completed.';
    throw new Error(message);
  }
  return result;
}

async function uploadDocument(path, file) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      'X-Document-Name': encodeURIComponent(file.name),
    },
    body: file,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The document could not be uploaded.');
  }
  if (!response.ok) throw new Error(result.error || 'The document could not be uploaded.');
  return result;
}

async function uploadMedia(path, file, headers = {}) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': file.type,
      'X-Media-Name': encodeURIComponent(file.name),
      ...headers,
    },
    body: file,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The media could not be uploaded.');
  }
  if (!response.ok) throw new Error(result.error || 'The media could not be uploaded.');
  return result;
}

function setStatus(element, message, isError = false) {
  if (!element) return;
  const safeMessage = typeof message === 'string'
    ? message
    : message == null ? 'Something went wrong. Please try again.' : String(message);
  element.textContent = safeMessage;
  element.classList.toggle('is-error', isError);
  element.classList.toggle('is-success', Boolean(safeMessage) && !isError);
  window.JengaLinkI18n?.translateElement(element);
}

async function loadProjectCatalog() {
  const catalog = await api('/api/catalog');
  catalogData.trades = catalog.trades;
  catalogData.supplierCategories = catalog.supplierCategories;
  catalogData.projectTypes = catalog.projectTypes || [];
  catalogData.locations = catalog.locations;

  const typeSelect = document.querySelector('#project-type');
  const professionSelect = document.querySelector('#professional-profession');

  configureLocationFields({
    region: document.querySelector('#project-region'),
    district: document.querySelector('#project-district'),
    ward: document.querySelector('#project-ward'),
  });
  const professionalLocationFields = {
    region: document.querySelector('#professional-region'),
    district: document.querySelector('#professional-district'),
    ward: document.querySelector('#professional-ward'),
  };
  if (Object.values(professionalLocationFields).every(Boolean)) {
    configureLocationFields(professionalLocationFields);
  }
  const supplierLocationFields = {
    region: document.querySelector('#supplier-region'),
    district: document.querySelector('#supplier-district'),
    ward: document.querySelector('#supplier-ward'),
  };
  if (Object.values(supplierLocationFields).every(Boolean)) {
    configureLocationFields(supplierLocationFields);
  }
  configureLocationFields({
    region: document.querySelector('#supplier-profile-region'),
    district: document.querySelector('#supplier-profile-district'),
    ward: document.querySelector('#supplier-profile-ward'),
  });

  if (typeSelect) {
    typeSelect.replaceChildren(new Option('Choose a project type', ''));
    catalog.projectTypes.forEach((type) => typeSelect.add(new Option(type.label, type.id)));
  }

  populateCheckboxOptions(
    '#project-trades',
    catalog.trades,
    'trades',
    'Search professions',
  );

  populateCheckboxOptions(
    '#project-supplier-categories',
    catalog.supplierCategories.map((category) => ({ ...category, label: category.name })),
    'supplierCategories',
    'Search supply categories',
  );

  if (professionSelect) {
    professionSelect.replaceChildren(new Option('Choose your profession', ''));
    catalog.trades.forEach((trade) => professionSelect.add(new Option(trade.name, trade.id)));
  }

  for (const supplierTypeSelect of [
    document.querySelector('#supplier-form [name="businessType"]'),
    document.querySelector('#supplier-join-form [name="businessType"]'),
    document.querySelector('#supplier-profile-form [name="businessType"]'),
  ].filter(Boolean)) {
    supplierTypeSelect.replaceChildren(new Option('Choose a supply category', ''));
    catalog.supplierCategories.forEach((category) => {
      supplierTypeSelect.add(new Option(category.name, category.id));
    });
  }
  window.JengaLinkI18n?.translateElement(document.body);
}

function populateCheckboxOptions(fieldsetSelector, options, inputName, searchLabel) {
  const fieldset = document.querySelector(fieldsetSelector);
  if (!fieldset) return;
  const search = fieldset.querySelector('.choice-search');
  const list = fieldset.querySelector('.choice-options');
  const labels = [];
  list.replaceChildren();

  options.forEach((option) => {
    const label = makeElement('label', 'checkbox-label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = inputName;
    checkbox.value = option.id;
    label.append(checkbox, document.createTextNode(option.label || option.name));
    checkbox.addEventListener('change', updateSummary);
    list.append(label);
    labels.push({ label, text: (option.label || option.name).toLocaleLowerCase() });
  });

  function updateSummary() {
    const selected = checkedValues(fieldset);
    fieldset.dataset.selectedCount = String(selected.length);
    const count = fieldset.querySelector('.choice-selection-count');
    count.textContent = `${selected.length} selected`;
    window.JengaLinkI18n?.translateElement(count);
  }

  search.setAttribute('aria-label', searchLabel);
  window.JengaLinkI18n?.translateElement(fieldset);
  search.value = '';
  search.addEventListener('input', () => {
    const query = trimmedText(search.value).toLocaleLowerCase();
    labels.forEach(({ label, text }) => {
      label.hidden = Boolean(query) && !text.includes(query);
    });
    let emptyResult = list.querySelector('.choice-no-results');
    if (query && !labels.some(({ text }) => text.includes(query))) {
      if (!emptyResult) {
        emptyResult = makeElement('p', 'choice-no-results', 'No matching options.');
        list.append(emptyResult);
      }
    } else {
      emptyResult?.remove();
    }
  });
  requestForm?.addEventListener('reset', () => {
    window.requestAnimationFrame(updateSummary);
  });
  updateSummary();
}

function configureLocationFields(fields, savedLocation = {}) {
  const { region, district, ward } = fields;
  if (!region || !district || !ward) return;
  region.replaceChildren(new Option('Choose a county', ''));
  Object.keys(catalogData.locations).forEach((regionName) => {
    region.add(new Option(regionName, regionName, false, regionName === savedLocation.region));
  });

  function updateDistricts(selectedDistrict = '', selectedWard = '') {
    const districtMap = catalogData.locations[region.value]?.districts || {};
    district.replaceChildren(new Option('Choose a sub-county', ''));
    Object.keys(districtMap).forEach((districtName) => {
      district.add(new Option(districtName, districtName, false, districtName === selectedDistrict));
    });
    district.disabled = !region.value;
    updateWards(selectedWard, selectedDistrict);
    window.JengaLinkI18n?.translateElement(region.closest('form') || document.body);
  }

  function updateWards(selectedWard = '', selectedDistrict = district.value) {
    const wards = catalogData.locations[region.value]?.districts?.[selectedDistrict]?.wards || [];
    ward.replaceChildren(new Option('Choose a ward', ''));
    wards.forEach((wardName) => {
      ward.add(new Option(wardName, wardName, false, wardName === selectedWard));
    });
    ward.disabled = !selectedDistrict;
    window.JengaLinkI18n?.translateElement(region.closest('form') || document.body);
  }

  if (!region.dataset.locationHandlersAttached) {
    region.addEventListener('change', () => updateDistricts());
    district.addEventListener('change', () => updateWards());
    region.dataset.locationHandlersAttached = 'true';
  }
  updateDistricts(savedLocation.district || '', savedLocation.ward || '');
  window.JengaLinkI18n?.translateElement(region.closest('form') || document.body);
}

const catalogPromise = loadProjectCatalog();
const requestForm = document.querySelector('#project-request-form');
const projectClientAccountForm = document.querySelector('#project-client-account-form');
const requestStatus = document.querySelector('#project-request-status');
const guestProjectAccess = document.querySelector('#guest-project-access');
const guestProjectAccessStatus = document.querySelector('#guest-project-access-status');
function openGuestProjectDialog() {
  if (!guestProjectAccess || guestProjectAccess.open) return;
  try {
    guestProjectAccess.showModal();
  } catch {
    guestProjectAccess.setAttribute('open', '');
  }
  window.requestAnimationFrame(() => document.querySelector('#project-account-password')?.focus());
}

function closeGuestProjectDialog() {
  if (guestProjectAccess?.open && typeof guestProjectAccess.close === 'function') {
    guestProjectAccess.close();
  } else {
    guestProjectAccess?.removeAttribute('open');
  }
}

guestProjectAccess?.addEventListener('cancel', (event) => event.preventDefault());

try {
  const savedClaim = JSON.parse(localStorage.getItem('buildlink-pending-project-claim') || 'null');
  if (savedClaim && /^[\da-f-]{36}$/i.test(savedClaim.requestId || '')
      && /^[\da-f]{64}$/i.test(savedClaim.reviewToken || '')
      && (!savedClaim.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(savedClaim.email))) {
    pendingGuestProjectClaim = savedClaim;
    openGuestProjectDialog();
    const claimName = document.querySelector('#project-account-name');
    const claimEmail = document.querySelector('#project-account-email');
    if (claimName) claimName.value = savedClaim.name || '';
    if (claimEmail) {
      claimEmail.value = savedClaim.email || '';
      claimEmail.readOnly = Boolean(savedClaim.email);
    }
    setStatus(guestProjectAccessStatus, 'Finish creating your client password to save your project.');
  }
} catch {
  // Continue without a saved claim if browser storage is unavailable.
}
let signedInUser = null;
let proUnreadPollTimer = null;
let supplierUnreadPollTimer = null;

function paintClientHomePhoto(user = signedInUser) {
  const photo = document.querySelector('#client-home-photo');
  const fallback = document.querySelector('#client-home-photo-fallback');
  const label = document.querySelector('#client-home-photo-label');
  const button = document.querySelector('#client-home-photo-button');
  if (!photo || !fallback) return;
  const photoUrl = trimmedText(user?.photoUrl);
  if (photoUrl) {
    photo.src = photoUrl;
    photo.alt = `${trimmedText(user?.name) || 'Client'} profile photo`;
    photo.hidden = false;
    fallback.hidden = true;
    if (label) label.textContent = 'Change photo';
    if (button) {
      button.setAttribute('aria-label', 'Change profile photo');
      button.title = 'Photo on file. Tap to upload a new one.';
    }
  } else {
    photo.removeAttribute('src');
    photo.alt = '';
    photo.hidden = true;
    fallback.hidden = false;
    if (label) label.textContent = 'Add photo';
    if (button) {
      button.setAttribute('aria-label', 'Upload profile photo');
      button.title = 'Add a profile photo';
    }
  }
  window.JengaLinkI18n?.translateElement(button || label);
}

function syncSessionUser(user) {
  if (!user) return;
  signedInUser = user;
  updateDashboardTitle(user);
  updateSignedInNavigation(user);
  if (user.role === 'client') {
    const homeName = document.querySelector('#client-home-name');
    if (homeName) homeName.textContent = trimmedText(user.name) || trimmedText(user.email) || 'Client';
    paintClientHomePhoto(user);
  }
}

async function uploadHomePhoto(file, { path, statusId, onSuccess, buttonId }) {
  const status = document.querySelector(statusId);
  const button = buttonId ? document.querySelector(buttonId) : status?.closest('.pro-home-identity')?.querySelector('.home-photo-button');
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setStatus(status, 'Choose a JPEG, PNG, or WebP photo.', true);
    if (button) button.title = 'Choose a JPEG, PNG, or WebP photo.';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    setStatus(status, 'Profile photos must be 5 MB or smaller.', true);
    if (button) button.title = 'Profile photos must be 5 MB or smaller.';
    return;
  }
  if (button) {
    button.disabled = true;
    button.classList.add('is-uploading');
    button.title = 'Uploading your photo…';
  }
  setStatus(status, 'Uploading your photo…');
  try {
    const result = await uploadMedia(path, file);
    await onSuccess?.(result);
    setStatus(status, 'Profile photo updated.');
    if (button) {
      button.title = 'Profile photo updated.';
      button.classList.add('is-upload-success');
      window.setTimeout(() => button.classList.remove('is-upload-success'), 2400);
    }
    if (status) {
      window.clearTimeout(status._clearPhotoStatus);
      status._clearPhotoStatus = window.setTimeout(() => {
        if (status.textContent === 'Profile photo updated.') setStatus(status, '');
      }, 4000);
    }
  } catch (error) {
    setStatus(status, error.message, true);
    if (button) button.title = error.message || 'Photo upload failed.';
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove('is-uploading');
    }
  }
}

function bindHomePhotoUpload(buttonId, inputId, options) {
  const button = document.querySelector(buttonId);
  const input = document.querySelector(inputId);
  button?.addEventListener('click', () => {
    if (button.disabled) return;
    input?.click();
  });
  input?.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) await uploadHomePhoto(file, { ...options, buttonId });
  });
}

async function refreshProfessionalWorkspace() {
  const user = (await api('/api/auth/me')).user;
  syncSessionUser(user);
  await renderProfessionalWorkspace(user);
}

async function refreshSupplierWorkspace() {
  const user = (await api('/api/auth/me')).user;
  syncSessionUser(user);
  await renderSupplierWorkspace();
}

function checkedValues(container) {
  return Array.from(container.querySelectorAll('input[type="checkbox"]:checked'), (checkbox) => checkbox.value);
}

function updateClientAppBell(unreadTotal) {
  const count = Math.max(0, Number(unreadTotal) || 0);
  const bellCount = document.querySelector('#client-app-bell-count');
  if (bellCount) {
    bellCount.textContent = count > 99 ? '99+' : String(count);
    bellCount.hidden = count < 1;
  }
  const messagesNav = document.querySelector('.client-nav-item[data-client-panel="messages"]');
  if (messagesNav) {
    let badge = messagesNav.querySelector('.client-nav-unread');
    if (count < 1) {
      badge?.remove();
    } else {
      if (!badge) {
        badge = makeElement('span', 'client-nav-unread', String(count));
        messagesNav.append(badge);
      } else {
        badge.textContent = String(count);
      }
    }
  }
  const bell = document.querySelector('#client-app-bell');
  if (bell) {
    bell.setAttribute(
      'aria-label',
      count ? `Notifications, ${count} unread message${count === 1 ? '' : 's'}` : 'Notifications',
    );
  }
}

async function refreshClientNotificationBell() {
  if (signedInUser?.role !== 'client') return;
  if (document.querySelector('#client-dashboard.client-app')?.hidden) return;
  try {
    const result = await api('/api/client/requests');
    const unreadTotal = (result.requests || []).reduce(
      (sum, projectRequest) => sum + (projectRequest.unreadMessages || 0),
      0,
    );
    updateClientAppBell(unreadTotal);
    const messagesStat = document.querySelector('#client-stat-messages');
    if (messagesStat) messagesStat.textContent = String(unreadTotal);
  } catch {
    // Keep the last badge if the unread poll fails.
  }
}

function startClientUnreadPolling() {
  if (clientUnreadPollTimer) return;
  refreshClientNotificationBell();
  clientUnreadPollTimer = window.setInterval(() => {
    refreshClientNotificationBell();
  }, 15000);
}

function stopClientUnreadPolling() {
  if (!clientUnreadPollTimer) return;
  window.clearInterval(clientUnreadPollTimer);
  clientUnreadPollTimer = null;
}

async function refreshProNotificationBell() {
  if (signedInUser?.role !== 'professional') return;
  if (document.querySelector('#professional-dashboard.pro-app')?.hidden) return;
  try {
    const result = await api('/api/professional/requests');
    const requests = result.requests || [];
    const unreadTotal = requests.reduce((sum, item) => sum + (item.unreadMessages || 0), 0);
    updateProAppBell(unreadTotal);
    const messagesStat = document.querySelector('#pro-stat-messages');
    if (messagesStat) messagesStat.textContent = String(unreadTotal);
    proCachedRequests = requests;
    updateProProjectTabCounts(requests);
  } catch {
    // Keep the last badge if the unread poll fails.
  }
}

function startProUnreadPolling() {
  if (proUnreadPollTimer) return;
  refreshProNotificationBell();
  proUnreadPollTimer = window.setInterval(() => {
    refreshProNotificationBell();
  }, 15000);
}

function stopProUnreadPolling() {
  if (!proUnreadPollTimer) return;
  window.clearInterval(proUnreadPollTimer);
  proUnreadPollTimer = null;
}

async function refreshSupplierNotificationBell() {
  if (signedInUser?.role !== 'supplier') return;
  if (document.querySelector('#supplier-dashboard.supplier-app')?.hidden) return;
  try {
    const result = await api('/api/supplier/requests');
    const requests = result.requests || [];
    const unreadTotal = requests.reduce((sum, item) => sum + (item.unreadMessages || 0), 0);
    updateSupplierAppBell(unreadTotal);
    const messagesStat = document.querySelector('#supplier-stat-messages');
    if (messagesStat) messagesStat.textContent = String(unreadTotal);
    supplierCachedRequests = requests;
  } catch {
    // Keep the last badge if the unread poll fails.
  }
}

function startSupplierUnreadPolling() {
  if (supplierUnreadPollTimer) return;
  refreshSupplierNotificationBell();
  supplierUnreadPollTimer = window.setInterval(() => {
    refreshSupplierNotificationBell();
  }, 15000);
}

function stopSupplierUnreadPolling() {
  if (!supplierUnreadPollTimer) return;
  window.clearInterval(supplierUnreadPollTimer);
  supplierUnreadPollTimer = null;
}

function showClientAppPanel(panelId) {
  const app = document.querySelector('#client-dashboard.client-app');
  if (!app) return;
  const resolved = panelId || 'overview';
  app.querySelectorAll('.client-panel').forEach((panel) => {
    panel.hidden = panel.dataset.clientPanel !== resolved;
  });
  app.querySelectorAll('.client-nav-item, .client-bottom-nav .pro-bottom-item').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.clientPanel === resolved);
  });
  if (resolved === 'messages') {
    // Opening Messages marks unread as read and refreshes the bell count.
    document.querySelectorAll('#client-messages-host .conversation-toolbar .btn').forEach((button) => {
      button.click();
    });
  }
  const reviewsStatus = document.querySelector('#client-reviews-status');
  if (reviewsStatus && !reviewsStatus.classList.contains('is-error')) {
    reviewsStatus.hidden = !['overview', 'team'].includes(resolved);
  }
}

function getStoredActiveClientRequestId() {
  try {
    return sessionStorage.getItem('jengalink-active-client-request') || null;
  } catch {
    return null;
  }
}

function setActiveClientRequestId(requestId) {
  activeClientRequestId = requestId || null;
  try {
    if (requestId) sessionStorage.setItem('jengalink-active-client-request', requestId);
    else sessionStorage.removeItem('jengalink-active-client-request');
  } catch {
    // Session storage may be unavailable in private browsing.
  }
}

function pickActiveClientReview(reviews) {
  const valid = reviews.filter((review) => !review.error);
  if (!valid.length) return null;
  const stored = activeClientRequestId || getStoredActiveClientRequestId();
  return valid.find((review) => review.requestId === stored) || valid[0];
}

function setupClientAppShell(reviews) {
  const app = document.querySelector('#client-dashboard.client-app');
  if (!app) return null;
  const valid = reviews.filter((review) => !review.error);
  const active = pickActiveClientReview(valid);
  if (active) setActiveClientRequestId(active.requestId);

  const titleEl = document.querySelector('#client-app-project-title');
  const placeEl = document.querySelector('#client-app-project-place');
  const statusPill = document.querySelector('#client-app-project-status');
  const switcher = document.querySelector('#client-project-switcher');
  const switcherWrap = document.querySelector('#client-project-switcher-wrap');
  const homeName = document.querySelector('#client-home-name');

  if (homeName) {
    homeName.textContent = trimmedText(signedInUser?.name) || trimmedText(signedInUser?.email) || 'Client';
  }
  paintClientHomePhoto(signedInUser);

  const unreadTotal = valid.reduce((sum, review) => sum + (review.unreadMessages || 0), 0);
  const teamCount = active
    ? (active.selectedProfessionalIds || []).length + (active.selectedSupplierIds || []).length
    : 0;
  const openQuotes = active
    ? [...(active.labourQuotes || []), ...(active.materialQuotes || [])]
      .filter((quote) => ['submitted', 'stock-check'].includes(quote.status)).length
      + (active.changeOrders || []).filter((order) => order.status === 'submitted').length
    : 0;
  const setStat = (id, value) => {
    const el = document.querySelector(id);
    if (el) el.textContent = String(value);
  };
  setStat('#client-stat-team', teamCount);
  setStat('#client-stat-quotes', openQuotes);
  setStat('#client-stat-messages', unreadTotal);
  updateClientAppBell(unreadTotal);
  startClientUnreadPolling();

  if (switcher) {
    switcher.replaceChildren();
    if (!valid.length) {
      switcher.append(new Option('No projects yet', ''));
      switcher.disabled = true;
      if (switcherWrap) switcherWrap.hidden = true;
    } else {
      switcher.disabled = false;
      if (switcherWrap) switcherWrap.hidden = valid.length < 2;
      valid.forEach((review) => {
        const place = [review.location?.ward, review.location?.district]
          .filter(Boolean)
          .join(', ');
        const label = place
          ? `${displayProjectType(review.projectType)} · ${place}`
          : displayProjectType(review.projectType);
        switcher.append(new Option(label, review.requestId, false, review.requestId === active?.requestId));
      });
    }
  }

  if (!active) {
    if (titleEl) titleEl.textContent = 'Your projects';
    if (placeEl) placeEl.textContent = 'Start a project to open your team workspace.';
    if (statusPill) statusPill.hidden = true;
  } else {
    const place = [active.location?.ward, active.location?.district, active.location?.region]
      .filter(Boolean)
      .join(', ');
    if (titleEl) titleEl.textContent = displayProjectType(active.projectType);
    if (placeEl) placeEl.textContent = place || 'Location not set';
    if (statusPill) {
      statusPill.hidden = false;
      statusPill.textContent = clientRequestStatusLabel(active.status);
      statusPill.classList.toggle('is-done', ['completed', 'archived'].includes(active.status));
      statusPill.classList.toggle('is-cancelled', active.status === 'cancelled');
    }
  }
  window.JengaLinkI18n?.translateElement(app);

  if (!clientAppShellBound) {
    clientAppShellBound = true;
    app.querySelectorAll('button[data-client-panel]').forEach((button) => {
      button.addEventListener('click', () => showClientAppPanel(button.dataset.clientPanel));
    });
    app.querySelectorAll('[data-client-goto]').forEach((button) => {
      button.addEventListener('click', () => showClientAppPanel(button.dataset.clientGoto));
    });
    const teamMenu = document.querySelector('#client-team-add-menu');
    const teamToggle = document.querySelector('#client-team-add-toggle');
    const closeTeamMenu = () => {
      if (!teamMenu || !teamToggle) return;
      teamMenu.hidden = true;
      teamToggle.setAttribute('aria-expanded', 'false');
    };
    teamToggle?.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!teamMenu) return;
      const nextOpen = teamMenu.hidden;
      teamMenu.hidden = !nextOpen;
      teamToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });
    document.addEventListener('click', (event) => {
      if (!teamMenu || teamMenu.hidden) return;
      if (event.target.closest('.client-team-cta')) return;
      closeTeamMenu();
    });
    app.querySelectorAll('[data-client-team-action]').forEach((button) => {
      button.addEventListener('click', () => {
        closeTeamMenu();
        showClientAppPanel('team');
        const manage = document.querySelector('#client-team-manage');
        if (manage) manage.hidden = false;
        const target = button.dataset.clientTeamAction;
        const details = manage?.querySelector(
          target === 'add-supplier'
            ? '.supplier-selection-details, .supplier-selection-form'
            : target === 'add-professional'
              ? '.professional-selection-details, .recommendation-form'
              : '.professional-selection-details, .supplier-selection-details, .recommendation-form, .supplier-selection-form',
        );
        if (details?.tagName === 'DETAILS') details.open = true;
        if (target === 'add-any' || target === 'remove-member') {
          manage?.querySelectorAll('details.professional-selection-details, details.supplier-selection-details')
            .forEach((block) => { block.open = true; });
        }
        manage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    document.querySelector('#client-app-bell')?.addEventListener('click', () => showClientAppPanel('messages'));
    document.querySelector('#client-app-logout')?.addEventListener('click', () => {
      document.querySelector('#logout-button')?.click();
    });
    bindHomePhotoUpload('#client-home-photo-button', '#client-home-photo-input', {
      path: '/api/client/photo',
      statusId: '#client-home-photo-status',
      onSuccess: async (result) => {
        if (signedInUser) {
          signedInUser = { ...signedInUser, photoUrl: result.photoUrl || signedInUser.photoUrl };
          paintClientHomePhoto(signedInUser);
        }
        await refreshAfterAction(async () => {
          const me = (await api('/api/auth/me')).user;
          syncSessionUser(me);
          if (document.querySelector('#client-account-requests')) await renderClientWorkspace();
          else await renderClientReviews();
        });
      },
    });
    document.querySelector('#refresh-client-reviews')?.addEventListener('click', async () => {
      const button = document.querySelector('#refresh-client-reviews');
      const status = document.querySelector('#client-reviews-status');
      if (button) button.disabled = true;
      if (status) status.hidden = false;
      setStatus(status, 'Refreshing…');
      try {
        await refreshAfterAction(async () => {
          await renderClientWorkspace();
          await refreshClientNotificationBell();
        });
        setStatus(status, 'Workspace updated.');
      } catch (error) {
        setStatus(status, error.message, true);
      } finally {
        if (button) button.disabled = false;
      }
    });
    switcher?.addEventListener('change', async () => {
      if (!switcher.value) return;
      setActiveClientRequestId(switcher.value);
      await refreshAfterAction(() => (
        document.querySelector('#client-account-requests')
          ? renderClientWorkspace()
          : renderClientReviews()
      ));
      showClientAppPanel('overview');
    });
  }

  const activePanel = app.querySelector('.client-panel[data-client-panel]:not([hidden])')?.dataset.clientPanel
    || app.querySelector('.client-nav-item.is-active')?.dataset.clientPanel
    || 'overview';
  showClientAppPanel(activePanel);
  return active;
}

function clearClientAppHosts() {
  [
    '#client-overview-brief',
    '#client-team-list',
    '#client-team-manage',
    '#client-payments-host',
    '#client-quotes-host',
    '#client-progress-host',
    '#client-messages-host',
    '#client-settings-host',
  ].forEach((selector) => document.querySelector(selector)?.replaceChildren());
  const manage = document.querySelector('#client-team-manage');
  if (manage) manage.hidden = true;
}

function showProAppPanel(panelId) {
  const app = document.querySelector('#professional-dashboard.pro-app');
  if (!app) return;
  const resolved = panelId || 'home';
  app.querySelectorAll('.pro-panel').forEach((panel) => {
    panel.hidden = panel.dataset.proPanel !== resolved;
  });
  app.querySelectorAll('.pro-nav-item, .pro-bottom-item').forEach((button) => {
    const target = button.dataset.proPanel;
    const isActive = target === resolved
      || (['profile-edit', 'profile-verification', 'profile-portfolio'].includes(resolved) && target === 'profile');
    button.classList.toggle('is-active', isActive);
  });
}

function updateProAppBell(unreadTotal) {
  const count = Math.max(0, Number(unreadTotal) || 0);
  const bellCount = document.querySelector('#pro-app-bell-count');
  if (bellCount) {
    bellCount.textContent = count > 99 ? '99+' : String(count);
    bellCount.hidden = count < 1;
  }
  const messagesNav = document.querySelector('.pro-nav-item[data-pro-panel="messages"]');
  if (messagesNav) {
    let badge = messagesNav.querySelector('.client-nav-unread');
    if (count < 1) {
      badge?.remove();
    } else if (!badge) {
      messagesNav.append(makeElement('span', 'client-nav-unread', String(count)));
    } else {
      badge.textContent = String(count);
    }
  }
  const bell = document.querySelector('#pro-app-bell');
  if (bell) {
    bell.setAttribute(
      'aria-label',
      count ? `Messages, ${count} unread` : 'Messages',
    );
  }
}

function setupProAppShell(profile, requests = []) {
  const app = document.querySelector('#professional-dashboard.pro-app');
  if (!app) return;

  const tradeName = catalogData.trades.find((trade) => trade.id === profile.profession)?.name
    || profile.profession
    || 'Professional';
  const place = [profile.ward, profile.district, profile.region].filter(Boolean).join(', ');
  const homeName = document.querySelector('#pro-home-name');
  const homeTrade = document.querySelector('#pro-home-trade');
  const homePlace = document.querySelector('#pro-home-place');
  const homePhoto = document.querySelector('#pro-home-photo');
  const homeFallback = document.querySelector('#pro-home-photo-fallback');
  if (homeName) homeName.textContent = profile.name || 'Professional';
  if (homeTrade) homeTrade.textContent = tradeName;
  if (homePlace) homePlace.textContent = place || 'Location not set';
  if (homePhoto && homeFallback) {
    if (profile.photoUrl) {
      homePhoto.src = profile.photoUrl;
      homePhoto.alt = `${profile.name || 'Professional'} profile photo`;
      homePhoto.hidden = false;
      homeFallback.hidden = true;
    } else {
      homePhoto.hidden = true;
      homeFallback.hidden = false;
    }
  }

  const assigned = (requests || []).filter((item) => item.response !== 'declined').length;
  const acceptedQuotes = (requests || []).reduce((sum, item) => (
    sum + (item.labourQuotes || []).filter((quote) => quote.status === 'accepted').length
  ), 0);
  const verifiedDocs = (profile.documents || []).filter((doc) => doc.status === 'approved').length;
  const setStat = (id, value, singular, plural) => {
    const el = document.querySelector(id);
    if (!el) return;
    el.textContent = String(value);
    const label = el.nextElementSibling;
    if (label) label.textContent = `${value} ${value === 1 ? singular : plural}`;
  };
  setStat('#pro-stat-projects', assigned, 'Assigned project', 'Assigned projects');
  setStat('#pro-stat-quotes', acceptedQuotes, 'Accepted quote', 'Accepted quotes');
  setStat('#pro-stat-docs', verifiedDocs, 'Verified doc', 'Verified docs');

  const phoneEl = document.querySelector('#pro-profile-phone');
  if (phoneEl) phoneEl.textContent = profile.phone ? `Phone: ${profile.phone}` : 'No phone on profile';
  const aboutEl = document.querySelector('#pro-profile-about');
  if (aboutEl) aboutEl.textContent = trimmedText(profile.profile) || 'No profile summary yet.';
  const verifiedChip = document.querySelector('#pro-profile-verified-chip');
  if (verifiedChip) verifiedChip.hidden = !profile.verified;
  const ncaWarning = document.querySelector('#pro-nca-warning');
  if (ncaWarning) ncaWarning.hidden = Boolean(trimmedText(profile.ncaNumber));

  const checklist = document.querySelector('#pro-verification-checklist');
  if (checklist) {
    checklist.replaceChildren();
    const items = [
      ['Platform identity verified', Boolean(profile.verified || profile.photoUrl)],
      ['Professional registration', Boolean(trimmedText(profile.ncaNumber))],
      ['Credential documents', verifiedDocs > 0],
    ];
    items.forEach(([label, ok]) => {
      const row = makeElement('li', ok ? 'pro-verify-item is-good' : 'pro-verify-item is-warn');
      row.append(makeElement('span', '', ok ? '✓' : '!'));
      row.append(makeElement('span', '', label));
      checklist.append(row);
    });
  }

  const unreadTotal = (requests || []).reduce((sum, item) => sum + (item.unreadMessages || 0), 0);
  updateProAppBell(unreadTotal);

  const messagesHost = document.querySelector('#professional-messages-host');
  if (messagesHost) {
    messagesHost.replaceChildren();
    const messageable = (requests || []).filter((item) => item.response !== 'declined');
    if (!messageable.length) {
      messagesHost.append(makeElement('p', 'empty-state', 'No project conversations yet.'));
    } else {
      messageable.forEach((projectRequest) => {
        const block = makeElement('article', 'pro-message-project');
        block.append(makeElement('h6', '', displayProjectType(projectRequest.projectType)));
        block.append(makeElement(
          'p',
          'record-meta',
          `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region} · Client: ${projectRequest.name}`,
        ));
        appendProjectConversation(block, projectRequest.id, {}, {
          isProvider: true,
          unreadCount: projectRequest.unreadMessages || 0,
        });
        messagesHost.append(block);
      });
    }
  }

  if (!proAppShellBound) {
    proAppShellBound = true;
    app.querySelectorAll('[data-pro-panel]').forEach((button) => {
      if (!button.matches('button')) return;
      button.addEventListener('click', () => showProAppPanel(button.dataset.proPanel));
    });
    app.querySelectorAll('[data-pro-goto]').forEach((button) => {
      button.addEventListener('click', () => showProAppPanel(button.dataset.proGoto));
    });
    app.querySelectorAll('[data-pro-project-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        proProjectFilter = button.dataset.proProjectFilter || 'active';
        app.querySelectorAll('[data-pro-project-filter]').forEach((tab) => {
          const on = tab.dataset.proProjectFilter === proProjectFilter;
          tab.classList.toggle('is-active', on);
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        updateProProjectTabCounts(proCachedRequests);
        renderProfessionalRequests(proCachedRequests, signedInUser);
        window.JengaLinkI18n?.translateElement(app);
      });
    });
    document.querySelector('#pro-app-bell')?.addEventListener('click', () => showProAppPanel('messages'));
    document.querySelector('#pro-app-logout')?.addEventListener('click', () => {
      document.querySelector('#logout-button')?.click();
    });
    bindHomePhotoUpload('#pro-home-photo-button', '#pro-home-photo-input', {
      path: '/api/professional/photo',
      statusId: '#pro-home-photo-status',
      onSuccess: async () => {
        await refreshAfterAction(() => refreshProfessionalWorkspace());
      },
    });
  }

  const activePanel = app.querySelector('.pro-panel:not([hidden])')?.dataset.proPanel || 'home';
  showProAppPanel(activePanel);
  startProUnreadPolling();
}

function showSupplierAppPanel(panelId) {
  const app = document.querySelector('#supplier-dashboard.supplier-app');
  if (!app) return;
  const resolved = panelId || 'home';
  app.querySelectorAll('.pro-panel[data-supplier-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.supplierPanel !== resolved;
  });
  app.querySelectorAll('.supplier-nav-item, .supplier-bottom-nav .pro-bottom-item').forEach((button) => {
    const target = button.dataset.supplierPanel;
    const isActive = target === resolved
      || (['portfolio', 'verification'].includes(resolved) && target === 'business' && button.classList.contains('supplier-nav-item'));
    button.classList.toggle('is-active', isActive);
  });
}

function updateSupplierAppBell(unreadTotal) {
  const count = Math.max(0, Number(unreadTotal) || 0);
  const bellCount = document.querySelector('#supplier-app-bell-count');
  if (bellCount) {
    bellCount.textContent = count > 99 ? '99+' : String(count);
    bellCount.hidden = count < 1;
  }
  const messagesNav = document.querySelector('.supplier-nav-item[data-supplier-panel="messages"]');
  if (messagesNav) {
    let badge = messagesNav.querySelector('.client-nav-unread');
    if (count < 1) badge?.remove();
    else if (!badge) messagesNav.append(makeElement('span', 'client-nav-unread', String(count)));
    else badge.textContent = String(count);
  }
}

function documentCategoryLabel(category) {
  return {
    'supplier-trading-license': 'Trading license',
    'professional-credential': 'Professional credential',
    'professional-id': 'ID document',
  }[category] || 'Verification document';
}

function materialStockLabel(status) {
  return {
    available: 'In stock',
    limited: 'Limited stock',
    'out-of-stock': 'Out of stock',
  }[status] || 'In stock';
}

function supplierQuoteStatusLabel(status) {
  return {
    submitted: 'Quote sent',
    'stock-check': 'Stock check requested',
    accepted: 'Quote accepted',
    unavailable: 'Marked unavailable',
    rejected: 'Quote rejected',
  }[status] || status;
}

function setupSupplierAppShell(profile, requests = []) {
  const app = document.querySelector('#supplier-dashboard.supplier-app');
  if (!app) return;
  const categoryName = catalogData.supplierCategories.find((item) => item.id === profile.businessType)?.name
    || profile.businessType
    || 'Supplier';
  const place = [profile.ward, profile.district, profile.region].filter(Boolean).join(', ');
  const homeName = document.querySelector('#supplier-home-name');
  const homeCategory = document.querySelector('#supplier-home-category');
  const homePlace = document.querySelector('#supplier-home-place');
  const homePhoto = document.querySelector('#supplier-home-photo');
  const homeFallback = document.querySelector('#supplier-home-photo-fallback');
  if (homeName) homeName.textContent = profile.businessName || 'Supplier';
  if (homeCategory) homeCategory.textContent = categoryName;
  if (homePlace) homePlace.textContent = place || 'Location not set';
  if (homePhoto && homeFallback) {
    if (profile.photoUrl) {
      homePhoto.src = profile.photoUrl;
      homePhoto.alt = `${profile.businessName || 'Supplier'} photo`;
      homePhoto.hidden = false;
      homeFallback.hidden = true;
    } else {
      homePhoto.hidden = true;
      homeFallback.hidden = false;
    }
  }

  const openOffers = (requests || []).filter((item) => !['completed', 'archived', 'cancelled'].includes(item.status)
    && item.response !== 'declined').length;
  const quotesSent = (requests || []).reduce((sum, item) => sum + (item.materialQuotes || []).length, 0);
  const unreadTotal = (requests || []).reduce((sum, item) => sum + (item.unreadMessages || 0), 0);
  const setStat = (id, value) => {
    const el = document.querySelector(id);
    if (el) el.textContent = String(value);
  };
  setStat('#supplier-stat-offers', openOffers);
  setStat('#supplier-stat-quotes', quotesSent);
  setStat('#supplier-stat-messages', unreadTotal);
  updateSupplierAppBell(unreadTotal);

  const hasLicense = (profile.documents || []).some((doc) => doc.category === 'supplier-trading-license');
  const licenseApproved = (profile.documents || []).some((doc) => (
    doc.category === 'supplier-trading-license' && doc.status === 'approved'
  ));
  const checklist = document.querySelector('#supplier-verification-checklist');
  if (checklist) {
    checklist.replaceChildren();
    [
      ['Business profile saved', Boolean(profile.businessName && profile.phone)],
      ['Trading license uploaded', hasLicense],
      ['Trading license approved', licenseApproved || profile.verified],
    ].forEach(([label, ok]) => {
      const row = makeElement('li', ok ? 'pro-verify-item is-good' : 'pro-verify-item is-warn');
      row.append(makeElement('span', '', ok ? '✓' : '!'));
      row.append(makeElement('span', '', label));
      checklist.append(row);
    });
  }

  const messagesHost = document.querySelector('#supplier-messages-host');
  if (messagesHost) {
    messagesHost.replaceChildren();
    const messageable = (requests || []).filter((item) => item.response !== 'declined');
    if (!messageable.length) {
      messagesHost.append(makeElement('p', 'empty-state', 'No project conversations yet.'));
    } else {
      messageable.forEach((projectRequest) => {
        const block = makeElement('article', 'pro-message-project');
        block.dataset.requestId = projectRequest.id;
        block.append(makeElement('h6', '', displayProjectType(projectRequest.projectType)));
        block.append(makeElement(
          'p',
          'record-meta',
          `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region} · Client: ${projectRequest.name}`,
        ));
        if (projectRequest.unreadMessages) {
          block.append(makeElement(
            'p',
            'conversation-unread',
            `${projectRequest.unreadMessages} unread message${projectRequest.unreadMessages === 1 ? '' : 's'}`,
          ));
        }
        appendProjectConversation(block, projectRequest.id, {}, {
          isProvider: true,
          unreadCount: projectRequest.unreadMessages || 0,
        });
        messagesHost.append(block);
      });
    }
  }

  const quotesHost = document.querySelector('#supplier-quotes-host');
  if (quotesHost) {
    quotesHost.replaceChildren();
    const withQuotes = (requests || []).filter((item) => (item.materialQuotes || []).length);
    if (!withQuotes.length) {
      quotesHost.append(makeElement('p', 'empty-state', 'No material quotes sent yet. Accept a project offer, then send a quote.'));
    } else {
      withQuotes.forEach((projectRequest) => {
        const block = makeElement('article', 'pro-project-card');
        block.dataset.requestId = projectRequest.id;
        block.append(makeElement('strong', '', displayProjectType(projectRequest.projectType)));
        block.append(makeElement(
          'p',
          'record-meta',
          `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region} · Client: ${projectRequest.name}`,
        ));
        const latest = (projectRequest.materialQuotes || [])[0];
        if (latest) {
          block.append(makeElement(
            'p',
            'record-meta',
            `Quote status: ${supplierQuoteStatusLabel(latest.status)} · Project offer: ${
              projectRequest.response === 'accepted' ? 'Accepted' : projectRequest.response
            }`,
          ));
        }
        appendMaterialQuoteForm(block, projectRequest);
        quotesHost.append(block);
      });
    }
  }

  if (!supplierAppShellBound) {
    supplierAppShellBound = true;
    app.querySelectorAll('button[data-supplier-panel]').forEach((button) => {
      button.addEventListener('click', () => showSupplierAppPanel(button.dataset.supplierPanel));
    });
    app.querySelectorAll('[data-supplier-goto]').forEach((button) => {
      button.addEventListener('click', () => showSupplierAppPanel(button.dataset.supplierGoto));
    });
    document.querySelector('#supplier-app-bell')?.addEventListener('click', () => showSupplierAppPanel('messages'));
    document.querySelector('#supplier-app-logout')?.addEventListener('click', () => {
      document.querySelector('#logout-button')?.click();
    });
    bindHomePhotoUpload('#supplier-home-photo-button', '#supplier-home-photo-input', {
      path: '/api/supplier/photo',
      statusId: '#supplier-home-photo-status',
      onSuccess: async () => {
        await refreshAfterAction(() => refreshSupplierWorkspace());
      },
    });
  }

  const activePanel = app.querySelector('.pro-panel[data-supplier-panel]:not([hidden])')?.dataset.supplierPanel || 'home';
  showSupplierAppPanel(activePanel);
  startSupplierUnreadPolling();
}

function clientOverviewNextStep(review) {
  const status = review.status || 'received';
  const pendingChanges = (review.changeOrders || []).filter((order) => order.status === 'submitted');
  if (pendingChanges.length) {
    const first = pendingChanges[0];
    return {
      title: 'Answer a proposed change',
      detail: pendingChanges.length === 1
        ? `${first.professionalName} proposed “${first.title}” for ${formatKes(first.amountKsh)}. Accept or reject it on Quotes.`
        : `${pendingChanges.length} change requests need your Accept or Reject decision on Quotes.`,
      action: 'quotes',
      label: 'Review change requests',
    };
  }
  if (status === 'cancelled') {
    return {
      title: 'This request was cancelled',
      detail: 'Start a new project when you are ready.',
      action: 'start',
      label: 'Start a project',
    };
  }
  if (status === 'completed' || status === 'archived') {
    return {
      title: 'Project finished',
      detail: 'You can still open Messages or leave feedback from My Team.',
      action: 'team',
      label: 'Open My Team',
    };
  }
  if (status === 'matched') {
    return {
      title: 'What to do next',
      detail: 'Check responses on My Team, then review Quotes when prices arrive.',
      action: 'team',
      label: 'Go to My Team',
    };
  }
  return {
    title: 'What to do next',
    detail: 'Pick professionals and suppliers so they can respond to your project.',
    action: 'team',
    label: 'Choose your team',
  };
}

function appendClientOverviewBrief(host, review) {
  if (!host) return;
  const statusLabel = clientRequestStatusLabel(review.status);
  const place = [review.location?.ward, review.location?.district, review.location?.region]
    .filter(Boolean)
    .join(', ');
  const reviewedOn = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
  const teamCount = (review.selectedProfessionalIds || []).length
    + (review.selectedSupplierIds || []).length;
  const next = clientOverviewNextStep(review);
  const card = makeElement('article', 'overview-active-card');

  const head = makeElement('div', 'overview-active-head');
  const titleWrap = makeElement('div', 'overview-active-title');
  titleWrap.append(makeElement('h6', '', displayProjectType(review.projectType)));
  const metaBits = [
    place,
    reviewedOn ? `Submitted ${reviewedOn}` : '',
    teamCount ? `Team: ${teamCount} selected` : 'Team: not chosen yet',
  ].filter(Boolean);
  titleWrap.append(makeElement('p', 'record-meta', metaBits.join(' · ')));
  head.append(titleWrap);
  head.append(makeElement('span', 'client-status-pill', statusLabel));
  card.append(head);

  if (trimmedText(review.details)) {
    const brief = makeElement('div', 'overview-brief-block');
    brief.append(makeElement('p', 'overview-fact-label', 'Your brief'));
    brief.append(makeElement('p', 'client-project-brief', trimmedText(review.details)));
    card.append(brief);
  }

  const nextBlock = makeElement('div', 'overview-next-step');
  nextBlock.append(makeElement('strong', '', next.title));
  nextBlock.append(makeElement('p', 'record-meta', next.detail));
  const nextActions = makeElement('div', 'record-actions');
  if (next.action === 'start') {
    const start = makeElement('a', 'btn btn-primary', next.label);
    start.href = '/request';
    nextActions.append(start);
  } else {
    const goPrimary = makeElement('button', 'btn btn-primary', next.label);
    goPrimary.type = 'button';
    goPrimary.addEventListener('click', () => showClientAppPanel(next.action || 'team'));
    nextActions.append(goPrimary);
    if (review.status === 'matched' && next.action !== 'quotes') {
      const goQuotes = makeElement('button', 'btn btn-secondary', 'View quotes');
      goQuotes.type = 'button';
      goQuotes.addEventListener('click', () => showClientAppPanel('quotes'));
      nextActions.append(goQuotes);
      const goMessages = makeElement('button', 'btn btn-secondary', 'Open messages');
      goMessages.type = 'button';
      goMessages.addEventListener('click', () => showClientAppPanel('messages'));
      nextActions.append(goMessages);
    }
  }
  nextBlock.append(nextActions);
  card.append(nextBlock);

  if (review.token) card.append(createGuestProjectLinkActions(review.requestId, review.token));

  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    if (['received', 'reviewing'].includes(review.status || 'received')) {
      const manage = makeElement('details', 'client-request-edit overview-manage');
      manage.append(makeElement('summary', '', 'Edit this request'));
      const manageBody = makeElement('div', 'overview-manage-body');
      const editForm = makeElement('form', 'portal-form');
      const detailsLabel = makeElement('label', '', 'Project details');
      const detailsInput = document.createElement('textarea');
      detailsInput.name = 'details';
      detailsInput.rows = 4;
      detailsInput.maxLength = 2000;
      detailsInput.required = true;
      detailsInput.value = review.details || '';
      detailsLabel.append(detailsInput);
      const phoneLabel = makeElement('label', '', 'Phone (optional)');
      const phoneInput = document.createElement('input');
      phoneInput.name = 'phone';
      phoneInput.type = 'tel';
      phoneInput.maxLength = 30;
      phoneInput.value = review.phone || '';
      phoneLabel.append(phoneInput);
      const saveButton = makeElement('button', 'btn btn-primary', 'Save changes');
      saveButton.type = 'submit';
      const editStatus = makeElement('p', 'portal-status');
      editStatus.setAttribute('role', 'status');
      editForm.append(detailsLabel, phoneLabel, saveButton, editStatus);
      editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        saveButton.disabled = true;
        const values = new FormData(editForm);
        setStatus(editStatus, 'Saving your changes…');
        try {
          await api(`/api/client/requests/${encodeURIComponent(review.requestId)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              details: trimmedText(values.get('details')),
              phone: trimmedText(values.get('phone')),
            }),
          });
          await showSweetNotice({ title: 'Project updated', text: 'Your project request was updated.' });
          await refreshAfterAction(() => renderClientWorkspace());
        } catch (error) {
          setStatus(editStatus, error.message, true);
          saveButton.disabled = false;
        }
      });
      manageBody.append(editForm);
      manage.append(manageBody);
      card.append(manage);
    }

    const cancelRow = makeElement('div', 'record-actions overview-cancel-row');
    const cancelButton = makeElement('button', 'btn btn-secondary', 'Cancel this request');
    cancelButton.type = 'button';
    cancelButton.addEventListener('click', async () => {
      const confirmed = await askSweetConfirm({
        title: 'Cancel this project request?',
        text: 'You will no longer be able to edit it.',
        confirmText: 'Yes, cancel request',
        cancelText: 'Keep request',
        danger: true,
      });
      if (!confirmed) return;
      cancelButton.disabled = true;
      try {
        await api(`/api/client/requests/${encodeURIComponent(review.requestId)}`, { method: 'DELETE' });
        await showSweetNotice({ title: 'Project cancelled', text: 'Your project request was cancelled.' });
        setActiveClientRequestId(null);
        await refreshAfterAction(() => renderClientWorkspace());
      } catch (error) {
        cancelButton.disabled = false;
        cancelRow.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    cancelRow.append(cancelButton);
    card.append(cancelRow);
  }

  host.append(card);
}

async function clearProjectQuotes(requestId, headers = {}) {
  await api(`/api/client/requests/${encodeURIComponent(requestId)}/quotes/clear`, {
    method: 'POST',
    headers,
    body: JSON.stringify({}),
  });
}

function appendClearQuotesControl(container, review, { onCleared } = {}) {
  const labourCount = (review.labourQuotes || []).length;
  const materialCount = (review.materialQuotes || []).length;
  const changeCount = (review.changeOrders || []).length;
  if (!labourCount && !materialCount && !changeCount) return;
  const wrap = makeElement('div', 'quote-clear-panel');
  wrap.append(makeElement(
    'p',
    'record-meta',
    `Clear test quotes and change requests (${labourCount} labour, ${materialCount} material, ${changeCount} changes) to reset totals.`,
  ));
  const button = makeElement('button', 'btn btn-secondary quote-clear-btn', 'Delete / clear test quotes');
  button.type = 'button';
  button.addEventListener('click', async () => {
    const confirmed = await askSweetConfirm({
      title: 'Clear all quotes on this project?',
      text: 'This permanently removes labour quotes, material quotes, and change requests, and clears accepted quote totals. Team assignments stay.',
      confirmText: 'Yes, clear quotes',
      cancelText: 'Keep quotes',
      danger: true,
    });
    if (!confirmed) return;
    button.disabled = true;
    try {
      await clearProjectQuotes(review.requestId, review.token ? { 'X-Client-Token': review.token } : {});
      await showSweetNotice({
        title: 'Quotes cleared',
        text: 'Test quotes were removed and project quote totals were reset.',
      });
      if (onCleared) await onCleared();
      else await refreshClientReviewsAfterAction();
    } catch (error) {
      button.disabled = false;
      wrap.append(makeElement('p', 'portal-status is-error', error.message));
    }
  });
  wrap.append(button);
  container.append(wrap);
  window.JengaLinkI18n?.translateElement(wrap);
}

function appendClientProjectSettings(host, review) {
  if (!host) return;
  const card = makeElement('article', 'client-team-group');
  card.append(makeElement('h6', '', 'This project'));
  card.append(makeElement('p', 'record-meta', clientRequestStatusLabel(review.status)));
  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    appendClearQuotesControl(card, review);
  }
  const isEditable = ['received', 'reviewing'].includes(review.status || 'received');
  if (isEditable) {
    const editDetails = document.createElement('details');
    editDetails.className = 'client-request-edit';
    editDetails.append(makeElement('summary', '', 'Update request details'));
    const editForm = makeElement('form', 'portal-form');
    const detailsLabel = makeElement('label', '', 'Project details');
    const detailsInput = document.createElement('textarea');
    detailsInput.name = 'details';
    detailsInput.rows = 4;
    detailsInput.maxLength = 2000;
    detailsInput.required = true;
    detailsInput.value = review.details || '';
    detailsLabel.append(detailsInput);
    const phoneLabel = makeElement('label', '', 'Phone (optional)');
    const phoneInput = document.createElement('input');
    phoneInput.name = 'phone';
    phoneInput.type = 'tel';
    phoneInput.maxLength = 30;
    phoneInput.value = review.phone || '';
    phoneLabel.append(phoneInput);
    const saveButton = makeElement('button', 'btn btn-primary', 'Save request changes');
    saveButton.type = 'submit';
    const editStatus = makeElement('p', 'portal-status');
    editStatus.setAttribute('role', 'status');
    editForm.append(detailsLabel, phoneLabel, saveButton, editStatus);
    editForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      saveButton.disabled = true;
      const values = new FormData(editForm);
      setStatus(editStatus, 'Saving your changes…');
      try {
        await api(`/api/client/requests/${encodeURIComponent(review.requestId)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            details: trimmedText(values.get('details')),
            phone: trimmedText(values.get('phone')),
          }),
        });
        await showSweetNotice({ title: 'Project updated', text: 'Your project request was updated.' });
        await refreshAfterAction(() => renderClientWorkspace());
      } catch (error) {
        setStatus(editStatus, error.message, true);
        saveButton.disabled = false;
      }
    });
    editDetails.append(editForm);
    card.append(editDetails);
  }
  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    const cancelButton = makeElement('button', 'btn btn-secondary', 'Cancel request');
    cancelButton.type = 'button';
    cancelButton.addEventListener('click', async () => {
      const confirmed = await askSweetConfirm({
        title: 'Cancel this project request?',
        text: 'You will no longer be able to edit it.',
        confirmText: 'Yes, cancel request',
        cancelText: 'Keep request',
        danger: true,
      });
      if (!confirmed) return;
      cancelButton.disabled = true;
      try {
        await api(`/api/client/requests/${encodeURIComponent(review.requestId)}`, { method: 'DELETE' });
        await showSweetNotice({ title: 'Project cancelled', text: 'Your project request was cancelled.' });
        setActiveClientRequestId(null);
        await refreshAfterAction(() => renderClientWorkspace());
      } catch (error) {
        cancelButton.disabled = false;
        card.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    card.append(cancelButton);
  }
  const start = makeElement('a', 'btn btn-primary', 'Start another project');
  start.href = '/request';
  card.append(start);
  host.append(card);
}

async function renderClientReviews() {
  const container = document.querySelector('#client-reviews');
  const status = document.querySelector('#client-reviews-status');
  const useClientApp = Boolean(document.querySelector('#client-dashboard.client-app'))
    && signedInUser?.role === 'client'
    && !requestForm;
  if (!container && !useClientApp) return;
  container?.replaceChildren();
  if (useClientApp) clearClientAppHosts();
  const requestTokens = new Map();
  try {
    const tokens = JSON.parse(localStorage.getItem('buildlink-review-tokens') || '{}');
    if (tokens && typeof tokens === 'object' && !Array.isArray(tokens)) {
      Object.entries(tokens).forEach(([requestId, token]) => requestTokens.set(requestId, token));
    }
  } catch {
    // A token from an opened private link still works for this page session.
  }
  guestReviewTokensInMemory.forEach((token, requestId) => requestTokens.set(requestId, token));
  if (signedInUser?.role === 'client') {
    try {
      const result = await api('/api/client/requests');
      result.requests.forEach((projectRequest) => {
        if (!requestTokens.has(projectRequest.id)) requestTokens.set(projectRequest.id, null);
      });
    } catch (error) {
      setStatus(status, error.message, true);
      return;
    }
  }
  const entries = Array.from(requestTokens.entries());
  if (requestForm && signedInUser?.role === 'client') {
    container.replaceChildren();
    container.append(makeElement(
      'p',
      'record-meta',
      'This page is for a new project. Your current projects, team, and messages stay in your workspace.',
    ));
    const back = makeElement('a', 'btn btn-secondary', 'Back to my projects');
    back.href = '/app';
    container.append(back);
    setStatus(status, '');
    return;
  }
  if (!entries.length) {
    if (useClientApp) {
      setupClientAppShell([]);
      document.querySelector('#client-overview-brief')?.append(
        makeElement('p', 'empty-state', 'You have not submitted a project request yet.'),
      );
    }
    setStatus(status, 'Submit a project request to leave feedback when it is complete. Create a client password after submitting so the project stays available whenever you sign in.');
    return;
  }

  const reviews = await Promise.all(entries.map(async ([requestId, token]) => {
    try {
      const result = await api(`/api/client/requests/${encodeURIComponent(requestId)}`, {
        headers: token ? { 'X-Client-Token': token } : {},
      });
      return { requestId, token, ...result };
    } catch (error) {
      return { requestId, error };
    }
  }));
  const activeReview = useClientApp ? setupClientAppShell(reviews) : null;
  let availableCount = 0;
  let pendingCount = 0;
  reviews.forEach((review) => {
    if (review.error) return;
    if (useClientApp && activeReview && review.requestId !== activeReview.requestId) return;

    const projectCard = useClientApp
      ? makeElement('div', 'client-app-scratch')
      : makeElement('article', 'admin-record client-project-record');
    projectCard.id = `project-${review.requestId}`;
    const overviewHost = useClientApp ? document.querySelector('#client-overview-brief') : projectCard;
    const teamHost = useClientApp ? document.querySelector('#client-team-list') : projectCard;
    const manageHost = useClientApp ? document.querySelector('#client-team-manage') : projectCard;
    const formHost = manageHost || projectCard;
    const messagesHost = useClientApp ? document.querySelector('#client-messages-host') : projectCard;
    const settingsHost = useClientApp ? document.querySelector('#client-settings-host') : null;

    const statusLabel = clientRequestStatusLabel(review.status);
    if (!useClientApp) {
    projectCard.append(makeElement('h5', 'client-project-title', displayProjectType(review.projectType)));
    if (review.token) projectCard.append(createGuestProjectLinkActions(review.requestId, review.token));
    const place = [review.location?.ward, review.location?.district, review.location?.region].filter(Boolean).join(', ');
    const reviewedOn = review.createdAt
      ? new Date(review.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
      : '';
    projectCard.append(makeElement(
      'p',
      'record-meta',
      [place, statusLabel, reviewedOn ? `Submitted ${reviewedOn}` : ''].filter(Boolean).join(' · '),
    ));
    if (trimmedText(review.details)) {
      projectCard.append(makeElement('p', 'client-project-brief', trimmedText(review.details)));
    }
    } else {
      appendClientOverviewBrief(overviewHost, review);
      appendClientProjectSettings(settingsHost, review);
    }
    appendChosenTeam(teamHost || projectCard, review);
    appendProjectDeal(projectCard, review, useClientApp ? {
      payments: document.querySelector('#client-payments-host'),
      quotes: document.querySelector('#client-quotes-host'),
      progress: document.querySelector('#client-progress-host'),
    } : null);

    if (review.status === 'matched') {
      formHost.append(makeElement(
        'p',
        'client-confirmation-note',
        review.professionalSelectionLocked
          ? 'Your team includes an accepted professional. Keep them, add more professionals, or remove an accepted assignment after confirmation.'
          : 'Your professional team is confirmed. You can add or change professionals as the project progresses.',
      ));
      if (manageHost) manageHost.hidden = false;
      {
        const teamDetails = makeElement('details', 'supplier-selection-details professional-selection-details');
        teamDetails.append(makeElement(
          'summary',
          '',
          'Choose or add professionals',
        ));
        teamDetails.append(makeElement(
          'p',
          'record-meta',
          'Every verified professional is listed by trade. Check anyone you need, or uncheck someone to remove them. One professional is enough, and you can add other trades later.',
        ));
        const replacementForm = makeElement('form', 'recommendation-form');
        const requestedProfessions = new Set((review.recommendations || []).map((item) => item.profession));
        professionalChoicesForClient(review, { includeAllAvailable: true }).forEach((recommendation) => {
          const tradeName = catalogData.trades.find((trade) => trade.id === recommendation.profession)?.name
            || recommendation.profession;
          const fieldset = makeElement('fieldset', 'recommendation-options');
          fieldset.append(makeElement('legend', '', tradeName));
          const tradeProfessionals = recommendation.professionals || [];
          if (!tradeProfessionals.length) {
            appendUnavailableContactNotice(
              fieldset,
              'No verified professionals are available for this trade yet. Check back later or contact us: ',
            );
          }
          tradeProfessionals.forEach((professional) => {
            const choice = makeElement('article', 'professional-choice-record');
            const label = makeElement('label', 'professional-choice');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = recommendation.profession;
            checkbox.dataset.profession = recommendation.profession;
            checkbox.value = professional.id;
            const wasSelected = (review.selectedProfessionalIds || []).includes(professional.id);
            checkbox.checked = wasSelected;
            if (structuralChoiceBlocked(review, recommendation.profession, professional)) {
              checkbox.disabled = true;
              checkbox.checked = false;
            }
            bindTeamRemovalConfirm(checkbox, {
              wasSelected,
              name: professional.name || 'this professional',
              kind: 'professional',
            });
            const details = makeElement('span', 'professional-choice-details');
            if (professional.photoUrl) {
              const photo = makeElement('img', 'professional-choice-photo');
              photo.src = professional.photoUrl;
              photo.alt = `${professional.name} profile photo`;
              photo.loading = 'lazy';
              details.append(photo);
            }
            details.append(makeElement('strong', '', professional.name));
            details.append(makeElement('span', 'verified-label', 'JengaLink verified'));
            appendNcaRegister(details, professional.ncaNumber);
            details.append(makeElement(
              'span',
              'match-location',
              `${professional.ward}, ${professional.district}, ${professional.region} · ${professional.proximity}`,
            ));
            appendRatingSummary(details, professional.averageRating, professional.ratingCount, 'project');
            label.append(checkbox, details);
            choice.append(label);
            appendProviderProfileButton(choice, professional, 'professional');
            appendProviderContacts(choice, professional.email, professional.phone);
            fieldset.append(choice);
          });
          replacementForm.append(fieldset);
        });
        const updateTeam = makeElement('button', 'btn btn-primary', 'Save professional team');
        updateTeam.type = 'submit';
        const replacementStatus = makeElement('p', 'portal-status');
        replacementStatus.setAttribute('role', 'status');
        const teamFormActions = makeElement('div', 'team-form-actions');
        teamFormActions.append(updateTeam);
        replacementForm.append(teamFormActions, replacementStatus);
        replacementForm.addEventListener('submit', async (event) => {
          event.preventDefault();
          const selections = Array.from(
            replacementForm.querySelectorAll('input[type="checkbox"][data-profession]:checked'),
            (checkbox) => ({ profession: checkbox.dataset.profession, professionalId: checkbox.value }),
          );
          const selectedIds = new Set(selections.map((selection) => selection.professionalId));
          const professionOptions = professionalChoicesForClient(review, { includeAllAvailable: true });
          const tradesNeedingChoice = professionOptions.filter((recommendation) => (
            (recommendation.professionals || []).length
            && (!requestedProfessions.size || requestedProfessions.has(recommendation.profession))
          ));
          if (!tradesNeedingChoice.length) {
            await showSweetNotice({
              title: 'No professionals to confirm yet',
              text: 'No verified professionals are available for the trades you requested yet. Check back later or contact hello@getjengalink.co.ke.',
              icon: 'info',
            });
            return;
          }
          if (!selections.length) {
            setStatus(replacementStatus, 'Choose at least one verified professional.', true);
            await showSweetNotice({
              title: 'Choose a professional',
              text: 'Choose at least one verified professional. You can add other trades later.',
              icon: 'warning',
            });
            return;
          }
          const removedIds = (review.selectedProfessionalIds || []).filter((professionalId) => (
            !selectedIds.has(professionalId)
          ));
          const changesAcceptedAssignment = removedIds.some((professionalId) => (
            review.professionalResponses?.[professionalId] === 'accepted'
          ));
          if (removedIds.length && !await askSweetConfirm({
            title: changesAcceptedAssignment
              ? 'Remove accepted professionals?'
              : (removedIds.length === 1
                ? 'Are you sure you want to remove this professional?'
                : 'Remove these professionals from the team?'),
            text: changesAcceptedAssignment
              ? 'They will lose project access, and any new professionals must accept the request.'
              : 'They will be removed from this project when you save.',
            confirmText: 'Yes, update team',
            cancelText: 'Keep current team',
            danger: true,
          })) return;
          updateTeam.disabled = true;
          setStatus(replacementStatus, 'Updating your professional choices…');
          try {
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/confirm`, {
              method: 'POST',
              headers: review.token ? { 'X-Client-Token': review.token } : {},
              body: JSON.stringify({ selections }),
            });
            await showSweetNotice({
              title: 'Professional team updated',
              text: 'Your professional choices have been saved.',
            });
            await renderClientReviews();
          } catch (error) {
            setStatus(replacementStatus, error.message, true);
            updateTeam.disabled = false;
          }
        });
        teamDetails.append(replacementForm);
        formHost.append(teamDetails);
      }
      if (review.supplierSelectionLocked) {
        formHost.append(makeElement(
          'p',
          'client-confirmation-note',
          'You can check or uncheck any supplier, including one who has already accepted.',
        ));
      }
      {
        const supplierDetails = review.supplierSelectionComplete
          ? makeElement('details', 'supplier-selection-details')
          : null;
        if (supplierDetails) {
          supplierDetails.append(makeElement(
            'summary',
            '',
            'Choose or change suppliers',
          ));
        }
        const supplierForm = makeElement('form', 'recommendation-form supplier-selection-form');
        if (!review.supplierSelectionComplete) {
          supplierForm.append(makeElement('h6', '', 'Available suppliers for your project'));
        }
        supplierForm.append(makeElement(
          'p',
          'record-meta',
          review.supplierSelectionComplete
            ? 'Every verified supplier is listed by category. Check a supplier to include them, or uncheck to remove them.'
            : 'Every supply category you requested is listed. Check a verified supplier where one is available, or continue without suppliers.',
        ));
        appendAvailableSupplierChoices(supplierForm, review, {
          includeAllAvailable: Boolean(review.supplierSelectionComplete),
        });
        try {
          const pendingChoice = JSON.parse(sessionStorage.getItem('buildlink-pending-supplier-choice') || 'null');
          if (pendingChoice?.requestId === review.requestId && Array.isArray(pendingChoice.selections)) {
            supplierForm.querySelectorAll('input[type="checkbox"]').forEach((radio) => {
              if (radio.disabled) return;
              radio.checked = pendingChoice.selections.some((selection) => (
                selection.category === radio.dataset.category && selection.supplierId === radio.value
              ));
            });
          }
        } catch {
          // Restore choices only when browser session storage contains valid data.
        }
        const saveSuppliers = makeElement('button', 'btn btn-primary', 'Save supplier choices');
        saveSuppliers.type = 'submit';
        const skipSuppliers = makeElement(
          'button',
          'btn btn-secondary',
          review.supplierSelectionComplete ? 'Remove all suppliers' : 'Continue without suppliers',
        );
        skipSuppliers.type = 'button';
        const supplierStatus = makeElement('p', 'portal-status');
        supplierStatus.setAttribute('role', 'status');
        const supplierFormActions = makeElement('div', 'team-form-actions');
        supplierFormActions.append(saveSuppliers, skipSuppliers);
        supplierForm.append(supplierFormActions, supplierStatus);
        const saveSelection = async (selections) => {
          saveSuppliers.disabled = true;
          skipSuppliers.disabled = true;
          setStatus(supplierStatus, 'Saving your supplier choices…');
          try {
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/suppliers/confirm`, {
              method: 'POST',
              headers: review.token ? { 'X-Client-Token': review.token } : {},
              body: JSON.stringify({ selections }),
            });
            try {
              const pendingChoice = JSON.parse(sessionStorage.getItem('buildlink-pending-supplier-choice') || 'null');
              if (pendingChoice?.requestId === review.requestId) {
                sessionStorage.removeItem('buildlink-pending-supplier-choice');
              }
            } catch {
              // The saved supplier selection is already confirmed on the server.
            }
            await showSweetNotice({
              title: selections.length ? 'Supplier choices saved' : 'Continuing without suppliers',
              text: selections.length
                ? 'Your supplier choices have been saved.'
                : 'You can choose suppliers later from this project.',
            });
            await renderClientReviews();
          } catch (error) {
            const recovered = error.message === 'Project review link is invalid or has expired.'
              && await showClientSignInRecovery(supplierStatus, review.requestId, selections);
            if (!recovered) setStatus(supplierStatus, error.message, true);
            saveSuppliers.disabled = false;
            skipSuppliers.disabled = false;
          }
        };
        supplierForm.addEventListener('submit', async (event) => {
          event.preventDefault();
          const selections = Array.from(supplierForm.querySelectorAll('input[type="checkbox"]:checked'), (radio) => ({
            category: radio.dataset.category,
            supplierId: radio.value,
          }));
          const selectedIds = new Set(selections.map((selection) => selection.supplierId));
          const removedIds = (review.selectedSupplierIds || []).filter((supplierId) => !selectedIds.has(supplierId));
          if (removedIds.length) {
            const removingAccepted = removedIds.some((supplierId) => (
              review.supplierResponses?.[supplierId] === 'accepted'
            ));
            const confirmed = await askSweetConfirm({
              title: removedIds.length === 1
                ? 'Are you sure you want to remove this supplier?'
                : 'Remove these suppliers from the team?',
              text: removingAccepted
                ? 'Accepted suppliers will lose project access when you save.'
                : 'They will be removed from this project when you save.',
              confirmText: 'Yes, update suppliers',
              cancelText: 'Keep current suppliers',
              danger: true,
            });
            if (!confirmed) return;
          }
          saveSelection(selections);
        });
        skipSuppliers.addEventListener('click', async () => {
          const removing = Boolean(review.supplierSelectionComplete);
          const confirmed = await askSweetConfirm({
            title: removing ? 'Remove all suppliers?' : 'Continue without suppliers?',
            text: removing
              ? 'Checked suppliers will be removed, including anyone who has accepted. You can choose suppliers again later.'
              : 'You can choose verified suppliers later from this project.',
            confirmText: removing ? 'Yes, remove suppliers' : 'Continue without suppliers',
            danger: removing,
          });
          if (!confirmed) return;
          saveSelection([]);
        });
        if (supplierDetails) {
          supplierDetails.append(supplierForm);
          formHost.append(supplierDetails);
        } else {
          formHost.append(supplierForm);
        }
      }
      if (review.supplierSelectionComplete && !(review.selectedSupplierIds || []).length) {
        formHost.append(makeElement('p', 'record-meta', 'You chose to continue without suppliers. You can choose them later.'));
      }
      appendProjectConversation(
        messagesHost || projectCard,
        review.requestId,
        review.token ? { 'X-Client-Token': review.token } : {},
        { isClient: true, recipients: projectConversationRecipients(review), unreadCount: review.unreadMessages || 0 },
      );
      if (!useClientApp) container.append(projectCard);
      pendingCount += 1;
      return;
    }

    if (review.status === 'received' || review.status === 'reviewing') {
      if (manageHost) manageHost.hidden = false;
      const confirmationForm = makeElement('form', 'recommendation-form');
      confirmationForm.append(makeElement(
        'p',
        'record-meta',
        'Choose at least one verified professional. You can add people for the other trades now or later. Trades with nobody yet stay on your project until a professional joins.',
      ));
      const allProfessionMatches = professionalChoicesForClient(review);
      let suggestedProfessionalSelected = false;
      allProfessionMatches.forEach((recommendation) => {
        const tradeName = catalogData.trades.find((trade) => trade.id === recommendation.profession)?.name
          || recommendation.profession;
        const fieldset = makeElement('fieldset', 'recommendation-options');
        fieldset.append(makeElement('legend', '', tradeName));
        const tradeProfessionals = recommendation.professionals || [];
        if (!tradeProfessionals.length) {
          appendUnavailableContactNotice(
            fieldset,
            'No verified professionals are available for this trade yet. Check back later or contact us: ',
          );
        }
        const recommended = (review.recommendations || []).find((item) => item.profession === recommendation.profession)
          ?.professionals || tradeProfessionals.slice(0, 5);
        const recommendedIds = new Set(recommended.map((professional) => professional.id));
        const otherProfessionals = tradeProfessionals.filter((professional) => !recommendedIds.has(professional.id));
        if (recommended.length) fieldset.append(makeElement('p', 'match-group-label', 'Recommended nearby'));

        const appendProfessionalOption = (professional, isRecommended = false, container = fieldset) => {
          const choice = makeElement('article', 'professional-choice-record');
          const label = makeElement('label', 'professional-choice');
          const checkbox = document.createElement('input');
          checkbox.type = 'checkbox';
          checkbox.name = recommendation.profession;
          checkbox.dataset.profession = recommendation.profession;
          checkbox.value = professional.id;
          checkbox.id = `recommendation-${recommendation.profession}-${professional.id}`;
          checkbox.checked = isRecommended
            && !suggestedProfessionalSelected
            && professional.id === recommended[0]?.id;
          if (structuralChoiceBlocked(review, recommendation.profession, professional)) {
            checkbox.disabled = true;
          }
          if (checkbox.checked && checkbox.disabled) checkbox.checked = false;
          if (checkbox.checked) suggestedProfessionalSelected = true;
          const details = makeElement('span', 'professional-choice-details');
          if (professional.photoUrl) {
            const photo = makeElement('img', 'professional-choice-photo');
            photo.src = professional.photoUrl;
            photo.alt = `${professional.name} profile photo`;
            photo.loading = 'lazy';
            details.append(photo);
          }
          details.append(makeElement('strong', '', professional.name));
          details.append(makeElement('span', 'verified-label', 'JengaLink verified'));
          appendNcaRegister(details, professional.ncaNumber);
          if (professional.profile) {
            details.append(makeElement('span', 'match-location', professional.profile));
          }
          details.append(makeElement(
            'span',
            'match-location',
            `${professional.ward}, ${professional.district}, ${professional.region} · ${professional.proximity}`,
          ));
          appendRatingSummary(details, professional.averageRating, professional.ratingCount, 'project');
          label.append(checkbox, details);
          choice.append(label);
          appendProviderProfileButton(choice, professional, 'professional');
          appendProviderContacts(choice, professional.email, professional.phone);
          container.append(choice);
        };

        recommended.forEach((professional) => appendProfessionalOption(professional, true));
        if (otherProfessionals.length) {
          const otherOptions = makeElement('details', 'more-professionals-options');
          const summary = makeElement('summary', '', 'See other verified professionals');
          summary.append(makeElement('span', 'option-count', String(otherProfessionals.length)));
          otherOptions.append(summary);
          const searchOptions = document.createElement('input');
          searchOptions.type = 'search';
          searchOptions.className = 'professional-options-search';
          searchOptions.placeholder = 'Search by name or location';
          searchOptions.setAttribute('aria-label', 'Search other verified professionals by name or location');
          otherOptions.append(searchOptions);
          const noSearchMatches = makeElement('p', 'empty-state', 'No professionals match your search.');
          noSearchMatches.hidden = true;
          otherOptions.append(noSearchMatches);
          const otherChoiceCards = [];
          otherProfessionals.forEach((professional) => {
            appendProfessionalOption(professional, false, otherOptions);
            otherChoiceCards.push(otherOptions.lastElementChild);
          });
          searchOptions.addEventListener('input', () => {
            const query = searchOptions.value.trim().toLocaleLowerCase();
            let visibleCount = 0;
            otherChoiceCards.forEach((card) => {
              card.hidden = !card.textContent.toLocaleLowerCase().includes(query);
              if (!card.hidden) visibleCount += 1;
            });
            noSearchMatches.hidden = visibleCount > 0;
          });
          fieldset.append(otherOptions);
        }
        confirmationForm.append(fieldset);
      });

      confirmationForm.append(makeElement('h5', 'supplier-picks-heading', 'Recommended suppliers'));
      confirmationForm.append(makeElement(
        'p',
        'record-meta',
        'Choose one or more available suppliers now. Your supplier requests will be sent after you confirm your professional team. You can change these choices later.',
      ));
      appendAvailableSupplierChoices(confirmationForm, review);

      const confirmButton = makeElement('button', 'btn btn-primary', 'Confirm team and supplier choices');
      confirmButton.type = 'submit';
      const formStatus = makeElement('p', 'portal-status');
      formStatus.setAttribute('role', 'status');
      confirmationForm.append(confirmButton, formStatus);
      confirmationForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const selections = Array.from(
          confirmationForm.querySelectorAll('input[type="checkbox"][data-profession]:checked'),
          (checkbox) => ({ profession: checkbox.dataset.profession, professionalId: checkbox.value }),
        );
        const tradesNeedingChoice = allProfessionMatches.filter((recommendation) => (
          (recommendation.professionals || []).length
        ));
        if (!tradesNeedingChoice.length) {
          await showSweetNotice({
            title: 'No professionals to confirm yet',
            text: 'No verified professionals are available for the trades you requested yet. Check back later or contact hello@getjengalink.co.ke.',
            icon: 'info',
          });
          return;
        }
        if (!selections.length) {
          setStatus(formStatus, 'Choose at least one verified professional.', true);
          await showSweetNotice({
            title: 'Choose a professional',
            text: 'Choose at least one verified professional. You can add other trades later.',
            icon: 'warning',
          });
          return;
        }
        const supplierSelections = Array.from(
          confirmationForm.querySelectorAll('input[type="checkbox"][data-category]:checked'),
          (checkbox) => ({ category: checkbox.dataset.category, supplierId: checkbox.value }),
        );
        const professionals = selections.map((selection) => {
          const checkbox = confirmationForm.querySelector(
            `input[type="checkbox"][data-profession="${CSS.escape(selection.profession)}"][value="${CSS.escape(selection.professionalId)}"]`,
          );
          const trade = catalogData.trades.find((item) => item.id === selection.profession)?.name
            || selection.profession;
          return { trade, name: choiceName(checkbox) || selection.professionalId };
        });
        const suppliers = supplierSelections.map((selection) => {
          const checkbox = confirmationForm.querySelector(
            `input[type="checkbox"][data-category="${CSS.escape(selection.category)}"][value="${CSS.escape(selection.supplierId)}"]`,
          );
          const category = catalogData.supplierCategories.find((item) => item.id === selection.category)?.name
            || selection.category;
          return { category, name: choiceName(checkbox) || selection.supplierId };
        });
        const confirmed = await confirmTeamWithSweetAlert({ professionals, suppliers });
        if (!confirmed) return;
        confirmButton.disabled = true;
        setStatus(formStatus, 'Confirming your professional team…');
        try {
          const requestHeaders = review.token ? { 'X-Client-Token': review.token } : {};
          try {
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/confirm`, {
              method: 'POST',
              headers: requestHeaders,
              body: JSON.stringify({ selections }),
            });
          } catch (confirmationError) {
            const current = await api(`/api/client/requests/${encodeURIComponent(review.requestId)}`, {
              headers: requestHeaders,
            }).catch(() => null);
            const submittedProfessionalIds = new Set(selections.map((selection) => selection.professionalId));
            const sameTeamWasAlreadyConfirmed = current?.status === 'matched'
              && submittedProfessionalIds.size === (current.selectedProfessionalIds || []).length
              && (current.selectedProfessionalIds || []).every((professionalId) => (
                submittedProfessionalIds.has(professionalId)
              ));
            if (!sameTeamWasAlreadyConfirmed) throw confirmationError;
          }
          if (supplierSelections.length) {
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/suppliers/confirm`, {
              method: 'POST',
              headers: requestHeaders,
              body: JSON.stringify({ selections: supplierSelections }),
            });
          }
          await showTeamConfirmedAlert();
          await renderClientReviews();
        } catch (error) {
          setStatus(formStatus, error.message, true);
          confirmButton.disabled = false;
        }
      });
      formHost.append(confirmationForm);
      if (!useClientApp) container.append(projectCard);
      pendingCount += 1;
      return;
    }

    const feedbackHost = formHost;
    review.professionals.forEach((professional) => {
      availableCount += 1;
      const card = makeElement('div', 'review-record');
      card.append(makeElement('h5', '', professional.name));
      card.append(makeElement(
        'p',
        'record-meta',
        `${professional.ward}, ${professional.district}, ${professional.region} · ${
          catalogData.trades.find((trade) => trade.id === professional.profession)?.name || professional.profession
        }`,
      ));
      appendProviderContacts(card, professional.email, professional.phone);
      if (professional.hasRated) {
        card.append(makeElement('p', 'match-rating', 'Your feedback is on the public page. Your name and contact details are not shown.'));
      } else {
        card.append(createClientFeedbackForm(review, 'professional', professional.id));
      }
      feedbackHost.append(card);
    });

    (review.suppliers || []).forEach((supplier) => {
      availableCount += 1;
      const categoryName = catalogData.supplierCategories.find((category) => (
        category.id === supplier.businessType
      ))?.name || supplier.businessType;
      const card = makeElement('div', 'review-record');
      card.append(createSupplierIdentity(supplier));
      card.append(makeElement('p', 'record-meta', `${categoryName} supplier · ${supplier.ward}, ${supplier.district}, ${supplier.region}`));
      appendProviderContacts(card, supplier.email, supplier.phone);
      if (supplier.hasRated) {
        card.append(makeElement('p', 'match-rating', 'Your feedback is on the public page. Your name and contact details are not shown.'));
      } else {
        card.append(createClientFeedbackForm(review, 'supplier', supplier.id));
      }
      feedbackHost.append(card);
    });

    availableCount += 1;
    const projectFeedback = makeElement('div', 'review-record');
    projectFeedback.append(makeElement('h5', '', 'Your project'));
    if (review.projectHasRated) {
      projectFeedback.append(makeElement('p', 'match-rating', 'Your project feedback is on the public page. Your name and contact details are not shown.'));
    } else {
      projectFeedback.append(createClientFeedbackForm(review, 'project'));
    }
    formHost.append(projectFeedback);
    if (manageHost) manageHost.hidden = false;
    appendProjectConversation(
      messagesHost || projectCard,
      review.requestId,
      review.token ? { 'X-Client-Token': review.token } : {},
      { isClient: true, recipients: projectConversationRecipients(review), unreadCount: review.unreadMessages || 0 },
    );
    if (!useClientApp) container.append(projectCard);
  });

  if (availableCount) {
    setStatus(status, 'Only the client who submitted the project can leave feedback after completion. It appears for other clients without your name or contact details.');
  } else if (pendingCount) {
    setStatus(status, 'Your chosen team is shown on each project, with their bio and response. Open a section to add or change professionals and suppliers.');
  } else if (reviews.some((review) => review.error)) {
    setStatus(status, 'A saved review link could not be validated. Contact JengaLink support if you still need to leave a rating.', true);
  } else {
    setStatus(status, 'All assigned professionals for completed projects have been rated.');
  }
  capturePageForms(container);
  setupClientAppShell(reviews);
}

function createClientFeedbackForm(review, targetType, targetId) {
  const form = makeElement('form', 'rating-form');
  form.append(createStarRatingFieldset('rating'));

  const comment = document.createElement('textarea');
  comment.name = 'comment';
  comment.maxLength = 1000;
  comment.rows = 3;
  comment.required = true;
  addLabelledControl(form, 'Tell us about your experience', comment);

  const mediaInput = document.createElement('input');
  mediaInput.type = 'file';
  mediaInput.name = 'media';
  mediaInput.accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,.jpg,.jpeg,.png,.webp,.mp4,.webm';
  mediaInput.multiple = true;
  addLabelledControl(form, 'Photos or video (optional; up to 5 files)', mediaInput);
  form.append(makeElement('small', 'form-help', 'JPEG, PNG, or WebP photos up to 8 MB each; MP4 or WebM videos up to 50 MB. Combined file size must be 50 MB or less. Photos and videos appear with your comment. Your name and contact details are not shown.'));
  const existingMedia = (review.feedbackMedia || []).filter((media) => (
    media.targetType === targetType
      && media.targetId === (targetType === 'project' ? review.requestId : targetId)
  ));
  const existingMediaIds = existingMedia.map((media) => media.id);
  if (existingMedia.length) {
    form.append(makeElement('p', 'record-meta', `Already uploaded and ready to attach: ${existingMedia.map((media) => media.originalName).join(', ')}`));
  }

  const submit = makeElement('button', 'btn btn-primary', 'Submit feedback');
  submit.type = 'submit';
  const formStatus = makeElement('p', 'portal-status');
  formStatus.setAttribute('role', 'status');
  form.append(submit, formStatus);
  const uploaded = new Map();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const files = Array.from(mediaInput.files);
    const totalSize = existingMedia.reduce((total, media) => total + media.size, 0)
      + files.reduce((total, file) => total + file.size, 0);
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']);
    if (existingMedia.length + files.length > 5 || totalSize > 50 * 1024 * 1024
        || files.some((file) => !allowedTypes.has(file.type)
          || file.size > (file.type.startsWith('video/') ? 50 : 8) * 1024 * 1024)) {
      setStatus(formStatus, 'Choose up to 5 JPEG, PNG, WebP, MP4, or WebM files within the per-file and combined 50 MB limits.', true);
      return;
    }
    submit.disabled = true;
    setStatus(formStatus, 'Uploading your photos or video…');
    try {
      for (const [index, file] of files.entries()) {
        const fileKey = `${index}:${file.name}:${file.size}:${file.lastModified}`;
        if (uploaded.has(fileKey)) continue;
        const result = await uploadMedia(
          `/api/client/requests/${encodeURIComponent(review.requestId)}/feedback-media`,
          file,
          {
            'X-Media-Target-Type': targetType,
            'X-Media-Target-Id': targetType === 'project' ? review.requestId : targetId,
            ...(review.token ? { 'X-Client-Token': review.token } : {}),
          },
        );
        uploaded.set(fileKey, result.media.id);
        mediaInput.disabled = true;
      }
      setStatus(formStatus, 'Submitting your feedback…');
      await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/ratings`, {
        method: 'POST',
        headers: review.token ? { 'X-Client-Token': review.token } : {},
        body: JSON.stringify({
          targetType,
          ...(targetType === 'professional' ? { professionalId: targetId } : {}),
          ...(targetType === 'supplier' ? { supplierId: targetId } : {}),
          mediaIds: [
            ...existingMediaIds,
              ...files.map((file, index) => uploaded.get(`${index}:${file.name}:${file.size}:${file.lastModified}`)),
          ],
          rating: Number(new FormData(form).get('rating')),
          comment: trimmedText(comment.value),
        }),
      });
      await showSweetNotice({
        title: 'Feedback submitted',
        text: 'Your feedback is on the public page. Your name and contact details are not shown.',
      });
      await renderClientReviews();
    } catch (error) {
      setStatus(formStatus, error.message, true);
      submit.disabled = false;
    }
  });
  return form;
}

if (requestForm && requestStatus) {
  const submitButton = requestForm.querySelector('button[type="submit"]');
  const nextButton = document.querySelector('#request-next');
  const backButton = document.querySelector('#request-back');
  const steps = Array.from(requestForm.querySelectorAll('[data-step]'));
  let currentStep = 1;
  function showRequestStep(step) {
    currentStep = step;
    steps.forEach((panel) => {
      const active = Number(panel.dataset.step) === step;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    document.querySelectorAll('[data-step-indicator]').forEach((item) => {
      item.classList.toggle('is-current', Number(item.dataset.stepIndicator) === step);
      item.classList.toggle('is-complete', Number(item.dataset.stepIndicator) < step);
    });
    if (backButton) backButton.hidden = step === 1;
    if (nextButton) nextButton.hidden = step === steps.length;
    if (submitButton) submitButton.hidden = step !== steps.length;
    const progress = document.querySelector('#request-step-progress');
    if (progress) {
      progress.textContent = `Step ${step} of ${steps.length}`;
      window.JengaLinkI18n?.translateElement(progress);
    }
  }
  function currentStepFields() {
    return requestForm.querySelector(`[data-step="${currentStep}"]`);
  }
  nextButton?.addEventListener('click', () => {
    const panel = currentStepFields();
    const invalid = panel?.querySelector(':invalid');
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    if (currentStep === 2 && !checkedValues(document.querySelector('#project-trades')).length) {
      setStatus(requestStatus, 'Check at least one profession for your project.', true);
      return;
    }
    setStatus(requestStatus, '');
    showRequestStep(Math.min(steps.length, currentStep + 1));
    document.querySelector('.request-steps')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  backButton?.addEventListener('click', () => {
    setStatus(requestStatus, '');
    showRequestStep(Math.max(1, currentStep - 1));
    document.querySelector('.request-steps')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.querySelectorAll('[data-step-indicator]').forEach((item) => {
    item.addEventListener('click', () => {
      const target = Number(item.dataset.stepIndicator);
      if (target < currentStep) {
        setStatus(requestStatus, '');
        showRequestStep(target);
      }
    });
  });
  if (steps.length) showRequestStep(1);
  submitButton.disabled = true;
  setStatus(requestStatus, '');

  catalogPromise.then(() => {
    setStatus(requestStatus, '');
    submitButton.disabled = false;
  }).catch((error) => {
    setStatus(requestStatus, error.message, true);
  });

  requestForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    closeGuestProjectDialog();
    const formData = new FormData(requestForm);
    const budget = formData.get('budgetKsh');
    const selectedTrades = checkedValues(document.querySelector('#project-trades'));
    if (!selectedTrades.length) {
      setStatus(requestStatus, 'Check at least one profession for your project.', true);
      document.querySelector('#project-trades').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const projectRequest = {
      name: trimmedText(formData.get('name')),
      email: trimmedText(formData.get('email')),
      phone: trimmedText(formData.get('phone')),
      region: formData.get('region'),
      district: formData.get('district'),
      ward: formData.get('ward'),
      projectType: formData.get('projectType'),
      budgetKsh: budget ? Number(budget) : null,
      trades: selectedTrades,
      supplierCategories: checkedValues(document.querySelector('#project-supplier-categories')),
      supplierIds: [],
      details: trimmedText(formData.get('details')),
    };

    submitButton.disabled = true;
    setStatus(requestStatus, 'Sending your project request…');
    try {
      const result = await api('/api/requests', {
        method: 'POST',
        body: JSON.stringify(projectRequest),
      });
      requestForm.reset();
      requestForm.elements.region.dispatchEvent(new Event('change'));
      if (signedInUser?.role === 'client') await prefillSignedInClientRequest(signedInUser);
      if (typeof showRequestStep === 'function') showRequestStep(1);
      setStatus(
        requestStatus,
        `Thanks, ${result.request.name}. Your request was received (reference ${result.request.id}).`,
      );
      await showSweetNotice({
        title: 'Project request received',
        text: result.reviewToken
          ? 'Your request was received. Create a password next so you can open it from any device.'
          : 'Your request was received and saved to your account.',
      });
      if (result.reviewToken) {
        pendingGuestProjectClaim = {
          requestId: result.request.id,
          reviewToken: result.reviewToken,
          email: projectRequest.email.toLowerCase(),
          name: projectRequest.name,
        };
        try {
          saveGuestReviewToken(result.request.id, result.reviewToken);
          localStorage.setItem('buildlink-pending-project-claim', JSON.stringify(pendingGuestProjectClaim));
        } catch {
          // Keep the claim in memory for this page session when browser storage is unavailable.
        }
        openGuestProjectDialog();
        const nameField = document.querySelector('#project-account-name');
        const emailField = document.querySelector('#project-account-email');
        if (nameField) nameField.value = projectRequest.name;
        if (emailField) {
        emailField.value = projectRequest.email;
        emailField.readOnly = true;
        }
        setStatus(guestProjectAccessStatus, 'Create your password now to finish saving this request to your account.');
      }
      await renderClientReviews();
      if (signedInUser?.role === 'client' && document.querySelector('#client-account-requests')) {
        await renderClientWorkspace();
      }
    } catch (error) {
      setStatus(requestStatus, error.message, true);
    } finally {
      submitButton.disabled = false;
    }
  });
}

async function claimPendingGuestProject(user) {
  const pending = pendingGuestProjectClaim;
  if (!pending || user?.role !== 'client'
      || (pending.email && trimmedText(user.email).toLowerCase() !== pending.email)) return false;
  await api(`/api/client/requests/${encodeURIComponent(pending.requestId)}/claim`, {
    method: 'POST',
    body: JSON.stringify({ reviewToken: pending.reviewToken }),
  });
  pendingGuestProjectClaim = null;
  closeGuestProjectDialog();
  guestReviewTokensInMemory.delete(pending.requestId);
  try {
    localStorage.removeItem('buildlink-pending-project-claim');
    const savedTokens = JSON.parse(localStorage.getItem('buildlink-review-tokens') || '{}');
    if (savedTokens && typeof savedTokens === 'object' && !Array.isArray(savedTokens)) {
      delete savedTokens[pending.requestId];
      localStorage.setItem('buildlink-review-tokens', JSON.stringify(savedTokens));
    }
  } catch {
    // A stale entry is harmless after the server consumes the token.
  }
  return true;
}

function secureRandomIndex(max) {
  const limit = 256 - (256 % max);
  const byte = new Uint8Array(1);
  do {
    window.crypto.getRandomValues(byte);
  } while (byte[0] >= limit);
  return byte[0] % max;
}

document.querySelector('#suggest-client-password')?.addEventListener('click', () => {
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowercase = 'abcdefghijkmnopqrstuvwxyz';
  const numbers = '23456789';
  const symbols = '!@#$%&*+-=?';
  const alphabet = uppercase + lowercase + numbers + symbols;
  try {
    const suggestedPassword = [
      uppercase[secureRandomIndex(uppercase.length)],
      lowercase[secureRandomIndex(lowercase.length)],
      numbers[secureRandomIndex(numbers.length)],
      symbols[secureRandomIndex(symbols.length)],
    ];
    while (suggestedPassword.length < 20) {
      suggestedPassword.push(alphabet[secureRandomIndex(alphabet.length)]);
    }
    for (let index = suggestedPassword.length - 1; index > 0; index -= 1) {
      const otherIndex = secureRandomIndex(index + 1);
      [suggestedPassword[index], suggestedPassword[otherIndex]] = [suggestedPassword[otherIndex], suggestedPassword[index]];
    }
    const value = suggestedPassword.join('');
    const passwordField = document.querySelector('#project-account-password');
    const confirmField = document.querySelector('#project-account-password-confirm');
    if (passwordField) passwordField.value = value;
    if (confirmField) confirmField.value = value;
    const suggestion = document.querySelector('#client-password-suggestion');
    if (suggestion) {
    suggestion.dataset.passwordSuggestion = value;
    const prompt = window.JengaLinkI18n?.language === 'sw'
      ? 'Nenosiri lililopendekezwa (chagua na unakili ukitaka kulihifadhi):'
      : 'Suggested password (select and copy if you want to save it):';
    suggestion.textContent = `${prompt} ${value}`;
    suggestion.hidden = false;
    }
  } catch {
    setStatus(guestProjectAccessStatus, 'Secure password suggestions are unavailable in this browser. Use 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.', true);
  }
});

document.querySelector('#project-account-signin')?.addEventListener('click', () => {
  closeGuestProjectDialog();
  window.location.assign('/login');
});

projectClientAccountForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const password = formData.get('password');
  if (password !== formData.get('confirmPassword')) {
    setStatus(guestProjectAccessStatus, 'The passwords do not match.', true);
    return;
  }
  if (!pendingGuestProjectClaim) {
    setStatus(guestProjectAccessStatus, 'Submit a project request before creating its client account.', true);
    return;
  }
  button.disabled = true;
  setStatus(guestProjectAccessStatus, 'Creating your secure client account and saving your project…');
  let createdUser = null;
  try {
    if (signedInUser?.role === 'client') {
      const claimed = await claimPendingGuestProject(signedInUser);
      if (!claimed) throw new Error('Open the private project link again, then save it to this account.');
      createdUser = signedInUser;
    } else {
      const result = await api('/api/clients', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedText(formData.get('name')),
          email: trimmedText(formData.get('email')),
          password,
        }),
      });
      if (!result?.user || result.user.role !== 'client') {
        throw new Error('Your account could not be confirmed. Please try signing in before creating it again.');
      }
      createdUser = result.user;
      const claimed = await claimPendingGuestProject(createdUser);
      if (!claimed) {
        throw new Error('Your account was created, but the project link could not be saved. Open the private project link and try again.');
      }
    }
    form.reset();
    closeGuestProjectDialog();
    await showSweetNotice({
      title: 'Account ready',
      text: 'Your client account is ready and this project is saved to it.',
    });
    if (!document.querySelector('#portal-dashboard')) {
      window.location.assign('/app');
      return;
    }
    await showDashboard(createdUser);
    setStatus(dashboardStatus, 'Your client account is ready and this project is saved to it.');
  } catch (error) {
    const message = readableError(error, 'We could not finish setting up your client account. Please try again.');
    if (createdUser) {
      await showDashboard(createdUser);
      openGuestProjectDialog();
      setStatus(guestProjectAccessStatus, `Your account is ready, but the project link did not finish: ${message} Sign in with the email used for your request, then retry linking it.`, true);
    } else if (/already exists/i.test(message)) {
      setStatus(guestProjectAccessStatus, 'An account already uses this email. Sign in with that account to continue; your project is still waiting to be linked.', true);
    } else {
      setStatus(guestProjectAccessStatus, message, true);
    }
  } finally {
    button.disabled = false;
  }
});

const portal = document.querySelector('#portal');
const portalDashboard = document.querySelector('#portal-dashboard');
const professionalStatus = document.querySelector('#professional-status');
const dashboardStatus = document.querySelector('#dashboard-status');
const professionalForm = document.querySelector('#professional-form');
const supplierForm = document.querySelector('#supplier-form');

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) {
    element.textContent = text;
    window.JengaLinkI18n?.translateElement(element);
  }
  return element;
}

function createClientResponseStatus(providerName, response) {
  const normalizedResponse = ['accepted', 'declined'].includes(response) ? response : 'pending';
  const responseLabel = {
    accepted: 'Accepted',
    declined: 'Declined',
    pending: 'Awaiting response',
  }[normalizedResponse];
  const status = makeElement('p', `client-response client-response-${normalizedResponse}`);
  status.append(
    makeElement('strong', 'client-response-provider', `${providerName}:`),
    makeElement('span', 'client-response-badge', responseLabel),
  );
  return status;
}

async function showClientSignInRecovery(statusElement, requestId, selections) {
  try {
    const result = await api('/api/auth/me');
    if (result.user?.role === 'client') return false;
  } catch {
    return false;
  }
  try {
    sessionStorage.setItem('buildlink-pending-supplier-choice', JSON.stringify({ requestId, selections }));
  } catch {
    // The client can still sign in and make the selection again if session storage is unavailable.
  }
  setStatus(statusElement, 'Your client sign-in has expired. Sign in again to save these supplier choices.');
  const signInLink = makeElement('a', '', 'Sign in to continue');
  signInLink.href = '/login.html';
  statusElement.append(' ', signInLink);
  return true;
}

function appendChosenTeam(projectCard, review) {
  const suppliers = review.selectedSuppliers || [];
  const professionalIds = [...new Set(review.selectedProfessionalIds || [])];
  if (!suppliers.length && !professionalIds.length) {
    const empty = makeElement('section', 'chosen-team client-team-board');
    empty.append(makeElement('p', 'record-meta', 'No professionals or suppliers on this project yet.'));
    projectCard.append(empty);
    return;
  }
  const professionLists = review.availableProfessionals?.length
    ? review.availableProfessionals
    : (review.recommendations || []);
  const section = makeElement('section', 'chosen-team client-team-board');
  const professionals = [];
  professionalIds.forEach((professionalId) => {
    let professional = null;
    let profession = '';
    professionLists.forEach((recommendation) => {
      const match = (recommendation.professionals || []).find((item) => item.id === professionalId);
      if (match) {
        professional = match;
        profession = recommendation.profession;
      }
    });
    const tradeName = catalogData.trades.find((trade) => trade.id === profession)?.name
      || profession
      || 'Professional';
    professionals.push({
      provider: professional || { id: professionalId, name: 'Selected professional' },
      roleLabel: tradeName,
      response: review.professionalResponses?.[professionalId] || 'pending',
    });
  });
  if (professionals.length) {
    const group = makeElement('div', 'client-team-group');
    const accepted = professionals.filter((item) => item.response === 'accepted').length;
    const pending = professionals.filter((item) => item.response !== 'accepted' && item.response !== 'declined').length;
    const heading = makeElement('div', 'client-team-group-head');
    heading.append(makeElement('h6', '', 'Professionals'));
    heading.append(makeElement('p', 'record-meta', 'Architects, engineers, and other construction experts'));
    heading.append(makeElement('p', 'client-count-pills', `${accepted} accepted · ${pending} pending`));
    group.append(heading);
    professionals.forEach((item) => {
      group.append(createChosenProviderCard({
        provider: item.provider,
        kind: 'professional',
        roleLabel: item.roleLabel,
        response: item.response,
    }));
  });
    section.append(group);
  }
  if (suppliers.length) {
    const group = makeElement('div', 'client-team-group');
    const accepted = suppliers.filter((supplier) => (
      (review.supplierResponses?.[supplier.id] || 'pending') === 'accepted'
    )).length;
    const pending = suppliers.length - accepted - suppliers.filter((supplier) => (
      review.supplierResponses?.[supplier.id] === 'declined'
    )).length;
    const heading = makeElement('div', 'client-team-group-head');
    heading.append(makeElement('h6', '', 'Suppliers'));
    heading.append(makeElement('p', 'record-meta', 'Materials, equipment and other supplies'));
    heading.append(makeElement('p', 'client-count-pills', `${accepted} accepted · ${Math.max(pending, 0)} pending`));
    group.append(heading);
  suppliers.forEach((supplier) => {
    const categoryName = catalogData.supplierCategories.find((category) => (
      category.id === supplier.businessType
    ))?.name || supplier.businessType || 'Supplier';
      group.append(createChosenProviderCard({
      provider: supplier,
      kind: 'supplier',
        roleLabel: `${categoryName} supplier`,
      response: review.supplierResponses?.[supplier.id] || 'pending',
    }));
  });
    section.append(group);
  }
  projectCard.append(section);
}

function createChosenProviderCard({ provider, kind, roleLabel, response }) {
  const card = makeElement('article', 'chosen-provider-card client-member-card');
  const name = kind === 'supplier'
    ? (provider.businessName || provider.name || 'Supplier')
    : (provider.name || 'Selected professional');
  const top = makeElement('div', 'client-member-main');
  const avatar = makeElement('div', 'client-member-avatar');
  if (provider.photoUrl) {
    const photo = makeElement('img', 'supplier-match-photo');
    photo.src = provider.photoUrl;
    photo.alt = `${name} profile photo`;
    photo.loading = 'lazy';
    avatar.append(photo);
  } else {
    const initials = String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toLocaleUpperCase())
      .join('') || 'JL';
    avatar.append(makeElement('span', 'supplier-match-initials', initials));
  }
  top.append(avatar);
  const info = makeElement('div', 'client-member-info');
  const titleRow = makeElement('div', 'client-member-title');
  titleRow.append(makeElement('strong', '', name));
  titleRow.append(makeElement('span', 'verified-label', 'JengaLink verified'));
  info.append(titleRow);
  info.append(makeElement('p', 'chosen-provider-role', roleLabel));
  const place = [provider.ward, provider.district, provider.region].filter(Boolean).join(', ');
  if (place) {
    info.append(makeElement(
      'p',
      'record-meta',
      provider.proximity ? `${place} · ${provider.proximity}` : place,
    ));
  }
  const badges = makeElement('div', 'client-member-badges');
  badges.append(makeElement('span', 'member-chip is-good', 'Platform identity verified'));
  if (kind === 'professional') {
    if (provider.ncaNumber) {
      badges.append(makeElement('span', 'member-chip is-good', `NCA ${provider.ncaNumber}`));
    } else {
      badges.append(makeElement('span', 'member-chip is-muted', 'NCA number not entered'));
    }
  } else if (provider.verified) {
    badges.append(makeElement('span', 'member-chip is-good', 'Business registered'));
  } else {
    badges.append(makeElement('span', 'member-chip is-warn', 'Registration not provided'));
  }
  info.append(badges);
  top.append(info);
  const side = makeElement('div', 'client-member-side');
  side.append(createResponseBadge(response));
  appendProviderContacts(side, provider.email, provider.phone);
  const actions = makeElement('div', 'client-member-actions');
  if (provider.id) appendProviderProfileButton(actions, provider, kind);
  const removeBtn = makeElement('button', 'btn btn-ghost deal-problem-btn client-member-remove', 'Remove');
  removeBtn.type = 'button';
  removeBtn.addEventListener('click', async () => {
    const confirmed = await askSweetConfirm({
      title: `Remove ${name} from this project?`,
      text: kind === 'supplier'
        ? 'You will open the supplier list to uncheck this supplier, then save your supplier choices.'
        : 'You will open the professional list to uncheck this person, then save your professional team.',
      confirmText: 'Yes, continue',
      cancelText: 'Keep on team',
      danger: true,
    });
    if (!confirmed) return;
    showClientAppPanel('team');
    const manage = document.querySelector('#client-team-manage');
    if (manage) manage.hidden = false;
    const details = manage?.querySelector(
      kind === 'supplier'
        ? '.supplier-selection-details, .supplier-selection-form'
        : '.professional-selection-details, .recommendation-form',
    );
    if (details?.tagName === 'DETAILS') details.open = true;
    const checkbox = manage?.querySelector(
      `input[type="checkbox"][value="${CSS.escape(provider.id)}"]`,
    );
    if (checkbox?.checked) checkbox.checked = false;
    manage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    checkbox?.closest('.professional-choice-record, .supplier-choice-record')?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  });
  actions.append(removeBtn);
  side.append(actions);
  top.append(side);
  card.append(top);
  return card;
}

function bindTeamRemovalConfirm(checkbox, {
  wasSelected,
  name,
  kind,
}) {
  if (!checkbox || checkbox.disabled || !wasSelected) return;
  checkbox.addEventListener('change', async () => {
    if (checkbox.checked) return;
    const confirmed = await askSweetConfirm({
      title: kind === 'supplier'
        ? `Remove ${name} from this project?`
        : `Are you sure you want to remove this professional?`,
      text: kind === 'supplier'
        ? `${name} will be removed when you save your supplier choices.`
        : `${name} will be removed when you save your professional team.`,
      confirmText: 'Yes, remove',
      cancelText: 'Keep on team',
      danger: true,
    });
    if (!confirmed) checkbox.checked = true;
  });
}

function createProviderPortrait(person, name) {
  const identity = makeElement('div', 'supplier-match-header');
  if (person.photoUrl) {
    const photo = makeElement('img', 'supplier-match-photo');
    photo.src = person.photoUrl;
    photo.alt = `${name} profile photo`;
    photo.loading = 'lazy';
    identity.append(photo);
  } else {
    const initials = String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toLocaleUpperCase())
      .join('') || 'BL';
    identity.append(makeElement('span', 'supplier-match-initials', initials));
  }
  identity.append(makeElement('strong', '', name));
  return identity;
}

function createResponseBadge(response) {
  const normalizedResponse = ['accepted', 'declined'].includes(response) ? response : 'pending';
  const responseLabel = {
    accepted: 'Accepted',
    declined: 'Declined',
    pending: 'Awaiting response',
  }[normalizedResponse];
  const status = makeElement('p', `client-response client-response-${normalizedResponse}`);
  status.append(makeElement('span', 'client-response-badge', responseLabel));
  return status;
}

function createSupplierIdentity(supplier) {
  const identity = makeElement('div', 'supplier-match-header');
  if (supplier.photoUrl) {
    const photo = makeElement('img', 'supplier-match-photo');
    photo.src = supplier.photoUrl;
    photo.alt = `${supplier.contactName || supplier.businessName} supplier photo`;
    photo.loading = 'lazy';
    identity.append(photo);
  } else {
    const initials = (supplier.contactName || supplier.businessName || 'Supplier')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toLocaleUpperCase())
      .join('');
    identity.append(makeElement('span', 'supplier-match-initials', initials));
  }
  identity.append(makeElement('strong', '', supplier.businessName || 'Supplier'));
  return identity;
}

function setNotificationPreferences(form, channels = []) {
  const selected = new Set(channels);
  form.querySelectorAll('input[name="notificationChannels"]').forEach((checkbox) => {
    checkbox.checked = selected.has(checkbox.value);
  });
}

function notificationPreferences(formData) {
  return formData.getAll('notificationChannels');
}

function appendProviderBio(container, text) {
  const bio = typeof text === 'string' ? text.trim() : '';
  if (!bio) return;
  container.append(makeElement('p', 'professional-match-bio', bio));
}

function appendSupplierBio(container, supplier) {
  appendProviderBio(container, supplier?.description);
}

function appendProfessionalBio(container, professional) {
  appendProviderBio(container, professional?.profile);
}

function appendProviderProfileButton(container, provider, kind) {
  const button = makeElement('button', 'btn btn-secondary provider-profile-button', 'View profile');
  button.type = 'button';
  button.addEventListener('click', () => openProviderProfile(provider, kind));
  container.append(button);
}

function openProviderProfile(provider, kind) {
  document.querySelector('#provider-profile-dialog')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'provider-profile-dialog';
  dialog.className = 'provider-profile-dialog';
  const name = kind === 'supplier'
    ? (provider.businessName || provider.name || 'Supplier')
    : (provider.name || 'Professional');
  const bio = kind === 'supplier' ? provider.description : provider.profile;
  dialog.append(makeElement('h3', '', name));
  if (kind === 'supplier' && provider.contactName) {
    dialog.append(makeElement('p', 'record-meta', provider.contactName));
  }
  if (provider.photoUrl) {
    const photo = makeElement('img', 'provider-profile-photo');
    photo.src = provider.photoUrl;
    photo.alt = `${name} profile photo`;
    dialog.append(photo);
  }
  appendProviderBio(dialog, bio);
  const place = [provider.ward, provider.district, provider.region].filter(Boolean).join(', ');
  if (place) dialog.append(makeElement('p', 'record-meta', place));
  appendRatingSummary(
    dialog,
    provider.averageRating,
    provider.ratingCount,
    kind === 'supplier' ? 'supplier' : 'project',
  );
  const gallery = makeElement('div', 'provider-profile-gallery');
  const portfolio = Array.isArray(provider.portfolio) ? provider.portfolio : [];
  if (!portfolio.length) {
    gallery.append(makeElement('p', 'empty-state', 'No past work photos or video have been added yet.'));
  }
  portfolio.forEach((item) => {
    if (item.kind === 'video') {
      const video = document.createElement('video');
      video.className = 'provider-profile-video';
      video.controls = true;
      video.preload = 'metadata';
      video.src = item.url;
      video.setAttribute('aria-label', `Past work video for ${name}`);
      gallery.append(video);
    } else {
      const image = makeElement('img', 'provider-profile-image');
      image.src = item.url;
      image.alt = `Past work photo for ${name}`;
      gallery.append(image);
    }
  });
  const close = makeElement('button', 'btn btn-secondary', 'Close profile');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  gallery.append(makeElement('p', 'record-meta', kind === 'supplier'
    ? 'Photos and video here were uploaded by this supplier. JengaLink has not visited the site.'
    : 'Photos and video here were uploaded by this professional. JengaLink has not visited the site.'));
  dialog.append(gallery, close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

function appendProviderContacts(container, email, phone) {
  const contacts = makeElement('div', 'provider-contacts');
  if (email) {
    const emailLink = makeElement('a', 'provider-contact-link', email);
    emailLink.href = `mailto:${email}`;
    contacts.append(makeElement('span', 'provider-contact-label', 'Email'), emailLink);
  }
  if (phone) {
    const phoneNumber = phone.replace(/[^\d+]/g, '');
    const phoneDetail = phoneNumber
      ? makeElement('a', 'provider-contact-link', phone)
      : makeElement('span', 'provider-contact-value', phone);
    if (phoneNumber) phoneDetail.href = `tel:${phoneNumber}`;
    contacts.append(makeElement('span', 'provider-contact-label', 'Phone'), phoneDetail);
  }
  if (contacts.childElementCount) container.append(contacts);
}

function appendUnavailableContactNotice(container, message) {
  const notice = makeElement('p', 'empty-state', message);
  const contactLink = makeElement('a', '', 'hello@getjengalink.co.ke');
  contactLink.href = 'mailto:hello@getjengalink.co.ke';
  notice.append(contactLink);
  container.append(notice);
}

function professionalChoicesForClient(review, { includeAllAvailable = false } = {}) {
  const requested = (review.recommendations || []).map((item) => item.profession);
  const available = new Map((review.availableProfessionals || review.recommendations || []).map((item) => [
    item.profession,
    item,
  ]));
  const professionIds = [];
  const includeProfession = (profession) => {
    if (profession && !professionIds.includes(profession)) professionIds.push(profession);
  };
  requested.forEach(includeProfession);
  if (includeAllAvailable) {
    (catalogData.trades || []).forEach((trade) => {
      if (available.get(trade.id)?.professionals?.length) includeProfession(trade.id);
    });
    (review.availableProfessionals || []).forEach((item) => {
      if (item.professionals?.length) includeProfession(item.profession);
    });
  }
  return professionIds.map((profession) => available.get(profession) || { profession, professionals: [] });
}

function supplierChoicesForClient(review, { includeAllAvailable = false } = {}) {
  const requestedCategories = review.supplierCategories || [];
  const recommendations = new Map((review.supplierRecommendations || []).map((recommendation) => [
    recommendation.category,
    recommendation,
  ]));
  const categoryIds = [];
  const includeCategory = (category) => {
    if (category && !categoryIds.includes(category)) categoryIds.push(category);
  };
  requestedCategories.forEach(includeCategory);
  (review.selectedSuppliers || []).forEach((supplier) => includeCategory(supplier.businessType));
  const catalogCategories = includeAllAvailable
    ? (catalogData.supplierCategories || []).map((category) => category.id)
    : [];
  catalogCategories.forEach((category) => {
    if (recommendations.get(category)?.suppliers?.length) includeCategory(category);
  });
  (review.supplierRecommendations || []).forEach((recommendation) => {
    if (recommendation.suppliers?.length) includeCategory(recommendation.category);
  });
  return categoryIds.map((category) => recommendations.get(category) || { category, suppliers: [] });
}

function appendAvailableSupplierChoices(container, review, options = {}) {
  const recommendations = supplierChoicesForClient(review, options);
  if (!recommendations.length) {
    container.append(makeElement(
      'p',
      'empty-state',
      'No verified suppliers are available near this project yet. You can choose suppliers later.',
    ));
    return;
  }

  recommendations.forEach((recommendation) => {
    const categoryName = catalogData.supplierCategories.find((category) => (
      category.id === recommendation.category
    ))?.name || recommendation.category;
    const fieldset = makeElement('fieldset', 'recommendation-options');
    fieldset.append(makeElement('legend', '', categoryName));
    const suppliers = [...(recommendation.suppliers || [])];
    (review.selectedSuppliers || []).forEach((supplier) => {
      if (supplier.businessType === recommendation.category
          && review.supplierResponses?.[supplier.id] === 'accepted'
          && !suppliers.some((available) => available.id === supplier.id)) {
        suppliers.unshift(supplier);
      }
    });
    if (!suppliers.length) {
      appendUnavailableContactNotice(
        fieldset,
        'No verified suppliers are available for this category yet. Check back later or contact us: ',
      );
      container.append(fieldset);
      return;
    }
    suppliers.forEach((supplier) => {
      const choice = makeElement('article', 'professional-choice-record supplier-choice-record');
      const label = makeElement('label', 'professional-choice');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = `supplier-${recommendation.category}`;
      checkbox.value = supplier.id;
      checkbox.dataset.category = recommendation.category;
      const wasSelected = (review.selectedSupplierIds || []).includes(supplier.id);
      checkbox.checked = wasSelected;
      bindTeamRemovalConfirm(checkbox, {
        wasSelected,
        name: supplier.businessName || supplier.name || 'this supplier',
        kind: 'supplier',
      });
      const details = makeElement('span', 'professional-choice-details');
      details.append(makeElement('strong', '', supplier.businessName));
      details.append(makeElement('span', 'verified-label', 'JengaLink verified'));
      if (supplier.description) details.append(makeElement('span', 'match-location', supplier.description));
      details.append(makeElement(
        'span',
        'match-location',
        `${supplier.ward}, ${supplier.district}, ${supplier.region}${supplier.proximity ? ` · ${supplier.proximity}` : ''}`,
      ));
      appendRatingSummary(details, supplier.averageRating, supplier.ratingCount, 'supplier');
      label.append(checkbox, details);
      choice.append(label);
      appendProviderProfileButton(choice, supplier, 'supplier');
      appendProviderContacts(choice, supplier.email, supplier.phone);
      fieldset.append(choice);
    });
    container.append(fieldset);
  });
}

function projectConversationRecipients(review) {
  const selectedIds = new Set(review.selectedProfessionalIds || []);
  const professionals = (review.professionals || []).concat(
    (review.availableProfessionals || review.recommendations || []).flatMap((trade) => trade.professionals || []),
  );
  const seen = new Set();
  const recipients = professionals
    .filter((provider) => selectedIds.has(provider.id) && !seen.has(provider.id) && seen.add(provider.id))
    .map((provider) => ({ id: provider.id, name: provider.name, role: 'professional' }));
  (review.selectedSuppliers || []).forEach((supplier) => {
    if (supplier.id && !seen.has(supplier.id)) {
      seen.add(supplier.id);
      recipients.push({ id: supplier.id, name: supplier.businessName || supplier.name, role: 'supplier' });
    }
  });
  return recipients;
}

function formatConversationTime(value) {
  const sentAt = new Date(value);
  if (Number.isNaN(sentAt.getTime())) return '';
  const now = new Date();
  const sameDay = sentAt.toDateString() === now.toDateString();
  return sameDay
    ? sentAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : sentAt.toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
}

function openConversationMediaLightbox(items, startIndex = 0) {
  const mediaItems = Array.isArray(items) ? items.filter((item) => item?.url) : [];
  if (!mediaItems.length) return;
  let index = Math.max(0, Math.min(startIndex, mediaItems.length - 1));

  const overlay = makeElement('div', 'conversation-lightbox');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Media viewer');
  const stage = makeElement('div', 'conversation-lightbox-stage');
  const closeButton = makeElement('button', 'conversation-lightbox-close', '×');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', 'Close media viewer');
  const prevButton = makeElement('button', 'conversation-lightbox-nav is-prev', '‹');
  prevButton.type = 'button';
  prevButton.setAttribute('aria-label', 'Previous media');
  const nextButton = makeElement('button', 'conversation-lightbox-nav is-next', '›');
  nextButton.type = 'button';
  nextButton.setAttribute('aria-label', 'Next media');
  const counter = makeElement('p', 'conversation-lightbox-counter', '');

  const render = () => {
    const item = mediaItems[index];
    stage.replaceChildren();
    if (item.kind === 'video') {
      const video = document.createElement('video');
      video.className = 'conversation-lightbox-media';
      video.src = item.url;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      stage.append(video);
    } else {
      const image = document.createElement('img');
      image.className = 'conversation-lightbox-media';
      image.src = item.url;
      image.alt = item.originalName || 'Shared photo';
      stage.append(image);
    }
    counter.textContent = mediaItems.length > 1 ? `${index + 1} / ${mediaItems.length}` : '';
    prevButton.hidden = mediaItems.length < 2;
    nextButton.hidden = mediaItems.length < 2;
  };

  const close = () => {
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
  };
  const showPrev = () => {
    index = (index - 1 + mediaItems.length) % mediaItems.length;
    render();
  };
  const showNext = () => {
    index = (index + 1) % mediaItems.length;
    render();
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft') showPrev();
    if (event.key === 'ArrowRight') showNext();
  };

  closeButton.addEventListener('click', close);
  prevButton.addEventListener('click', (event) => {
    event.stopPropagation();
    showPrev();
  });
  nextButton.addEventListener('click', (event) => {
    event.stopPropagation();
    showNext();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  document.addEventListener('keydown', onKeyDown);

  overlay.append(closeButton, prevButton, nextButton, stage, counter);
  document.body.append(overlay);
  render();
  closeButton.focus();
}

function positionConversationMenuPanel(toggle, panel) {
  if (!toggle || !panel || panel.hidden) return;
  const rect = toggle.getBoundingClientRect();
  const width = Math.max(panel.offsetWidth || 0, 140);
  const height = Math.max(panel.offsetHeight || 0, 44);
  const gap = 6;
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < height + 16;
  let left = rect.right - width;
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
  panel.style.position = 'fixed';
  panel.style.left = `${left}px`;
  panel.style.right = 'auto';
  panel.style.zIndex = '60';
  if (openUpward) {
    panel.style.top = 'auto';
    panel.style.bottom = `${Math.max(8, window.innerHeight - rect.top + gap)}px`;
  } else {
    panel.style.bottom = 'auto';
    panel.style.top = `${Math.min(rect.bottom + gap, window.innerHeight - height - 8)}px`;
  }
}

function messageMatchesConversationFilter(message, filterId) {
  if (!filterId) return !message.direct;
  if (filterId === 'client') return Boolean(message.direct);
  if (!message.direct) return false;
  return message.recipientId === filterId || message.senderId === filterId;
}

function messageMatchesSearch(message, query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    message.text,
    message.senderName,
    message.recipientName,
    ...(Array.isArray(message.media) ? message.media.map((item) => item.originalName) : []),
  ].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(needle);
}

function appendProjectConversation(container, requestId, headers = {}, options = {}) {
  const openPanel = Boolean(
    container?.id === 'client-messages-host'
    || container?.closest?.('#client-messages-host')
    || options.openPanel,
  );
  const conversation = openPanel
    ? makeElement('section', 'project-conversation conversation-panel')
    : makeElement('details', 'project-conversation');
  const unreadBadge = makeElement('span', 'conversation-unread', options.unreadCount
    ? `New messages: ${options.unreadCount}` : '');
  unreadBadge.hidden = !options.unreadCount;

  if (!openPanel) {
    const summary = makeElement('summary', '', 'Message your project team');
  summary.append(unreadBadge);
  conversation.append(summary);
  }

  const toolbar = makeElement('div', 'conversation-toolbar');
  const toolbarCopy = makeElement('div', 'conversation-toolbar-copy');
  if (openPanel) {
    const titleRow = makeElement('div', 'conversation-title-row');
    titleRow.append(makeElement('strong', '', 'Project chat'));
    titleRow.append(unreadBadge);
    toolbarCopy.append(titleRow);
  }
  toolbarCopy.append(makeElement('p', 'record-meta', options.isClient
    ? 'Message everyone, or pick one professional or supplier for a direct message.'
    : 'Messages to the whole team are shared with the client and everyone assigned to this project.'));
  toolbar.append(toolbarCopy);
  const refreshButton = makeElement('button', 'btn btn-secondary', openPanel ? 'Refresh' : 'Refresh messages');
  refreshButton.type = 'button';
  toolbar.append(refreshButton);

  const searchField = makeElement('label', 'conversation-search-field', 'Search messages');
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'conversation-search-input';
  searchInput.placeholder = 'Search instructions, delivery times, agreements…';
  searchInput.setAttribute('aria-label', 'Search messages');
  searchField.append(searchInput);

  const pinnedStrip = makeElement('div', 'conversation-pinned-strip');
  pinnedStrip.hidden = true;

  const transcript = makeElement('div', 'conversation-messages');
  transcript.setAttribute('role', 'log');
  transcript.setAttribute('aria-live', 'polite');
  transcript.setAttribute('aria-relevant', 'additions text');

  let cachedMessages = [];
  let searchQuery = '';

  const form = makeElement('form', openPanel ? 'conversation-form conversation-composer' : 'conversation-form');
  const recipientSelect = document.createElement('select');
  recipientSelect.name = 'recipientId';
  recipientSelect.className = 'conversation-recipient-select';
  recipientSelect.setAttribute('aria-label', options.isClient ? 'Conversation' : 'Send to');
  const recipientBaseLabels = new Map();
  if (options.isClient) {
    recipientSelect.add(new Option('Everyone on my team', ''));
    recipientBaseLabels.set('', 'Everyone on my team');
    (options.recipients || []).forEach((recipient) => {
      const label = `${recipient.name} · ${recipient.role === 'supplier' ? 'Supplier' : 'Professional'}`;
      recipientSelect.add(new Option(label, recipient.id));
      recipientBaseLabels.set(recipient.id, label);
    });
  } else if (options.isProvider) {
    recipientSelect.add(new Option('Whole project team', ''));
    recipientBaseLabels.set('', 'Whole project team');
    recipientSelect.add(new Option('Private message to client', 'client'));
    recipientBaseLabels.set('client', 'Private message to client');
  }

  const syncRecipientUnreadBadges = (messages) => {
    if (!recipientSelect.options.length) return;
    const unreadByPeer = new Map();
    let teamUnread = 0;
    messages.forEach((message) => {
      if (!message.unread) return;
      if (message.direct) {
        if (options.isProvider) {
          unreadByPeer.set('client', (unreadByPeer.get('client') || 0) + 1);
          return;
        }
        const peerId = message.mine ? message.recipientId : message.senderId;
        if (!peerId) return;
        unreadByPeer.set(peerId, (unreadByPeer.get(peerId) || 0) + 1);
      } else {
        teamUnread += 1;
      }
    });
    Array.from(recipientSelect.options).forEach((option) => {
      const base = recipientBaseLabels.get(option.value) || option.textContent.replace(/\s\(\d+\)$/, '');
      const count = option.value ? (unreadByPeer.get(option.value) || 0) : teamUnread;
      option.textContent = count > 0 ? `${base} (${count})` : base;
    });
  };

  const markConversationRead = async (filterId = recipientSelect.value || '') => {
    await api(`/api/projects/${encodeURIComponent(requestId)}/messages`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ conversation: filterId }),
    });
    cachedMessages = cachedMessages.map((message) => {
      if (message.mine || !message.unread) return message;
      if (!messageMatchesConversationFilter(message, filterId)) return message;
      return { ...message, unread: false };
    });
    syncRecipientUnreadBadges(cachedMessages);
    const remaining = cachedMessages.filter((message) => message.unread).length;
    if (remaining) {
      unreadBadge.textContent = `New messages: ${remaining}`;
      unreadBadge.hidden = false;
    } else {
      unreadBadge.textContent = '';
      unreadBadge.hidden = true;
    }
  };

  const messageInput = document.createElement('textarea');
  messageInput.name = 'message';
  messageInput.rows = openPanel ? 2 : 3;
  messageInput.maxLength = 2000;
  messageInput.required = true;
  messageInput.className = 'conversation-input';
  messageInput.placeholder = options.isClient
    ? 'Write your message…'
    : 'Write a message to your project team';
  messageInput.setAttribute('aria-label', 'Your message');

  const inputShell = makeElement('div', 'conversation-input-shell');
  const attachmentStrip = makeElement('div', 'conversation-attachment-strip');
  attachmentStrip.hidden = true;
  inputShell.append(messageInput, attachmentStrip);

  const mediaInput = document.createElement('input');
  mediaInput.type = 'file';
  mediaInput.accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,.jpg,.jpeg,.png,.webp,.mp4,.webm';
  mediaInput.multiple = true;
  mediaInput.hidden = true;
  mediaInput.setAttribute('aria-hidden', 'true');

  const attachButton = makeElement('button', 'btn btn-secondary conversation-attach', 'Attach');
  attachButton.type = 'button';
  attachButton.setAttribute('aria-label', 'Attach photos or videos');
  attachButton.title = 'Attach photos or videos';

  const MAX_CHAT_ATTACHMENTS = 6;
  let pendingMediaFiles = [];
  let pendingMediaUrls = [];
  const revokePendingMediaUrls = () => {
    pendingMediaUrls.forEach((url) => URL.revokeObjectURL(url));
    pendingMediaUrls = [];
  };
  const syncAttachmentUi = () => {
    const hasFiles = pendingMediaFiles.length > 0;
    messageInput.required = !hasFiles;
    inputShell.classList.toggle('has-attachment', hasFiles);
    attachmentStrip.hidden = !hasFiles;
    attachmentStrip.replaceChildren();
    revokePendingMediaUrls();
    pendingMediaFiles.forEach((file, index) => {
      const chip = makeElement('div', 'conversation-attachment-chip');
      const thumbHost = makeElement('div', 'conversation-attachment-thumb-host');
      const objectUrl = URL.createObjectURL(file);
      pendingMediaUrls.push(objectUrl);
      if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.className = 'conversation-attachment-thumb';
        video.src = objectUrl;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.setAttribute('aria-hidden', 'true');
        thumbHost.append(video);
      } else {
        const image = document.createElement('img');
        image.className = 'conversation-attachment-thumb';
        image.src = objectUrl;
        image.alt = '';
        thumbHost.append(image);
      }
      const clearOne = makeElement('button', 'conversation-attachment-clear', '×');
      clearOne.type = 'button';
      clearOne.setAttribute('aria-label', 'Remove attached file');
      clearOne.title = 'Remove';
      clearOne.addEventListener('click', () => {
        pendingMediaFiles = pendingMediaFiles.filter((_, itemIndex) => itemIndex !== index);
        syncAttachmentUi();
      });
      chip.append(thumbHost, clearOne);
      attachmentStrip.append(chip);
    });
    messageInput.placeholder = hasFiles
      ? 'Add an optional caption…'
      : (options.isClient ? 'Write your message…' : 'Write a message to your project team');
  };
  const clearPendingMedia = () => {
    pendingMediaFiles = [];
    mediaInput.value = '';
    syncAttachmentUi();
  };

  const sendButton = makeElement('button', 'btn btn-primary', 'Send');
  sendButton.type = 'submit';
  const status = makeElement('p', 'portal-status conversation-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  if (openPanel) {
    const composerTop = makeElement('div', 'conversation-composer-top');
    if (options.isClient || options.isProvider) {
      const toLabel = makeElement('label', 'conversation-to-label', 'To');
      toLabel.append(recipientSelect);
      composerTop.append(toLabel);
    }
    form.append(composerTop);
    const composerRow = makeElement('div', 'conversation-composer-row');
    composerRow.append(inputShell, attachButton, sendButton);
    form.append(composerRow, mediaInput, status);
  } else {
    if (options.isClient || options.isProvider) addLabelledControl(form, 'Send to', recipientSelect);
    const messageField = makeElement('label', 'field-label', 'Your message');
    messageField.append(inputShell);
    const actions = makeElement('div', 'conversation-composer-actions');
    actions.append(attachButton, sendButton);
    form.append(messageField, mediaInput, actions, status);
  }

  conversation.append(toolbar, searchField, pinnedStrip, transcript, form);

  const closeOpenMessageMenus = (exceptMenu = null) => {
    conversation.querySelectorAll('.conversation-message-menu.is-open').forEach((openMenuEl) => {
      if (exceptMenu && openMenuEl === exceptMenu) return;
      openMenuEl.classList.remove('is-open');
      const openPanelEl = openMenuEl.querySelector('.conversation-menu-panel');
      const openToggle = openMenuEl.querySelector('.conversation-menu-toggle');
      if (openPanelEl) {
        openPanelEl.hidden = true;
        openPanelEl.style.top = '';
        openPanelEl.style.bottom = '';
        openPanelEl.style.left = '';
        openPanelEl.style.right = '';
        openPanelEl.style.position = '';
      }
      if (openToggle) openToggle.setAttribute('aria-expanded', 'false');
    });
  };
  conversation.addEventListener('click', (event) => {
    if (!event.target.closest('.conversation-message-menu')) closeOpenMessageMenus();
  });
  if (!window.__jengaLinkMessageMenusBound) {
    window.__jengaLinkMessageMenusBound = true;
    document.addEventListener('click', (event) => {
      if (event.target.closest('.conversation-message-menu')) return;
      document.querySelectorAll('.conversation-message-menu.is-open').forEach((openMenuEl) => {
        openMenuEl.classList.remove('is-open');
        const openPanelEl = openMenuEl.querySelector('.conversation-menu-panel');
        const openToggle = openMenuEl.querySelector('.conversation-menu-toggle');
        if (openPanelEl) {
          openPanelEl.hidden = true;
          openPanelEl.style.top = '';
          openPanelEl.style.bottom = '';
          openPanelEl.style.left = '';
          openPanelEl.style.right = '';
          openPanelEl.style.position = '';
        }
        if (openToggle) openToggle.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      document.querySelectorAll('.conversation-message-menu.is-open').forEach((openMenuEl) => {
        openMenuEl.classList.remove('is-open');
        const openPanelEl = openMenuEl.querySelector('.conversation-menu-panel');
        const openToggle = openMenuEl.querySelector('.conversation-menu-toggle');
        if (openPanelEl) {
          openPanelEl.hidden = true;
          openPanelEl.style.top = '';
          openPanelEl.style.bottom = '';
          openPanelEl.style.left = '';
          openPanelEl.style.right = '';
          openPanelEl.style.position = '';
        }
        if (openToggle) openToggle.setAttribute('aria-expanded', 'false');
      });
    });
    window.addEventListener('resize', () => {
      document.querySelectorAll('.conversation-message-menu.is-open').forEach((openMenuEl) => {
        const openPanelEl = openMenuEl.querySelector('.conversation-menu-panel');
        const openToggle = openMenuEl.querySelector('.conversation-menu-toggle');
        if (openPanelEl && openToggle && !openPanelEl.hidden) {
          positionConversationMenuPanel(openToggle, openPanelEl);
        }
      });
    }, { passive: true });
  }

  const clientMessagesPanelVisible = () => {
    const panel = document.querySelector('#client-panel-messages');
    return Boolean(panel && !panel.hidden);
  };

  const renderMessageRow = (message) => {
    const row = makeElement(
      'article',
      `conversation-message${message.mine ? ' is-mine' : ''}${message.pinned ? ' is-pinned' : ''}`,
    );
        const roleName = message.senderRole === 'client' ? 'Client'
          : message.senderRole === 'supplier' ? 'Supplier' : 'Professional';
    const head = makeElement('div', 'conversation-message-head');
    head.append(makeElement('p', 'conversation-sender', `${message.senderName} · ${roleName}`));
    const meta = makeElement('div', 'conversation-message-meta');
    if (message.pinned) {
      meta.append(makeElement('span', 'conversation-pinned-flag', 'Pinned'));
    }
    const timeLabel = formatConversationTime(message.createdAt);
    if (timeLabel) {
      const time = makeElement('time', 'conversation-time', timeLabel);
        const sentAt = new Date(message.createdAt);
      if (!Number.isNaN(sentAt.getTime())) time.dateTime = sentAt.toISOString();
      meta.append(time);
    }
    if (message.editedAt) {
      meta.append(makeElement('span', 'conversation-edited', 'Edited'));
    }
    if (message.id) {
      const menu = makeElement('div', 'conversation-message-menu');
      const menuToggle = makeElement('button', 'conversation-menu-toggle', '▾');
      menuToggle.type = 'button';
      menuToggle.setAttribute('aria-label', 'Message options');
      menuToggle.setAttribute('aria-haspopup', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.title = 'Message options';
      const menuPanel = makeElement('div', 'conversation-menu-panel');
      menuPanel.hidden = true;
      menuPanel.setAttribute('role', 'menu');

      const closeMenu = () => {
        menuPanel.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
        menuPanel.style.top = '';
        menuPanel.style.bottom = '';
        menuPanel.style.left = '';
        menuPanel.style.right = '';
        menuPanel.style.position = '';
      };
      const openMenu = () => {
        closeOpenMessageMenus(menu);
        menuPanel.hidden = false;
        menuToggle.setAttribute('aria-expanded', 'true');
        menu.classList.add('is-open');
        requestAnimationFrame(() => positionConversationMenuPanel(menuToggle, menuPanel));
      };

      const addMenuAction = (label, onClick, { danger = false } = {}) => {
        const action = makeElement('button', `conversation-menu-action${danger ? ' is-danger' : ''}`, label);
        action.type = 'button';
        action.setAttribute('role', 'menuitem');
        action.addEventListener('click', async () => {
          closeMenu();
          await onClick();
        });
        menuPanel.append(action);
      };

      if (trimmedText(message.text)) {
        addMenuAction('Copy', async () => {
          try {
            await navigator.clipboard.writeText(message.text);
            setStatus(status, 'Message copied.');
          } catch {
            setStatus(status, 'Could not copy this message.', true);
          }
        });
      }

      const messageMedia = Array.isArray(message.media)
        ? message.media
        : (message.media?.url ? [message.media] : []);

      if (messageMedia.length) {
        addMenuAction('Download', async () => {
          try {
            for (const item of messageMedia) {
              const response = await fetch(item.url, { headers });
              if (!response.ok) throw new Error('Download failed.');
              const blob = await response.blob();
              const objectUrl = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = objectUrl;
              link.download = item.originalName
                || (item.kind === 'video' ? 'message-video.mp4' : 'message-photo.jpg');
              document.body.append(link);
              link.click();
              link.remove();
              URL.revokeObjectURL(objectUrl);
            }
            setStatus(status, 'Download started.');
          } catch (error) {
            setStatus(status, error.message || 'Could not download this file.', true);
          }
        });
      }

      addMenuAction(message.pinned ? 'Unpin' : 'Pin', async () => {
        try {
          await api(`/api/projects/${encodeURIComponent(requestId)}/messages/${encodeURIComponent(message.id)}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ pinned: !message.pinned }),
          });
          await loadMessages({ markRead: false });
          setStatus(status, message.pinned ? 'Message unpinned.' : 'Message pinned to the top.');
        } catch (error) {
          setStatus(status, error.message, true);
        }
      });

      if (message.mine) {
        addMenuAction('Edit', async () => {
          const nextText = window.prompt(
            uiText(messageMedia.length ? 'Edit caption' : 'Edit message'),
            message.text || '',
          );
          if (nextText == null) return;
          const trimmed = nextText.trim();
          if (!messageMedia.length && !trimmed) {
            setStatus(status, 'Enter a message of 1 to 2,000 characters.', true);
            return;
          }
          if (trimmed.length > 2000) {
            setStatus(status, 'Enter a message of 1 to 2,000 characters.', true);
            return;
          }
          try {
            await api(`/api/projects/${encodeURIComponent(requestId)}/messages/${encodeURIComponent(message.id)}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ message: trimmed }),
            });
            await loadMessages({ markRead: false });
            setStatus(status, 'Message updated.');
          } catch (error) {
            setStatus(status, error.message, true);
          }
        });
        addMenuAction('Unsend', async () => {
          const confirmed = window.confirm(uiText('Unsend this message for everyone?'));
          if (!confirmed) return;
          try {
            await api(`/api/projects/${encodeURIComponent(requestId)}/messages/${encodeURIComponent(message.id)}`, {
              method: 'DELETE',
              headers,
            });
            await loadMessages({ markRead: false });
            setStatus(status, 'Message unsent.');
          } catch (error) {
            setStatus(status, error.message, true);
          }
        }, { danger: true });
      }

      if (menuPanel.childElementCount) {
        menuToggle.addEventListener('click', (event) => {
          event.stopPropagation();
          if (menuPanel.hidden) openMenu();
          else closeMenu();
        });
        menuPanel.addEventListener('click', (event) => event.stopPropagation());
        menu.append(menuToggle, menuPanel);
        meta.append(menu);
      }
    }
    head.append(meta);
    row.append(head);
    if (message.direct) {
      row.append(makeElement(
        'p',
        'conversation-recipient',
        message.recipientName ? `Only visible to ${message.recipientName}` : 'Direct message',
      ));
    }
    const messageMedia = Array.isArray(message.media)
      ? message.media
      : (message.media?.url ? [message.media] : []);
    if (messageMedia.length) {
      const mediaWrap = makeElement(
        'div',
        messageMedia.length > 1 ? 'conversation-media conversation-media-grid' : 'conversation-media',
      );
      messageMedia.forEach((item, mediaIndex) => {
        const openMedia = () => openConversationMediaLightbox(messageMedia, mediaIndex);
        if (item.kind === 'video') {
          const video = document.createElement('video');
          video.className = 'conversation-media-video';
          video.preload = 'metadata';
          video.playsInline = true;
          video.muted = true;
          video.src = item.url;
          video.setAttribute('aria-label', item.originalName || 'Shared video');
          video.addEventListener('click', openMedia);
          mediaWrap.append(video);
        } else {
          const image = document.createElement('img');
          image.className = 'conversation-media-image';
          image.src = item.url;
          image.alt = item.originalName || 'Shared photo';
          image.loading = 'lazy';
          image.addEventListener('click', openMedia);
          mediaWrap.append(image);
        }
      });
      row.append(mediaWrap);
    }
    if (trimmedText(message.text)) {
      row.append(makeElement('p', 'conversation-text', message.text));
    }
    return row;
  };

  const renderConversationView = () => {
    const filterId = recipientSelect.value || '';
    const visible = cachedMessages.filter((message) => (
      messageMatchesConversationFilter(message, filterId)
      && messageMatchesSearch(message, searchQuery)
    ));
    const pinned = visible
      .filter((message) => message.pinned)
      .sort((left, right) => String(right.pinnedAt || '').localeCompare(String(left.pinnedAt || '')));

    pinnedStrip.replaceChildren();
    if (pinned.length) {
      pinnedStrip.hidden = false;
      pinnedStrip.append(makeElement('p', 'conversation-pinned-title', 'Pinned'));
      pinned.forEach((message) => {
        const chip = makeElement('button', 'conversation-pinned-chip', '');
        chip.type = 'button';
        chip.append(makeElement('strong', '', message.senderName || 'Message'));
        chip.append(makeElement(
          'span',
          '',
          trimmedText(message.text) || (message.media?.length ? 'Attachment' : 'Pinned message'),
        ));
        chip.addEventListener('click', () => {
          const target = transcript.querySelector(`[data-message-id="${CSS.escape(message.id)}"]`);
          target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        pinnedStrip.append(chip);
      });
    } else {
      pinnedStrip.hidden = true;
    }

    transcript.replaceChildren();
    if (!cachedMessages.length) {
      transcript.append(makeElement('p', 'empty-state', 'No messages yet. Say hello to start the conversation.'));
      return;
    }
    if (!visible.length) {
      transcript.append(makeElement(
        'p',
        'empty-state',
        searchQuery.trim()
          ? 'No messages match your search in this conversation.'
          : 'No messages in this conversation yet.',
      ));
      return;
    }
    visible.forEach((message) => {
      const row = renderMessageRow(message);
      row.dataset.messageId = message.id || '';
        transcript.append(row);
      });
      transcript.scrollTop = transcript.scrollHeight;
  };

  const loadMessages = async ({ markRead } = {}) => {
    const shouldMarkRead = markRead ?? (!openPanel || clientMessagesPanelVisible());
    refreshButton.disabled = true;
    try {
      const result = await api(`/api/projects/${encodeURIComponent(requestId)}/messages`, { headers });
      cachedMessages = result.messages || [];
      syncRecipientUnreadBadges(cachedMessages);
      const unreadTotal = cachedMessages.filter((message) => message.unread).length;
      if (unreadTotal) {
        unreadBadge.textContent = `New messages: ${unreadTotal}`;
        unreadBadge.hidden = false;
      } else {
        unreadBadge.textContent = '';
        unreadBadge.hidden = true;
      }
      renderConversationView();
      if (shouldMarkRead) {
        await markConversationRead(recipientSelect.value || '');
        if (openPanel || options.isClient) refreshClientNotificationBell();
      }
      setStatus(status, openPanel ? '' : 'Conversation is up to date.');
    } catch (error) {
      setStatus(status, error.message, true);
    } finally {
      refreshButton.disabled = false;
    }
  };

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderConversationView();
  });
  recipientSelect.addEventListener('change', async () => {
    renderConversationView();
    if (!openPanel || clientMessagesPanelVisible()) {
      try {
        await markConversationRead(recipientSelect.value || '');
        if (openPanel || options.isClient) refreshClientNotificationBell();
      } catch {
        // Keep the conversation visible even if read-receipt sync fails.
      }
    }
  });

  if (openPanel) {
    // Prefetch chat for the Messages panel without clearing the bell while Home is showing.
    loadMessages({ markRead: clientMessagesPanelVisible() });
  } else {
  conversation.addEventListener('toggle', () => {
      if (conversation.open) loadMessages({ markRead: true });
    });
  }
  refreshButton.addEventListener('click', () => loadMessages({ markRead: true }));
  attachButton.addEventListener('click', () => mediaInput.click());
  mediaInput.addEventListener('change', () => {
    const selected = Array.from(mediaInput.files || []);
    mediaInput.value = '';
    if (!selected.length) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
    const nextFiles = [...pendingMediaFiles];
    for (const file of selected) {
      if (!allowed.includes(file.type)) {
        setStatus(status, 'Choose JPEG, PNG, WebP photos or MP4 or WebM videos.', true);
        return;
      }
      const maxBytes = file.type.startsWith('video/') ? 50 * 1024 * 1024 : 8 * 1024 * 1024;
      if (file.size > maxBytes) {
        setStatus(status, file.type.startsWith('video/')
          ? 'Videos must be 50 MB or smaller.'
          : 'Photos must be 8 MB or smaller.', true);
        return;
      }
      if (nextFiles.length >= MAX_CHAT_ATTACHMENTS) {
        setStatus(status, `You can attach up to ${MAX_CHAT_ATTACHMENTS} photos or videos in one message.`, true);
        break;
      }
      nextFiles.push(file);
    }
    pendingMediaFiles = nextFiles;
    setStatus(status, '');
    syncAttachmentUi();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (!pendingMediaFiles.length && !text) {
      setStatus(status, 'Write a message or attach a photo or video.', true);
      return;
    }
    sendButton.disabled = true;
    attachButton.disabled = true;
    try {
      if (pendingMediaFiles.length) {
        setStatus(status, pendingMediaFiles.length > 1
          ? `Uploading ${pendingMediaFiles.length} files…`
          : (pendingMediaFiles[0].type.startsWith('video/') ? 'Uploading video…' : 'Uploading photo…'));
        const [firstFile, ...restFiles] = pendingMediaFiles;
        const created = await uploadMedia(
          `/api/projects/${encodeURIComponent(requestId)}/messages/media`,
          firstFile,
          {
            ...headers,
            'X-Recipient-Id': recipientSelect.value || '',
            'X-Message-Text': encodeURIComponent(text),
          },
        );
        const createdMessageId = created?.message?.id;
        for (const file of restFiles) {
          if (!createdMessageId) break;
          await uploadMedia(
            `/api/projects/${encodeURIComponent(requestId)}/messages/${encodeURIComponent(createdMessageId)}/media`,
            file,
            headers,
          );
        }
        clearPendingMedia();
      } else {
      await api(`/api/projects/${encodeURIComponent(requestId)}/messages`, {
        method: 'POST',
        headers,
          body: JSON.stringify({ message: text, recipientId: recipientSelect.value || null }),
      });
      }
      messageInput.value = '';
      syncAttachmentUi();
      setStatus(status, '');
      await loadMessages();
      messageInput.focus();
    } catch (error) {
      setStatus(status, error.message, true);
    } finally {
      sendButton.disabled = false;
      attachButton.disabled = false;
    }
  });
  messageInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && openPanel) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  container.append(conversation);
}

function appendStarMarks(container, score) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(score) || 0)));
  const stars = document.createElement('span');
  stars.className = 'rating-stars';
  stars.setAttribute('aria-hidden', 'true');
  const filledMarks = document.createElement('span');
  filledMarks.textContent = '★'.repeat(filled);
  const emptyMarks = document.createElement('span');
  emptyMarks.className = 'rating-stars-empty';
  emptyMarks.textContent = '☆'.repeat(5 - filled);
  stars.append(filledMarks, emptyMarks);
  container.append(stars);
  return stars;
}

function formatRatingSummary(average, count, unit) {
  return `${'★'.repeat(Math.round(Number(average) || 0))}${'☆'.repeat(5 - Math.round(Number(average) || 0))} ${average}/5 from ${count} ${unit}${count === 1 ? '' : 's'}`;
}

function appendRatingSummary(container, average, count, unit) {
  const safeCount = Number(count) || 0;
  const row = document.createElement('span');
  row.className = 'match-rating gold-rating rating-summary';
  if (!safeCount) {
    row.textContent = unit === 'supplier' ? 'No client ratings yet' : 'No project ratings yet';
    window.JengaLinkI18n?.translateElement(row);
    container.append(row);
    return row;
  }
  const score = Number(average);
  const shown = Number.isInteger(score) ? String(score) : score.toFixed(1);
  appendStarMarks(row, score);
  const value = document.createElement('span');
  value.className = 'rating-value';
  value.textContent = `${shown}/5`;
  const detail = document.createElement('span');
  detail.className = 'rating-count';
  detail.textContent = `from ${safeCount} ${unit}${safeCount === 1 ? '' : 's'}`;
  row.append(value, detail);
  row.setAttribute('aria-label', formatRatingSummary(shown, safeCount, unit));
  window.JengaLinkI18n?.translateElement(row);
  container.append(row);
  return row;
}

function addLabelledControl(container, labelText, control) {
  const label = makeElement('label', '', labelText);
  label.append(control);
  container.append(label);
}

function addAdminLocationFields(container, currentLocation) {
  const fieldset = makeElement('fieldset', 'location-fields');
  fieldset.append(makeElement('legend', '', 'Current work location'));
  const fields = {};
  for (const [name, labelText] of [
    ['region', 'County'],
    ['district', 'Sub-county'],
    ['ward', 'Ward'],
  ]) {
    fields[name] = document.createElement('select');
    fields[name].name = name;
    fields[name].required = true;
    addLabelledControl(fieldset, labelText, fields[name]);
  }
  container.append(fieldset);
  configureLocationFields(fields, currentLocation);
}

function signInSentence(entry) {
  const role = {
    client: 'client',
    professional: 'professional',
    supplier: 'supplier',
    admin: 'administrator',
  }[entry.role] || 'account';
  return `Signed in at ${entry.time}: ${entry.name}, ${role}`;
}

function renderAdminVisits(visit, failed = false) {
  const count = document.querySelector('#admin-visit-count');
  const signIns = document.querySelector('#admin-sign-ins');
  if (!count || !signIns) return;
  const people = Number(visit?.people);
  const sentence = failed || !Number.isInteger(people)
    ? 'The visitor count could not be loaded.'
    : people === 0
      ? 'No one has opened JengaLink today'
      : people === 1
        ? '1 person opened JengaLink today'
        : `${people} people opened JengaLink today`;
  count.replaceChildren(makeElement('p', 'admin-visit-number', sentence));
  signIns.replaceChildren();
  const entries = Array.isArray(visit?.signIns) ? visit.signIns : [];
  if (failed) {
    signIns.append(makeElement('li', '', 'Sign-in times could not be loaded.'));
  } else if (entries.length === 0) {
    signIns.append(makeElement('li', '', 'No one has signed in today'));
  } else {
    entries.forEach((entry) => signIns.append(makeElement('li', '', signInSentence(entry))));
  }
  window.JengaLinkI18n?.translateElement(count);
  window.JengaLinkI18n?.translateElement(signIns);
}

async function renderAdminDashboard() {
  const visitTask = api('/api/admin/visits')
    .then((visit) => renderAdminVisits(visit))
    .catch(() => renderAdminVisits(null, true));
  const [professionalResult, supplierResult, documentResult, requestResult, userResult, ratingResult] = await Promise.all([
    api('/api/admin/professionals'),
    api('/api/admin/suppliers'),
    api('/api/admin/documents'),
    api('/api/admin/requests'),
    api('/api/admin/users'),
    api('/api/admin/ratings'),
  ]);
  await visitTask;
  renderProfessionals(professionalResult.professionals);
  renderSuppliers(supplierResult.suppliers);
  renderAdminDocuments(documentResult.documents);
  renderRequests(requestResult.requests, professionalResult.professionals, supplierResult.suppliers);
  renderAdminUsers(userResult.users);
  renderAdminRatings(ratingResult.ratings, professionalResult.professionals);
  capturePageForms(document.querySelector('#admin-dashboard'));
}

function renderSuppliers(suppliers) {
  const container = document.querySelector('#admin-suppliers');
  container.replaceChildren();
  if (!suppliers.length) {
    container.append(makeElement('p', 'empty-state', 'No suppliers have registered yet.'));
    return;
  }

  suppliers.forEach((supplier) => {
    const form = makeElement('form', 'admin-record supplier-record');
    form.append(makeElement('p', 'record-meta', supplier.email));
    for (const [name, labelText, maxLength] of [
      ['businessName', 'Business name', 120],
      ['contactName', 'Contact person', 100],
      ['phone', 'Phone', 30],
    ]) {
      const input = document.createElement('input');
      input.name = name;
      input.value = supplier[name] || '';
      input.maxLength = maxLength;
      input.required = true;
      addLabelledControl(form, labelText, input);
    }
    const categorySelect = document.createElement('select');
    categorySelect.name = 'businessType';
    categorySelect.required = true;
    catalogData.supplierCategories.forEach((category) => {
      categorySelect.add(new Option(category.name, category.id, false, category.id === supplier.businessType));
    });
    addLabelledControl(form, 'Products or supply category', categorySelect);
    const description = document.createElement('textarea');
    description.name = 'description';
    description.value = supplier.description || '';
    description.maxLength = 1000;
    description.rows = 3;
    description.required = true;
    addLabelledControl(form, 'Business description', description);
    addAdminLocationFields(form, supplier);

    const accessLabel = makeElement('label', 'checkbox-label', 'Account active');
    const active = document.createElement('input');
    active.type = 'checkbox';
    active.checked = supplier.active;
    accessLabel.prepend(active);
    form.append(accessLabel);
    const verificationLabel = makeElement('label', 'checkbox-label', 'Supplier and license verified');
    const verified = document.createElement('input');
    verified.type = 'checkbox';
    verified.checked = supplier.verified;
    verificationLabel.prepend(verified);
    form.append(verificationLabel);
    const licenses = supplier.documents.filter((document) => document.category === 'supplier-trading-license');
    form.append(makeElement(
      'p',
      'record-meta',
      licenses.length ? `Trading license: ${licenses[0].status}` : 'No trading license uploaded yet.',
    ));
    const save = makeElement('button', 'btn btn-primary', 'Save supplier');
    save.type = 'submit';
    const status = makeElement('p', 'portal-status');
    form.append(save, status);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      save.disabled = true;
      setStatus(status, 'Saving supplier…');
      try {
        const payload = Object.fromEntries(new FormData(form));
        payload.active = active.checked;
        payload.verified = verified.checked;
        payload.region = form.elements.region.value;
        payload.district = form.elements.district.value;
        payload.ward = form.elements.ward.value;
        await api(`/api/admin/suppliers/${encodeURIComponent(supplier.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        await renderAdminDashboard();
      } catch (error) {
        setStatus(status, error.message, true);
        save.disabled = false;
      }
    });
    container.append(form);
  });
}

function renderAdminDocuments(documents) {
  const container = document.querySelector('#admin-documents');
  container.replaceChildren();
  if (!documents.length) {
    container.append(makeElement('p', 'empty-state', 'No verification documents have been uploaded.'));
    return;
  }

  documents.forEach((item) => {
    const row = makeElement('article', 'admin-record document-record');
    const category = item.category === 'supplier-trading-license'
      ? 'Supplier trading license'
      : 'Professional credential';
    row.append(makeElement('strong', '', `${category} · ${item.ownerName}`));
    row.append(makeElement('p', 'record-meta', `${item.ownerRole} · ${item.ownerEmail} · ${item.originalName}`));
    const download = makeElement('a', '', 'Download document');
    download.href = item.downloadUrl;
    download.setAttribute('aria-label', `Download ${category} uploaded by ${item.ownerName}`);
    row.append(download);
    const review = makeElement('form', 'record-actions');
    const statusSelect = document.createElement('select');
    statusSelect.name = 'status';
    for (const status of ['pending', 'approved', 'rejected']) {
      statusSelect.add(new Option(status[0].toUpperCase() + status.slice(1), status, false, status === item.status));
    }
    review.append(statusSelect);
    const save = makeElement('button', 'btn btn-secondary', 'Save review');
    save.type = 'submit';
    const status = makeElement('p', 'portal-status');
    review.append(save, status);
    review.addEventListener('submit', async (event) => {
      event.preventDefault();
      save.disabled = true;
      try {
        await api(`/api/admin/documents/${encodeURIComponent(item.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: statusSelect.value }),
        });
        await renderAdminDashboard();
      } catch (error) {
        setStatus(status, error.message, true);
        save.disabled = false;
      }
    });
    row.append(review);
    container.append(row);
  });
}

function renderAdminUsers(users) {
  const container = document.querySelector('#admin-users');
  container.replaceChildren();
  users.forEach((account) => {
    const row = makeElement('form', 'admin-record account-record');
    row.append(makeElement('strong', '', account.name));
    row.append(makeElement('p', 'record-meta', `${account.email} · ${account.role}${
      account.profession ? ` · ${account.profession}` : ''
    }`));
    if (account.role === 'professional') {
      row.append(makeElement('p', 'record-meta account-review-status', account.verified ? 'Verified' : 'Pending verification'));
    }
    if (account.role === 'supplier') {
      row.append(makeElement('p', 'record-meta account-review-status', account.verified ? 'Supplier verified' : 'Pending supplier verification'));
    }
    if (account.role === 'admin') {
      row.append(makeElement('p', 'record-meta', 'Administrator account'));
    } else {
      const activeLabel = makeElement('label', 'checkbox-label', 'Account active');
      const active = document.createElement('input');
      active.type = 'checkbox';
      active.checked = account.active;
      activeLabel.prepend(active);
      row.append(activeLabel);
      const save = makeElement('button', 'btn btn-secondary', 'Update account access');
      save.type = 'submit';
      const status = makeElement('p', 'portal-status');
      row.append(save, status);
      const erase = makeElement('button', 'btn btn-danger', 'Delete account');
      erase.type = 'button';
      erase.addEventListener('click', async () => {
        const detail = account.role === 'client'
          ? 'Their project requests, ratings, feedback media, and saved copies in backups will also be permanently erased.'
          : 'Their project assignments, ratings, and uploaded account files will also be removed.';
        const roleName = uiText(account.role);
        const deleteDetail = uiText(detail);
        const confirmed = await askSweetConfirm({
          title: 'Delete this account?',
          html: `<p class="sweet-confirm-lead"><strong>${escapeAlertHtml(account.name)}</strong> (${escapeAlertHtml(roleName)})</p><p>${escapeAlertHtml(deleteDetail)}</p>`,
          confirmText: 'Yes, delete account',
          cancelText: 'Keep account',
          danger: true,
        });
        if (!confirmed) return;
        erase.disabled = true;
        setStatus(status, 'Deleting account…');
        try {
          await api(`/api/admin/users/${encodeURIComponent(account.id)}`, { method: 'DELETE' });
          await showSweetNotice({
            title: 'Account deleted',
            text: 'This account and its stored data have been erased.',
          });
          setStatus(status, 'Account deleted.');
          await renderAdminDashboard();
        } catch (error) {
          setStatus(status, error.message, true);
          erase.disabled = false;
        }
      });
      row.append(erase);
      row.addEventListener('submit', async (event) => {
        event.preventDefault();
        save.disabled = true;
        try {
          await api(`/api/admin/users/${encodeURIComponent(account.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ active: active.checked }),
          });
          setStatus(status, 'Account access updated.');
        } catch (error) {
          setStatus(status, error.message, true);
        } finally {
          save.disabled = false;
        }
      });
    }
    container.append(row);
  });
}

function renderAdminRatings(ratings, professionals) {
  const container = document.querySelector('#admin-ratings');
  container.replaceChildren();

  const ratingForm = makeElement('form', 'rating-form admin-rating-form');
  const professionalSelect = document.createElement('select');
  professionalSelect.name = 'professionalId';
  professionalSelect.required = true;
  professionalSelect.add(new Option('Choose a professional', ''));
  professionals.forEach((professional) => {
    professionalSelect.add(new Option(professional.name, professional.id));
  });
  addLabelledControl(ratingForm, 'Professional', professionalSelect);
  ratingForm.append(createStarRatingFieldset('rating'));
  const comment = document.createElement('textarea');
  comment.name = 'comment';
  comment.maxLength = 1000;
  comment.rows = 3;
  comment.required = true;
  addLabelledControl(ratingForm, 'Administrator rating note', comment);
  const addRating = makeElement('button', 'btn btn-primary', 'Add administrator rating');
  addRating.type = 'submit';
  const ratingStatus = makeElement('p', 'portal-status');
  ratingStatus.setAttribute('role', 'status');
  ratingForm.append(addRating, ratingStatus);
  ratingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    addRating.disabled = true;
    try {
      await api('/api/admin/ratings', {
        method: 'POST',
        body: JSON.stringify({
          professionalId: professionalSelect.value,
          rating: Number(new FormData(ratingForm).get('rating')),
          comment: trimmedText(comment.value),
        }),
      });
      ratingForm.reset();
      setStatus(ratingStatus, 'Administrator rating recorded. It is not shown as client feedback.');
      await renderAdminDashboard();
    } catch (error) {
      setStatus(ratingStatus, error.message, true);
      addRating.disabled = false;
    }
  });
  container.append(ratingForm);

  if (!ratings.length) {
    container.append(makeElement('p', 'empty-state', 'No client or administrator ratings have been submitted.'));
    return;
  }
  ratings.forEach((rating) => {
    const row = makeElement('article', 'admin-record rating-record');
    const targetName = rating.professionalName || rating.supplierName
      || (rating.targetType === 'project' ? 'Project feedback' : 'Marketplace feedback');
    const score = Math.max(0, Math.min(5, Number(rating.rating) || 0));
    const stars = makeElement('p', 'public-feedback-rating');
    appendStarMarks(stars, score);
    stars.append(makeElement('span', 'rating-value', `${score}/5`));
    stars.setAttribute('aria-label', `${score} out of 5 stars`);
    window.JengaLinkI18n?.translateElement(stars);
    row.append(stars);
    row.append(makeElement('strong', '', targetName));
    const reviewState = rating.raterRole === 'admin'
      ? 'Administrator rating'
      : rating.published ? 'Shown to future clients' : 'Hidden from future clients';
    row.append(makeElement(
      'p',
      'record-meta',
      [
        reviewState,
        rating.raterRole === 'admin' ? '' : `Client: ${rating.clientName}`,
        rating.projectLabel,
        rating.place,
      ].filter(Boolean).join(' · '),
    ));
    row.append(makeElement('p', 'request-details', rating.comment || 'No written comment.'));
    if (rating.media?.length) {
      const mediaGallery = makeElement('div', 'feedback-media-gallery admin-feedback-media');
      rating.media.forEach((media) => {
        const item = makeElement('figure', 'admin-feedback-media-item');
        const preview = media.kind === 'image'
          ? makeElement('img')
          : makeElement('video');
        preview.src = media.url;
        if (media.kind === 'image') {
          preview.alt = `Client feedback attachment: ${media.originalName}`;
          preview.loading = 'lazy';
        } else {
          preview.controls = true;
          preview.preload = 'metadata';
        }
        item.append(preview, makeElement('figcaption', '', media.originalName));
        mediaGallery.append(item);
      });
      row.append(mediaGallery);
    }
    if (rating.raterRole !== 'admin') {
      const publish = makeElement(
        'button',
        'btn btn-secondary',
        rating.published ? 'Hide from future clients' : 'Show to future clients',
      );
      publish.type = 'button';
      publish.addEventListener('click', async () => {
        publish.disabled = true;
        try {
          await api(`/api/admin/ratings/${encodeURIComponent(rating.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ published: !rating.published }),
          });
          await renderAdminDashboard();
        } catch (error) {
          setStatus(status, error.message, true);
          publish.disabled = false;
        }
      });
      row.append(publish);
    }
    const remove = makeElement('button', 'btn btn-secondary', 'Remove rating');
    remove.type = 'button';
    const status = makeElement('p', 'portal-status');
    row.append(remove, status);
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      try {
        await api(`/api/admin/ratings/${encodeURIComponent(rating.id)}`, { method: 'DELETE' });
        setStatus(status, 'Rating removed.');
        row.remove();
      } catch (error) {
        setStatus(status, error.message, true);
        remove.disabled = false;
      }
    });
    container.append(row);
  });
}

async function renderProfessionalWorkspace(user) {
  const [profileResult, requestResult] = await Promise.all([
    api('/api/professional/profile'),
    api('/api/professional/requests'),
  ]);
  const profile = profileResult.profile;
  const requests = requestResult.requests || [];
  proCachedRequests = requests;

  const photoPreview = document.querySelector('#professional-photo-preview');
  const photoPlaceholder = document.querySelector('#professional-photo-placeholder');
  if (photoPreview && photoPlaceholder) {
  photoPreview.hidden = !profile.photoUrl;
  photoPlaceholder.hidden = Boolean(profile.photoUrl);
    if (profile.photoUrl) {
      photoPreview.src = profile.photoUrl;
      photoPlaceholder.textContent = '';
    } else {
      photoPlaceholder.textContent = 'Add a profile photo to help clients recognize you.';
    }
  }
  renderPortfolioManager(document.querySelector('#professional-portfolio'), profile.portfolio, 'professional');
  const nameEl = document.querySelector('#profile-name');
  const emailEl = document.querySelector('#profile-email');
  const professionEl = document.querySelector('#profile-profession');
  const experienceEl = document.querySelector('#profile-experience');
  const locationEl = document.querySelector('#profile-location');
  if (nameEl) nameEl.textContent = profile.name;
  if (emailEl) emailEl.textContent = profile.email;
  if (professionEl) {
    professionEl.textContent = catalogData.trades.find((trade) => trade.id === profile.profession)?.name
      || profile.profession;
    window.JengaLinkI18n?.translateElement(professionEl);
  }
  if (experienceEl) {
    experienceEl.textContent = Number.isInteger(profile.yearsExperience)
      ? `${profile.yearsExperience} year${profile.yearsExperience === 1 ? '' : 's'} experience`
      : 'Experience not listed';
    window.JengaLinkI18n?.translateElement(experienceEl);
  }
  if (locationEl) {
    locationEl.textContent = [profile.ward, profile.district, profile.region].filter(Boolean).join(', ');
  }
  setStatus(
    document.querySelector('#professional-verification'),
    profile.verified
      ? 'Your profile is verified.'
      : 'Your profile is not verified yet. Upload documents for admin review.',
    !profile.verified,
  );
  renderVerificationDocuments(
    document.querySelector('#professional-documents'),
    profile.documents,
  );

  const form = document.querySelector('#professional-profile-form');
  if (form) {
  form.elements.name.value = profile.name;
  form.elements.phone.value = profile.phone;
  form.elements.profile.value = profile.profile;
  if (form.elements.ncaNumber) form.elements.ncaNumber.value = profile.ncaNumber || '';
  form.elements.yearsExperience.value = Number.isInteger(profile.yearsExperience)
    ? profile.yearsExperience
    : '';
  form.elements.profession.replaceChildren();
  catalogData.trades.forEach((trade) => {
    form.elements.profession.add(new Option(trade.name, trade.id, false, trade.id === profile.profession));
  });
  configureLocationFields({
    region: form.elements.region,
    district: form.elements.district,
    ward: form.elements.ward,
  }, profile);
  setNotificationPreferences(
    form,
    Array.isArray(profile.notificationChannels) ? profile.notificationChannels : user?.notificationChannels,
  );
  }

  setupProAppShell(profile, requests);
  renderProfessionalRequests(requests, user);
  updateProProjectTabCounts(requests);
  capturePageForms(document.querySelector('#professional-dashboard'));
  window.JengaLinkI18n?.translateElement(document.querySelector('#professional-dashboard'));
}

async function prefillSignedInClientRequest(user) {
  if (!requestForm || user?.role !== 'client') return;
  const nameField = requestForm.elements.name;
  const emailField = requestForm.elements.email;
  const phoneField = requestForm.elements.phone;
  if (nameField && !nameField.value) nameField.value = user.name || '';
  if (emailField && !emailField.value) {
    emailField.value = user.email || '';
    emailField.readOnly = true;
  }
  if (!phoneField || phoneField.value) return;
  let phone = typeof user.phone === 'string' ? user.phone.trim() : '';
  if (!phone) {
    try {
      const result = await api('/api/client/requests');
      const newestWithPhone = (Array.isArray(result.requests) ? result.requests : [])
        .filter((project) => typeof project.phone === 'string' && project.phone.trim())
        .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))[0];
      phone = newestWithPhone?.phone.trim() || '';
    } catch {
      phone = '';
    }
  }
  if (phone) phoneField.value = phone;
}

async function renderClientWorkspace() {
  const result = await api('/api/client/requests');
  const container = document.querySelector('#client-account-requests');
  if (!container) return;
  container.replaceChildren();
  await prefillSignedInClientRequest(signedInUser);

  if (!result.requests.length) {
    const empty = makeElement('p', 'empty-state', 'You have not submitted a project request yet.');
    const start = makeElement('a', 'btn btn-primary', 'Start a project');
    start.href = '/request';
    container.append(empty, start);
  } else {
    result.requests.forEach((projectRequest) => {
      const row = makeElement('article', 'admin-record client-account-project');
      const title = makeElement('strong', '', displayProjectType(projectRequest.projectType));
      if (projectRequest.unreadMessages) {
        title.append(makeElement('span', 'conversation-unread', `New messages: ${projectRequest.unreadMessages}`));
      }
      row.append(title);
      row.append(makeElement(
        'p',
        'record-meta',
        `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region} · ${clientRequestStatusLabel(projectRequest.status)} · Submitted ${new Date(projectRequest.createdAt).toLocaleDateString()}`,
      ));
      const reviewLink = makeElement('button', 'btn btn-secondary', 'Open this project');
      reviewLink.type = 'button';
      reviewLink.addEventListener('click', async () => {
        setActiveClientRequestId(projectRequest.id);
        await refreshAfterAction(() => renderClientReviews());
        showClientAppPanel('team');
      });
      row.append(reviewLink);
      const actions = makeElement('div', 'client-project-actions');
      const isEditable = ['received', 'reviewing'].includes(projectRequest.status || 'received');
      if (isEditable) {
        const editDetails = document.createElement('details');
        editDetails.className = 'client-request-edit';
        editDetails.append(makeElement('summary', '', 'Update request details'));
        const editForm = makeElement('form', 'portal-form');
        const detailsLabel = makeElement('label', '', 'Project details');
        const detailsInput = document.createElement('textarea');
        detailsInput.name = 'details';
        detailsInput.rows = 4;
        detailsInput.maxLength = 2000;
        detailsInput.required = true;
        detailsInput.value = projectRequest.details || '';
        detailsLabel.append(detailsInput);
        const phoneLabel = makeElement('label', '', 'Phone (optional)');
        const phoneInput = document.createElement('input');
        phoneInput.name = 'phone';
        phoneInput.type = 'tel';
        phoneInput.maxLength = 30;
        phoneInput.value = projectRequest.phone || '';
        phoneLabel.append(phoneInput);
        const usesLegacyBudget = projectRequest.budgetKsh == null
          && Number.isSafeInteger(projectRequest.budgetTzs);
        const budgetLabel = makeElement(
          'label',
          '',
          usesLegacyBudget ? 'Estimated budget (TZS, optional)' : 'Estimated budget (KES, optional)',
        );
        const budgetInput = document.createElement('input');
        budgetInput.name = usesLegacyBudget ? 'budgetTzs' : 'budgetKsh';
        budgetInput.type = 'number';
        budgetInput.min = '1';
        budgetInput.step = '1';
        budgetInput.inputMode = 'numeric';
        budgetInput.value = usesLegacyBudget
          ? projectRequest.budgetTzs
          : (projectRequest.budgetKsh ?? '');
        budgetLabel.append(budgetInput);
        const saveButton = makeElement('button', 'btn btn-primary', 'Save request changes');
        saveButton.type = 'submit';
        const editStatus = makeElement('p', 'portal-status');
        editStatus.setAttribute('role', 'status');
        editForm.append(detailsLabel, phoneLabel, budgetLabel, saveButton, editStatus);
        editForm.addEventListener('submit', async (event) => {
          event.preventDefault();
          saveButton.disabled = true;
          const values = new FormData(editForm);
          const rawBudget = values.get(budgetInput.name);
          setStatus(editStatus, 'Saving your changes…');
          try {
            await api(`/api/client/requests/${encodeURIComponent(projectRequest.id)}`, {
              method: 'PATCH',
              body: JSON.stringify({
                details: trimmedText(values.get('details')),
                phone: trimmedText(values.get('phone')),
                [budgetInput.name]: rawBudget ? Number(rawBudget) : null,
              }),
            });
            await showSweetNotice({
              title: 'Project updated',
              text: 'Your project request was updated.',
            });
            await renderClientWorkspace();
            setStatus(dashboardStatus, 'Your project request was updated.');
          } catch (error) {
            setStatus(editStatus, error.message, true);
            saveButton.disabled = false;
          }
        });
        editDetails.append(editForm);
        actions.append(editDetails);
      }
      if (!['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
        const cancelButton = makeElement('button', 'btn btn-secondary', 'Cancel request');
        cancelButton.type = 'button';
        cancelButton.addEventListener('click', async () => {
          const confirmed = await askSweetConfirm({
            title: 'Cancel this project request?',
            text: 'You will no longer be able to edit it.',
            confirmText: 'Yes, cancel request',
            cancelText: 'Keep request',
            danger: true,
          });
          if (!confirmed) return;
          cancelButton.disabled = true;
          try {
            await api(`/api/client/requests/${encodeURIComponent(projectRequest.id)}`, { method: 'DELETE' });
            await showSweetNotice({
              title: 'Project cancelled',
              text: 'Your project request was cancelled.',
            });
            await renderClientWorkspace();
            setStatus(dashboardStatus, 'Your project request was cancelled.');
          } catch (error) {
            setStatus(dashboardStatus, error.message, true);
            cancelButton.disabled = false;
          }
        });
        actions.append(cancelButton);
      }
      if (actions.childElementCount) row.append(actions);
      container.append(row);
    });
  }
  await renderClientReviews();
  capturePageForms(document.querySelector('#client-dashboard'));
}

function renderVerificationDocuments(container, documents = []) {
  if (!container) return;
  container.replaceChildren();
  if (!documents.length) {
    container.append(makeElement('p', 'empty-state', 'No document uploaded yet.'));
    return;
  }
  documents.forEach((item) => {
    const row = makeElement('article', 'admin-record document-record');
    row.append(makeElement('strong', '', documentCategoryLabel(item.category)));
    row.append(makeElement('p', 'record-meta', `File: ${item.originalName}`));
    const details = makeElement('p', 'record-meta');
    details.append(
      makeElement('strong', 'verification-review-status', `Review status: ${item.status}`),
      document.createTextNode(` · Uploaded ${new Date(item.uploadedAt).toLocaleDateString()}`),
    );
    row.append(details);
    if (item.category === 'supplier-trading-license' && item.status === 'approved') {
      row.append(makeElement('p', 'record-meta', 'This file was reviewed as your trading license.'));
    }
    container.append(row);
  });
}

async function renderSupplierWorkspace() {
  const [result, requestResult] = await Promise.all([
    api('/api/supplier/profile'),
    api('/api/supplier/requests'),
  ]);
  const profile = result.profile;
  const requests = requestResult.requests || [];
  supplierCachedRequests = requests;
  const photoPreview = document.querySelector('#supplier-photo-preview');
  const photoPlaceholder = document.querySelector('#supplier-photo-placeholder');
  if (photoPreview && photoPlaceholder) {
  photoPreview.hidden = !profile.photoUrl;
  photoPlaceholder.hidden = Boolean(profile.photoUrl);
  if (profile.photoUrl) photoPreview.src = profile.photoUrl;
  }
  renderPortfolioManager(document.querySelector('#supplier-portfolio'), profile.portfolio, 'supplier');
  const form = document.querySelector('#supplier-profile-form');
  if (form) {
    for (const name of ['businessName', 'contactName', 'email', 'phone', 'businessType', 'description', 'deliveryCoverage', 'minOrderNote']) {
      if (form.elements[name]) form.elements[name].value = profile[name] || '';
    }
    if (form.elements.leadTimeDays) {
      form.elements.leadTimeDays.value = profile.leadTimeDays ?? '';
  }
  configureLocationFields({
    region: form.elements.region,
    district: form.elements.district,
    ward: form.elements.ward,
  }, profile);
  setNotificationPreferences(form, profile.notificationChannels);
  }
  setStatus(
    document.querySelector('#supplier-verification'),
    profile.verified
      ? 'Your supplier business and trading license are verified.'
      : 'Your supplier profile is not verified yet. Upload a trading license for admin review.',
    !profile.verified,
  );
  renderVerificationDocuments(document.querySelector('#supplier-documents'), profile.documents);
  setupSupplierAppShell(profile, requests);
  renderSupplierRequests(requests);
  capturePageForms(document.querySelector('#supplier-dashboard'));
  window.JengaLinkI18n?.translateElement(document.querySelector('#supplier-dashboard'));
}

function providerRequestOrder(requests) {
  return [...requests].sort((left, right) => (
    Number(left.response !== 'pending') - Number(right.response !== 'pending')
      || Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0)
  ));
}

function appendProviderRequestStatus(card, projectRequest) {
  const projectLabels = {
    received: 'Received',
    reviewing: 'Under review',
    matched: 'Team confirmed',
    completed: 'Completed',
    archived: 'Archived',
    cancelled: 'Cancelled',
  };
  const responseLabels = {
    pending: 'Awaiting your response',
    accepted: 'Accepted',
    declined: 'Declined',
  };
  const status = makeElement('p', 'provider-assignment-status');
  status.append(makeElement(
    'strong',
    '',
    `Project status: ${projectLabels[projectRequest.status] || projectRequest.status} · Your response: ${responseLabels[projectRequest.response] || projectRequest.response}`,
  ));
  card.append(status);
}

function projectBudget(projectRequest) {
  if (Number.isSafeInteger(projectRequest?.budgetKsh) && projectRequest.budgetKsh > 0) {
    return { amount: projectRequest.budgetKsh, currency: 'KES', locale: 'en-KE' };
  }
  if (Number.isSafeInteger(projectRequest?.budgetTzs) && projectRequest.budgetTzs > 0) {
    return { amount: projectRequest.budgetTzs, currency: 'TZS', locale: 'en-TZ' };
  }
  return null;
}

function formatProjectBudget(projectRequest) {
  const budget = projectBudget(projectRequest);
  if (!budget) return '';
  return new Intl.NumberFormat(budget.locale, {
    style: 'currency',
    currency: budget.currency,
    maximumFractionDigits: 0,
  }).format(budget.amount);
}

function appendProjectBudget(card, projectRequest) {
  const formatted = formatProjectBudget(projectRequest);
  if (!formatted) return;
  card.append(makeElement('p', 'record-meta', `Client's estimated budget: ${formatted}`));
}

function ncaLabel(value) {
  if (!value) return '';
  return /^NCA\b/i.test(value) ? value : `NCA ${value}`;
}

function structuralChoiceBlocked(review, profession, professional) {
  // NCA number is optional. Clients still see a register warning when it is missing.
  return false;
}

function appendNcaRegister(container, value) {
  if (value) {
    container.append(makeElement('span', 'match-location', ncaLabel(value)));
  } else {
    container.append(makeElement('span', 'match-location', 'No NCA number is entered. For a slab or a multi-storey building, check the register before this person starts.'));
  }
  const link = makeElement('a', 'match-location', 'Check it on the NCA register');
  link.href = 'https://nca.go.ke/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  container.append(link);
}

function askInline(container, { label, placeholder, submitLabel, confirmLabel, onSubmit }) {
  const form = makeElement('form', 'portal-form deal-form');
  const field = makeElement('label', '', label);
  const input = document.createElement('input');
  input.maxLength = 160;
  input.required = true;
  input.placeholder = placeholder;
  input.setAttribute('aria-label', label);
  field.append(input);
  const confirm = confirmLabel ? makeElement('label', 'check-line', '') : null;
  if (confirm) {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.required = true;
    confirm.append(box, makeElement('span', '', confirmLabel));
  }
  const save = makeElement('button', 'btn btn-primary', submitLabel);
  save.type = 'submit';
  const cancel = makeElement('button', 'btn btn-secondary', 'Cancel');
  cancel.type = 'button';
  cancel.addEventListener('click', () => form.remove());
  form.append(field, ...(confirm ? [confirm] : []), save, cancel);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      await onSubmit(input.value.trim(), Boolean(confirm?.querySelector('input')?.checked));
    } catch (error) {
      save.disabled = false;
      form.append(makeElement('p', 'portal-status is-error', error.message));
    }
  });
  container.append(form);
  window.JengaLinkI18n?.translateElement(form);
  input.focus();
  return form;
}

function formatKes(amount) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount);
}

function normalizePaymentReference(value) {
  return String(value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 32);
}

function displayPaymentReference(value) {
  const clean = normalizePaymentReference(value);
  if (!clean) return '';
  return clean.match(/.{1,4}/g).join(' · ');
}

function normalizeMilestoneTitle(value) {
  const title = String(value || '').trim();
  if (/^celling$/i.test(title)) return 'ceiling';
  return title;
}

function progressCategoryLabel(category) {
  return PROGRESS_CATEGORIES.find((item) => item.id === category)?.label || 'General update';
}

function validateProgressNoteText(value) {
  const note = String(value || '').trim().replace(/\s+/g, ' ');
  if (!note) {
    return { error: 'Enter a progress note.' };
  }
  if (note.length > PROGRESS_NOTE_MAX_CHARS) {
    return {
      error: `Keep the progress note to ${PROGRESS_NOTE_MAX_CHARS} characters or fewer.`,
    };
  }
  return { value: note };
}

function quoteDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function milestoneRecordedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function quoteIsStale(iso, validDays = 7) {
  const date = new Date(iso);
  const days = Number.isInteger(validDays) && validDays > 0 ? validDays : 7;
  return !Number.isNaN(date.getTime())
    && Date.now() - date.getTime() > days * 24 * 60 * 60 * 1000;
}

function estimatedDeliveryDate(daysFromNow) {
  const days = Number(daysFromNow);
  if (!Number.isFinite(days) || days < 1) return '';
  const date = new Date();
  date.setDate(date.getDate() + Math.round(days));
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function materialGoodsTotal(quote) {
  if (Number.isSafeInteger(quote?.goodsTotalKsh)) return quote.goodsTotalKsh;
  return (quote?.lines || []).reduce((sum, line) => sum + (Number(line.lineTotalKsh) || 0), 0);
}

function materialDeliveredTotal(quote) {
  if (Number.isSafeInteger(quote?.totalKsh)) return quote.totalKsh;
  const delivery = Number.isSafeInteger(quote?.deliveryFeeKsh) ? quote.deliveryFeeKsh : 0;
  const offloading = Number.isSafeInteger(quote?.offloadingFeeKsh) ? quote.offloadingFeeKsh : 0;
  return materialGoodsTotal(quote) + delivery + offloading;
}

function stockCheckIsFresh(iso) {
  const date = new Date(iso);
  return !Number.isNaN(date.getTime()) && Date.now() - date.getTime() <= 48 * 60 * 60 * 1000;
}

function milestoneStatusLabel(status) {
  return {
    planned: 'Draft',
    held: 'Not paid yet',
    released: 'Paid',
    disputed: 'On hold',
  }[status] || status;
}

function milestoneStatusClass(status) {
  return {
    planned: 'is-muted',
    held: 'is-warn',
    released: 'is-good',
    disputed: 'is-danger',
  }[status] || 'is-muted';
}

function deliveryStatusLabel(status) {
  return {
    quoted: 'Quoted',
    accepted: 'Accepted, not yet packed',
    preparing: 'Preparing',
    dispatched: 'On the way',
    delivered: 'Delivered',
  }[status] || status;
}

function quoteLineEditor(kind) {
  const wrap = makeElement('div', 'quote-line-editor');
  const syncRemoveButtons = () => {
    const rows = wrap.querySelectorAll('.quote-line-row');
    rows.forEach((row) => {
      const removeButton = row.querySelector('.quote-line-remove');
      if (!removeButton) return;
      removeButton.disabled = rows.length <= 1;
    });
  };
  const addLine = (prefill = {}) => {
    const row = makeElement('div', 'quote-line-row');
    if (kind === 'labour') {
      const description = document.createElement('input');
      description.name = 'description';
      description.maxLength = 160;
      description.required = true;
      description.placeholder = 'e.g. Foundation excavation and blinding';
      description.setAttribute('aria-label', 'Work item');
      const amount = document.createElement('input');
      amount.name = 'amountKsh';
      amount.type = 'number';
      amount.min = '1';
      amount.step = '1';
      amount.required = true;
      amount.placeholder = 'KES';
      amount.setAttribute('aria-label', 'Amount in Kenyan shillings');
      row.append(description, amount);
    } else if (kind === 'material') {
      row.classList.add('material-quote-line');
      const addField = (labelText, control, className = '') => {
        const field = makeElement('label', `material-quote-field${className ? ` ${className}` : ''}`, labelText);
        field.append(control);
        row.append(field);
        return field;
      };
      const item = document.createElement('input');
      item.name = 'item';
      item.maxLength = 160;
      item.required = true;
      item.placeholder = 'e.g. Cement 42.5N';
      item.value = prefill.item || '';
      addField('Product', item, 'is-wide');
      const specification = document.createElement('input');
      specification.name = 'specification';
      specification.maxLength = 160;
      specification.placeholder = 'Brand / size';
      specification.value = prefill.specification || '';
      addField('Specification / brand / size', specification, 'is-wide');
      const unit = document.createElement('input');
      unit.name = 'unit';
      unit.maxLength = 40;
      unit.placeholder = 'bag, tonne, piece';
      unit.value = prefill.unit || '';
      addField('Unit', unit);
      const quantity = document.createElement('input');
      quantity.name = 'quantity';
      quantity.type = 'number';
      quantity.min = '0.01';
      quantity.step = '0.01';
      quantity.required = true;
      quantity.placeholder = '0';
      if (prefill.quantity != null) quantity.value = prefill.quantity;
      addField('Qty', quantity);
      const price = document.createElement('input');
      price.name = 'unitPriceKsh';
      price.type = 'number';
      price.min = '1';
      price.step = '1';
      price.required = true;
      price.placeholder = '0';
      if (prefill.unitPriceKsh != null) price.value = prefill.unitPriceKsh;
      addField('Unit price KES', price);
      const stock = document.createElement('select');
      stock.name = 'stockStatus';
      [
        ['available', 'In stock'],
        ['limited', 'Limited stock'],
        ['out-of-stock', 'Out of stock'],
      ].forEach(([value, label]) => {
        stock.add(new Option(label, value, false, (prefill.stockStatus || 'available') === value));
      });
      const actions = makeElement('div', 'material-quote-line-actions');
      const stockField = makeElement('label', 'material-quote-field', 'Stock');
      stockField.append(stock);
      const removeButton = makeElement('button', 'btn btn-secondary quote-line-remove', 'Remove');
      removeButton.type = 'button';
      removeButton.setAttribute('aria-label', 'Remove line');
      removeButton.addEventListener('click', () => {
        if (wrap.querySelectorAll('.quote-line-row').length <= 1) return;
        row.remove();
        syncRemoveButtons();
      });
      actions.append(stockField, removeButton);
      row.append(actions);
      wrap.append(row);
      window.JengaLinkI18n?.translateElement(row);
      syncRemoveButtons();
      return;
    }
    const removeButton = makeElement('button', 'btn btn-secondary quote-line-remove', 'Remove');
    removeButton.type = 'button';
    removeButton.setAttribute('aria-label', 'Remove line');
    removeButton.addEventListener('click', () => {
      if (wrap.querySelectorAll('.quote-line-row').length <= 1) return;
      row.remove();
      syncRemoveButtons();
    });
    row.append(removeButton);
    wrap.append(row);
    window.JengaLinkI18n?.translateElement(row);
    syncRemoveButtons();
  };
  addLine();
  const addButton = makeElement('button', 'btn btn-secondary', 'Add a line');
  addButton.type = 'button';
  addButton.addEventListener('click', () => addLine());
  return { wrap, addButton };
}

function quoteStatusLabel(status) {
  return {
    submitted: 'New',
    accepted: 'Accepted',
    rejected: 'Rejected',
    superseded: 'Superseded',
    'revision-requested': 'Revision requested',
    'stock-check': 'Checking stock',
    unavailable: 'Not in stock',
  }[status] || status;
}

function quoteStatusClass(status) {
  return {
    submitted: 'is-warn',
    accepted: 'is-good',
    rejected: 'is-danger',
    superseded: 'is-muted',
    'revision-requested': 'is-warn',
    'stock-check': 'is-warn',
    unavailable: 'is-muted',
  }[status] || 'is-muted';
}

async function confirmLabourQuoteAccept(acceptedQuote, nextQuote) {
  const who = nextQuote.professionalName || 'this professional';
  const title = uiText(`Accept ${who}'s quote?`);
  const lead = acceptedQuote
    ? uiText(`Accepting this quote will replace your previously accepted quote of ${formatKes(acceptedQuote.totalKsh)}. Do you want to proceed?`)
    : uiText('Accept this labour quote for the project?');
  if (typeof Swal === 'undefined') return window.confirm(lead);
  const result = await Swal.fire({
    title,
    text: lead,
    icon: 'question',
    showCancelButton: true,
    focusCancel: true,
    confirmButtonText: uiText('Yes, accept quote'),
    cancelButtonText: uiText('Cancel'),
    confirmButtonColor: '#2f6b44',
    cancelButtonColor: '#5c564c',
  });
  return Boolean(result.isConfirmed);
}

async function promptLabourQuoteReject() {
  const reasons = [
    'Price too high',
    'Timeline mismatch',
    'Scope incomplete',
    'Prefer another professional',
    'Other',
  ];
  if (typeof Swal === 'undefined') {
    const reason = window.prompt(uiText('Why are you rejecting this quote?'), reasons[0]);
    return reason?.trim() || null;
  }
  const result = await Swal.fire({
    title: uiText('Reject this labour quote?'),
    input: 'select',
    inputOptions: Object.fromEntries(reasons.map((reason) => [reason, uiText(reason)])),
    inputPlaceholder: uiText('Choose a reason'),
    showCancelButton: true,
    focusCancel: true,
    confirmButtonText: uiText('Reject quote'),
    cancelButtonText: uiText('Cancel'),
    confirmButtonColor: '#8a3b2c',
    cancelButtonColor: '#5c564c',
    inputValidator: (value) => (!value ? uiText('Choose a reason for rejecting this labour quote.') : undefined),
  });
  return result.isConfirmed ? result.value : null;
}

async function promptLabourQuoteRevision() {
  if (typeof Swal === 'undefined') {
    const note = window.prompt(uiText('What changes do you need on this quote?'));
    return note?.trim() || null;
  }
  const result = await Swal.fire({
    title: uiText('Request a revision'),
    input: 'textarea',
    inputLabel: uiText('Tell the professional what to change'),
    inputPlaceholder: uiText('e.g. Reduce labour cost and split foundation into two stages'),
    showCancelButton: true,
    focusCancel: true,
    confirmButtonText: uiText('Send revision request'),
    cancelButtonText: uiText('Cancel'),
    confirmButtonColor: '#c45c26',
    cancelButtonColor: '#5c564c',
    inputValidator: (value) => (
      !value || !value.trim()
        ? uiText('Describe the changes you need.')
        : undefined
    ),
  });
  return result.isConfirmed ? String(result.value || '').trim() : null;
}

function appendQuoteList(container, quotes, kind, options = {}) {
  if (!quotes?.length) {
    container.append(makeElement(
      'p',
      'empty-state',
      kind === 'labour'
        ? 'Waiting for labour quotes from your professionals.'
        : 'Waiting for material quotes from your suppliers.',
    ));
    return;
  }
  const sorted = [...quotes].sort((left, right) => {
    const rank = (status) => ({
      accepted: 0,
      submitted: 1,
      'revision-requested': 2,
      'stock-check': 3,
      rejected: 4,
      unavailable: 5,
      superseded: 6,
    }[status] ?? 7);
    const leftTotal = kind === 'material' ? materialDeliveredTotal(left) : left.totalKsh;
    const rightTotal = kind === 'material' ? materialDeliveredTotal(right) : right.totalKsh;
    const leftRev = Number.isInteger(left.revision) ? left.revision : 0;
    const rightRev = Number.isInteger(right.revision) ? right.revision : 0;
    return rank(left.status) - rank(right.status)
      || rightRev - leftRev
      || leftTotal - rightTotal;
  });
  const listWrap = makeElement('div', 'quote-card-list');
  sorted.forEach((quote, index) => {
    const card = makeElement('article', `deal-quote quote-card deal-quote-${quote.status}`);
    const who = kind === 'labour' ? quote.professionalName : quote.supplierName;
    const head = makeElement('div', 'quote-card-head');
    const titleWrap = makeElement('div', 'quote-card-title');
    titleWrap.append(makeElement('strong', '', who || (kind === 'labour' ? 'Professional' : 'Supplier')));
    const roleBits = [
      kind === 'labour' ? 'Labour quote (work only)' : 'Material quote',
      Number.isInteger(quote.revision) ? `Rev ${quote.revision}` : '',
      quote.createdAt ? quoteDate(quote.createdAt) : '',
    ].filter(Boolean);
    titleWrap.append(makeElement('p', 'record-meta quote-card-role', roleBits.join(' · ')));
    if (kind === 'material' && index === 0 && ['submitted', 'stock-check', 'accepted'].includes(quote.status)) {
      titleWrap.append(makeElement('p', 'record-meta quote-best-delivered', 'Lowest total delivered cost'));
    }
    head.append(titleWrap);
    const totals = makeElement('div', 'quote-card-totals');
    totals.append(makeElement(
      'span',
      `member-chip ${quoteStatusClass(quote.status)}`,
      quote.status === 'accepted' ? '✓ Accepted' : quoteStatusLabel(quote.status),
    ));
    if (kind === 'material') {
      const delivered = makeElement('div', 'quote-delivered-total');
      delivered.append(makeElement('span', 'quote-delivered-label', 'Total delivered'));
      delivered.append(makeElement('strong', 'quote-card-total-amount', formatKes(materialDeliveredTotal(quote))));
      totals.append(delivered);
    } else {
      const labourTotal = makeElement('div', 'quote-labour-total');
      labourTotal.append(makeElement('span', 'quote-delivered-label', 'Labour total'));
      labourTotal.append(makeElement('strong', 'quote-card-total-amount', formatKes(quote.totalKsh)));
      totals.append(labourTotal);
    }
    head.append(totals);
    card.append(head);

    if (quote.lines?.length) {
      const breakdown = makeElement('div', 'quote-breakdown');
      breakdown.append(makeElement('p', 'quote-breakdown-label', 'What is included'));
      const list = makeElement('ul', 'quote-breakdown-list');
    quote.lines.forEach((line) => {
        const item = makeElement('li', 'quote-breakdown-item');
        const left = kind === 'labour'
          ? line.description
          : [
            line.item,
            line.specification ? `(${line.specification})` : '',
            `× ${line.quantity}${line.unit ? ` ${line.unit}` : ''}`,
            line.unitPriceKsh != null ? `@ ${formatKes(line.unitPriceKsh)}` : '',
            line.stockStatus ? `· ${materialStockLabel(line.stockStatus)}` : '',
          ].filter(Boolean).join(' ');
        item.append(makeElement('span', '', left));
        item.append(makeElement(
          'strong',
          '',
          formatKes(kind === 'labour' ? line.amountKsh : line.lineTotalKsh),
        ));
        list.append(item);
      });
      breakdown.append(list);
      card.append(breakdown);
    }
    if (quote.rejectReason) {
      card.append(makeElement('p', 'record-meta', `Reject reason: ${quote.rejectReason}`));
    }
    if (quote.revisionNote) {
      card.append(makeElement('p', 'record-meta', `Revision request: ${quote.revisionNote}`));
    }

    if (kind === 'material') {
      const materialMeta = makeElement('div', 'quote-card-meta');
      const costRows = makeElement('div', 'quote-cost-breakdown');
      costRows.append(makeElement('p', 'quote-breakdown-label', 'Delivered cost breakdown'));
      const addCost = (label, amount) => {
        const row = makeElement('div', 'quote-breakdown-row');
        row.append(makeElement('span', '', label));
        row.append(makeElement('strong', '', formatKes(amount)));
        costRows.append(row);
      };
      addCost('Goods', materialGoodsTotal(quote));
      if (quote.deliveryFeeStated === false) {
        materialMeta.append(makeElement(
          'p',
          'portal-status is-error',
          'Delivery and offloading were not included. Ask for a new quote.',
        ));
      } else {
        addCost('Delivery', quote.deliveryFeeKsh || 0);
        addCost('Offloading', quote.offloadingFeeKsh || 0);
        addCost('Total delivered cost', materialDeliveredTotal(quote));
        materialMeta.append(costRows);
      }
      const eta = quote.deliveryDays != null
        ? `Est. delivery ${estimatedDeliveryDate(quote.deliveryDays)} (${quote.deliveryDays} day${quote.deliveryDays === 1 ? '' : 's'})`
        : '';
      const validity = quote.validDays
        ? `Valid ${quote.validDays} day${quote.validDays === 1 ? '' : 's'}`
        : '';
      const details = [
        eta,
        validity,
        quote.paymentTerms ? `Payment: ${quote.paymentTerms}` : '',
          deliveryStatusLabel(quote.deliveryStatus),
          quote.deliveryLocation || '',
      ].filter(Boolean).join(' · ');
      if (details) materialMeta.append(makeElement('p', 'record-meta', details));
      if (quote.clientReceipt === 'received') {
        materialMeta.append(makeElement('p', 'record-meta', 'You confirmed the delivery matched the quote.'));
      }
      if (quote.clientReceipt === 'problem') {
        materialMeta.append(makeElement(
          'p',
          'portal-status is-error',
          `Delivery problem${quote.receiptNote ? `: ${quote.receiptNote}` : ''}`,
        ));
      }
      if (quote.status === 'submitted' && quoteIsStale(quote.createdAt, quote.validDays)) {
        materialMeta.append(makeElement(
          'p',
          'portal-status is-error',
          quote.validDays
            ? `This quote has passed its ${quote.validDays}-day validity. Ask for a fresh price before you accept.`
            : 'This quote is more than 7 days old. Ask for a fresh price before you accept.',
        ));
      }
      card.append(materialMeta);
    }
    if (trimmedText(quote.note)) {
      const noteBlock = makeElement('div', 'quote-card-note-block');
      noteBlock.append(makeElement('p', 'quote-breakdown-label', 'Note from them'));
      noteBlock.append(makeElement('p', 'quote-card-note', trimmedText(quote.note)));
      card.append(noteBlock);
    }
    options.afterCard?.(card, quote);
    listWrap.append(card);
  });
  container.append(listWrap);
}

function appendProjectDeal(projectCard, review, hosts = null) {
  if (['archived', 'cancelled'].includes(review.status)) return;
  const section = makeElement('section', 'project-deal');
  const payments = makeElement('div', 'deal-section-payments');
  const quotes = makeElement('div', 'deal-section-quotes');
  const progressHost = makeElement('div', 'deal-section-progress');
  payments.append(makeElement('h5', '', 'Payments'));
  if (['residential', 'commercial'].includes(review.projectType) && review.protectionMode === 'protected') {
    const permit = makeElement('div', 'deal-block deal-callout');
    permit.append(makeElement('h6', '', 'County approval'));
    permit.append(makeElement('p', 'record-meta', review.permitReference
      ? `Saved reference: ${review.permitReference}. You still handle the county application yourself.`
      : 'Add your county approval reference before stage payments can continue. JengaLink does not submit the application.'));
    if (!review.permitReference && !['completed', 'archived', 'cancelled'].includes(review.status)) {
      const permitForm = makeElement('form', 'portal-form deal-form');
      const reference = document.createElement('input');
      reference.maxLength = 80;
      reference.required = true;
      reference.placeholder = 'County approval reference';
      reference.setAttribute('aria-label', 'County approval reference');
      const savePermit = makeElement('button', 'btn btn-primary', 'Save county approval reference');
      savePermit.type = 'submit';
      permitForm.append(reference, savePermit);
      permitForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        savePermit.disabled = true;
        try {
          await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/permit`, {
            method: 'POST',
            headers: review.token ? { 'X-Client-Token': review.token } : {},
            body: JSON.stringify({ reference: reference.value }),
          });
          await refreshClientReviewsAfterAction();
        } catch (error) {
          savePermit.disabled = false;
          permitForm.append(makeElement('p', 'portal-status is-error', error.message));
        }
      });
      permit.append(permitForm);
      window.JengaLinkI18n?.translateElement(permitForm);
    }
    payments.append(permit);
  }
  const modeCard = makeElement('div', 'deal-block deal-callout');
  modeCard.append(makeElement(
    'p',
    'client-mode-badge',
    review.protectionMode === 'protected' ? 'Mode: Protected stage payments' : 'Mode: Quick repair',
  ));
  modeCard.append(makeElement(
    'p',
    'record-meta',
    review.protectionMode === 'protected'
      ? 'Pay only after the professional marks a stage ready, you accept a labour quote, and you record the M-Pesa reference. Money already sent cannot be refunded here.'
      : 'Keep this as a conversation. Switch to protected payments when you want stage-by-stage control.',
  ));
  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    const modeActions = makeElement('div', 'record-actions');
    [['quick', 'Switch to quick repair'], ['protected', 'Switch to protected payments']].forEach(([mode, label]) => {
      if (review.protectionMode === mode) return;
      const button = makeElement('button', 'btn btn-secondary', label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/protection`, {
            method: 'POST',
            headers: review.token ? { 'X-Client-Token': review.token } : {},
            body: JSON.stringify({ mode }),
          });
          await refreshClientReviewsAfterAction();
        } catch (error) {
          button.disabled = false;
          modeActions.append(makeElement('p', 'portal-status is-error', error.message));
        }
      });
      modeActions.append(button);
    });
    modeCard.append(modeActions);
  }
  payments.append(modeCard);

  const milestones = makeElement('div', 'deal-block');
  milestones.append(makeElement('h6', '', 'Payment stages'));
  milestones.append(makeElement('p', 'record-meta', 'Each stage is saved first. Pay only when the work for that stage is ready.'));
  (review.milestones || []).forEach((milestone) => {
    const row = makeElement('article', 'deal-milestone');
    const head = makeElement('div', 'deal-milestone-head');
    const titleText = normalizeMilestoneTitle(milestone.title);
    head.append(makeElement('strong', '', `${milestone.kind === 'retention' ? 'Retention · ' : ''}${titleText}`));
    head.append(makeElement('span', 'deal-milestone-amount', formatKes(milestone.amountKsh)));
    row.append(head);
    const recordedAt = milestoneRecordedAt(milestone.createdAt || milestone.updatedAt);
    row.append(makeElement('p', 'client-status-line', [
      recordedAt ? `Recorded ${recordedAt}` : '',
      milestoneStatusLabel(milestone.status),
    ].filter(Boolean).join(' · ')));
    const paymentRefDisplay = displayPaymentReference(milestone.paymentReference);
    const nextStep = milestone.status === 'held' && milestone.readyForPayment
      ? 'Next: approve and record payment'
      : milestone.status === 'held' && !milestone.readyForPayment
        ? 'Next: wait for the professional to mark this ready. Do not pay yet.'
        : review.protectionMode === 'protected' && milestone.status === 'held' && !(review.labourQuotes || []).some((quote) => quote.status === 'accepted')
          ? 'Next: accept a labour quote before paying'
          : paymentRefDisplay
            ? `Payment reference ${paymentRefDisplay}`
            : '';
    if (nextStep) row.append(makeElement('p', 'record-meta', nextStep));
    if (milestone.receiptConfirmed) row.append(makeElement('p', 'record-meta', 'Professional confirmed receipt'));
    if (milestone.paidDisputeNote) row.append(makeElement('p', 'portal-status is-error', milestone.paidDisputeNote));
    if (milestone.note) row.append(makeElement('p', 'deal-milestone-note', milestone.note));
    const actions = makeElement('div', 'record-actions');
    const buttons = {
      planned: [['hold', 'Save stage']],
      held: [
        ...(milestone.readyForPayment && (review.protectionMode !== 'protected' || (review.labourQuotes || []).some((quote) => quote.status === 'accepted'))
          ? [['release', 'Record payment']]
          : []),
        ['dispute', 'Report a problem'],
      ],
      disputed: [['hold', 'Mark dispute resolved']],
      released: milestone.paidDisputeNote ? [] : [['record-problem', 'Record poor work']],
    }[milestone.status] || [];
    buttons.forEach(([action, label]) => {
      const quietAction = action === 'dispute' || action === 'record-problem';
      const button = makeElement('button', quietAction ? 'btn btn-ghost deal-problem-btn' : 'btn btn-primary', label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        if (action === 'hold') {
          button.disabled = true;
          try {
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/milestones/${encodeURIComponent(milestone.id)}`, {
              method: 'POST',
              headers: review.token ? { 'X-Client-Token': review.token } : {},
              body: JSON.stringify({ action, note: milestone.note }),
            });
            await refreshClientReviewsAfterAction();
          } catch (error) {
            button.disabled = false;
            row.append(makeElement('p', 'portal-status is-error', error.message));
          }
          return;
        }
        askInline(row, {
          label: action === 'release' ? 'M-Pesa confirmation code' : 'What is unfinished?',
          placeholder: action === 'release' ? 'e.g. QKR7H2K1L3' : 'Describe the problem',
          submitLabel: action === 'record-problem'
            ? 'Record the problem'
            : (action === 'dispute'
              ? 'Record dispute'
              : (review.protectionMode === 'protected' ? 'Record payment after inspection' : 'Approve and record payment')),
          confirmLabel: action === 'release' && review.protectionMode === 'protected'
            ? 'I inspected this stage at the site. I am paying only after that check, not as a deposit.'
            : (action === 'dispute'
              ? 'I understand JengaLink cannot refund money already sent. This only blocks this unpaid stage.'
              : ''),
          onSubmit: async (value, inspected) => {
            const paymentReference = action === 'release' ? normalizePaymentReference(value) : '';
            if (action === 'release' && !/^[A-Z0-9]{6,32}$/.test(paymentReference)) {
              throw new Error('Enter the M-Pesa confirmation code (6–32 letters or numbers), for example QKR7H2K1L3.');
            }
            await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/milestones/${encodeURIComponent(milestone.id)}`, {
              method: 'POST',
              headers: review.token ? { 'X-Client-Token': review.token } : {},
              body: JSON.stringify({
                action,
                note: action === 'dispute' || action === 'record-problem' ? value : milestone.note,
                paymentReference,
                inspected: action === 'release' && review.protectionMode === 'protected' ? inspected : false,
              }),
            });
            await refreshClientReviewsAfterAction();
          },
        });
      });
      actions.append(button);
    });
    if (actions.childElementCount) row.append(actions);
    milestones.append(row);
  });
  if (!['completed'].includes(review.status)) {
    const form = makeElement('form', 'portal-form deal-form milestone-add-form');
    const kind = document.createElement('select');
    kind.name = 'kind';
    kind.add(new Option('Work stage', 'stage'));
    kind.add(new Option('Retention until defects are done', 'retention'));
    const kindField = makeElement('label', 'deal-field', 'Stage type');
    kindField.append(kind);
    kindField.append(makeElement(
      'small',
      'field-hint',
      'Choose a normal work stage for progress payments, or retention held until defects are finished.',
    ));
    const title = document.createElement('input');
    title.name = 'title';
    title.maxLength = 120;
    title.required = true;
    title.placeholder = 'e.g. Foundation';
    const titleField = makeElement('label', 'deal-field', 'Milestone name');
    titleField.append(title);
    titleField.append(makeElement(
      'small',
      'field-hint',
      'Short label on the payment list. For retention, use a clear name such as Ceiling.',
    ));
    const amount = document.createElement('input');
    amount.name = 'amountKsh';
    amount.type = 'number';
    amount.min = '1';
    amount.step = '1';
    amount.required = true;
    amount.placeholder = 'Whole shillings only';
    const amountField = makeElement('label', 'deal-field', 'Amount in KES');
    amountField.append(amount);
    amountField.append(makeElement(
      'small',
      'field-hint',
      'Enter the amount for this payment stage in whole Kenyan shillings.',
    ));
    const save = makeElement('button', 'btn btn-secondary', 'Add milestone');
    save.type = 'submit';
    form.append(kindField, titleField, amountField, save);
    window.JengaLinkI18n?.translateElement(form);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      save.disabled = true;
      form.querySelectorAll('.portal-status.is-error').forEach((node) => node.remove());
      try {
        const amountValue = Number(amount.value);
        if (!Number.isSafeInteger(amountValue) || amountValue < 1) {
          throw new Error('Enter a positive whole amount in Kenyan shillings.');
        }
        await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/milestones`, {
          method: 'POST',
          headers: review.token ? { 'X-Client-Token': review.token } : {},
          body: JSON.stringify({
            title: normalizeMilestoneTitle(title.value),
            amountKsh: amountValue,
            kind: kind.value,
          }),
        });
        await refreshClientReviewsAfterAction();
      } catch (error) {
        save.disabled = false;
        form.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    milestones.append(form);
  }
  payments.append(milestones);

  const changeOrders = review.changeOrders || [];
  const pendingChanges = changeOrders.filter((order) => order.status === 'submitted');
  if (pendingChanges.length || changeOrders.length) {
    const changes = makeElement('div', 'deal-block client-change-orders');
    changes.append(makeElement('h6', '', 'Changes to the agreed work'));
    changes.append(makeElement(
      'p',
      'record-meta',
      pendingChanges.length
        ? 'Your professional proposed extra work. Accept or reject each request below.'
        : 'Past change requests for this project.',
    ));
    changeOrders.forEach((order) => {
      const row = makeElement(
        'article',
        order.status === 'submitted' ? 'deal-quote client-change-request is-pending' : 'deal-quote client-change-request',
      );
      row.append(makeElement('strong', '', `${order.professionalName}: ${order.title}`));
      row.append(makeElement('p', 'record-meta', `${formatKes(order.amountKsh)} · ${order.status === 'submitted' ? 'Waiting for your decision' : order.status}`));
      row.append(makeElement('p', 'record-meta', order.reason));
      if (order.status === 'submitted') {
        const actions = makeElement('div', 'client-change-actions');
        [['accept', 'Accept change'], ['reject', 'Reject change']].forEach(([decision, label]) => {
          const button = makeElement(
            'button',
            decision === 'accept' ? 'btn btn-primary client-change-btn' : 'btn btn-secondary client-change-btn',
            label,
          );
          button.type = 'button';
          button.addEventListener('click', async () => {
            actions.querySelectorAll('button').forEach((item) => {
              item.disabled = true;
            });
            try {
              await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/change-orders/${encodeURIComponent(order.id)}/decision`, {
                method: 'POST',
                headers: review.token ? { 'X-Client-Token': review.token } : {},
                body: JSON.stringify({ decision }),
              });
              await refreshClientReviewsAfterAction();
            } catch (error) {
              actions.querySelectorAll('button').forEach((item) => {
                item.disabled = false;
              });
              row.append(makeElement('p', 'portal-status is-error', error.message));
            }
          });
          actions.append(button);
        });
        row.append(actions);
      }
      changes.append(row);
    });
    quotes.append(changes);
    window.JengaLinkI18n?.translateElement(changes);
  }

  const labour = makeElement('div', 'deal-block');
  labour.append(makeElement('h6', '', 'Labour quotes'));
  labour.append(makeElement(
    'p',
    'record-meta',
    'These are labour-only prices for work. Materials are quoted separately by suppliers.',
  ));
  const acceptedLabourQuote = (review.labourQuotes || []).find((quote) => quote.status === 'accepted');
  const actionableLabourQuotes = (review.labourQuotes || []).filter((quote) => (
    ['submitted', 'revision-requested'].includes(quote.status)
  ));
  if (acceptedLabourQuote) {
    labour.append(makeElement(
      'p',
      'portal-status is-good',
      `Accepted ${acceptedLabourQuote.professionalName}'s labour quote (${formatKes(acceptedLabourQuote.totalKsh)})${Number.isInteger(acceptedLabourQuote.revision) ? ` · Rev ${acceptedLabourQuote.revision}` : ''}.`,
    ));
  } else if (actionableLabourQuotes.length) {
    labour.append(makeElement(
      'p',
      'record-meta',
      'Accept one labour quote, request a revision, or reject quotes you do not want.',
    ));
  }
  appendQuoteList(labour, review.labourQuotes, 'labour', {
    afterCard: (card, quote) => {
      if (quote.status === 'accepted') {
        card.append(makeElement('div', 'quote-accepted-badge', '✓ Accepted'));
        return;
      }
      if (!['submitted', 'revision-requested'].includes(quote.status)) return;
      const who = quote.professionalName && quote.professionalName !== 'Assigned provider'
        ? quote.professionalName
        : 'this professional';
      const actions = makeElement('div', 'client-quote-actions');
      const setBusy = (busy) => {
        actions.querySelectorAll('button').forEach((item) => {
          item.disabled = busy;
        });
      };
      const decide = async (decision, extra = {}) => {
        setBusy(true);
        try {
          await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/quotes/${encodeURIComponent(quote.id)}/decision`, {
          method: 'POST',
          headers: review.token ? { 'X-Client-Token': review.token } : {},
            body: JSON.stringify({ decision, ...extra }),
        });
          await refreshClientReviewsAfterAction();
      } catch (error) {
          setBusy(false);
          card.append(makeElement('p', 'portal-status is-error', error.message));
        }
      };
      const accept = makeElement('button', 'btn btn-primary client-quote-btn client-quote-accept', `Accept ${who}'s quote`);
      accept.type = 'button';
      accept.dataset.quoteId = quote.id;
      accept.addEventListener('click', async () => {
        const confirmed = await confirmLabourQuoteAccept(acceptedLabourQuote, quote);
        if (!confirmed) return;
        await decide('accept');
      });
      const revise = makeElement('button', 'btn btn-secondary client-quote-btn client-quote-revise', 'Request revision');
      revise.type = 'button';
      revise.dataset.quoteId = quote.id;
      revise.addEventListener('click', async () => {
        const note = await promptLabourQuoteRevision();
        if (!note) return;
        await decide('revise', { note });
      });
      const reject = makeElement('button', 'btn btn-secondary client-quote-btn client-quote-reject', 'Reject quote');
      reject.type = 'button';
      reject.dataset.quoteId = quote.id;
      reject.addEventListener('click', async () => {
        const reason = await promptLabourQuoteReject();
        if (!reason) return;
        await decide('reject', { reason });
      });
      actions.append(accept, revise, reject);
      card.append(actions);
    },
  });
  quotes.append(labour);

  const materials = makeElement('div', 'deal-block');
  materials.append(makeElement('h6', '', 'Material quotes'));
  materials.append(makeElement('p', 'record-meta', 'Pay only after you count the goods at the site.'));
  appendQuoteList(materials, review.materialQuotes, 'material');
  (review.materialQuotes || []).filter((quote) => quote.status === 'submitted'
    || (quote.status === 'stock-check' && !stockCheckIsFresh(quote.stockCheckRequestedAt))).forEach((quote) => {
    if (quoteIsStale(quote.createdAt, quote.validDays)) return;
    if (quote.deliveryFeeStated === false) {
      materials.append(makeElement('p', 'portal-status is-error', 'Ask the supplier for a new quote that includes delivery and offloading. Use 0 if you will collect the goods.'));
      return;
    }
    const acceptForm = makeElement('form', 'portal-form deal-form material-stock-ask');
    acceptForm.append(makeElement(
      'p',
      'record-meta',
      'One tap asks the supplier to confirm stock. The quote stays unaccepted until they answer.',
    ));
    const accept = makeElement('button', 'btn btn-primary', `Ask ${quote.supplierName} to confirm stock`);
    accept.type = 'submit';
    acceptForm.append(accept);
    acceptForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      accept.disabled = true;
      try {
        await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/material-quotes/${encodeURIComponent(quote.id)}/accept`, {
          method: 'POST',
          headers: review.token ? { 'X-Client-Token': review.token } : {},
          body: JSON.stringify({ stockChecked: true }),
        });
        await refreshClientReviewsAfterAction();
      } catch (error) {
        accept.disabled = false;
        materials.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    materials.append(acceptForm);
    window.JengaLinkI18n?.translateElement(acceptForm);
  });
  (review.materialQuotes || []).filter((quote) => quote.status === 'stock-check' && stockCheckIsFresh(quote.stockCheckRequestedAt)).forEach((quote) => {
    materials.append(makeElement('p', 'record-meta', `Waiting for ${quote.supplierName} to confirm these goods are still in stock. The quote is not accepted yet.`));
  });
  quotes.append(materials);

  const acceptedLabour = (review.labourQuotes || []).find((quote) => quote.status === 'accepted');
  const acceptedMaterial = (review.materialQuotes || []).find((quote) => quote.status === 'accepted');
  const changeTotal = changeOrders
    .filter((order) => order.status === 'accepted')
    .reduce((sum, order) => sum + order.amountKsh, 0);
  const committed = (acceptedLabour?.totalKsh || 0) + (acceptedMaterial?.totalKsh || 0) + changeTotal;
  if (review.budgetKsh && committed > review.budgetKsh) {
    quotes.append(makeElement(
      'p',
      'portal-status is-error',
      `Accepted prices are ${formatKes(committed)}, which is above your ${formatKes(review.budgetKsh)} budget.`,
    ));
  }
  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    appendClearQuotesControl(quotes, review);
  }

  (review.materialQuotes || []).filter((quote) => quote.status === 'accepted' && quote.deliveryStatus === 'delivered' && !quote.clientReceipt).forEach((quote) => {
    const actions = makeElement('div', 'record-actions');
    [['received', 'I counted the delivery and it matches the quote'], ['problem', 'Do not pay. The delivery has a problem.']].forEach(([action, label]) => {
      const button = makeElement('button', action === 'received' ? 'btn btn-primary' : 'btn btn-secondary', label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        const sendReceipt = async (note) => {
          await api(`/api/client/requests/${encodeURIComponent(review.requestId)}/material-quotes/${encodeURIComponent(quote.id)}/receipt`, {
            method: 'POST',
            headers: review.token ? { 'X-Client-Token': review.token } : {},
            body: JSON.stringify({ action, note }),
          });
          await refreshClientReviewsAfterAction();
        };
        if (action === 'received') {
          button.disabled = true;
          try {
            await sendReceipt('');
          } catch (error) {
            button.disabled = false;
            actions.append(makeElement('p', 'portal-status is-error', error.message));
          }
          return;
        }
        askInline(actions, {
          label: 'What was missing or damaged?',
          placeholder: 'Describe the delivery problem',
          submitLabel: 'Report problem',
          onSubmit: sendReceipt,
        });
      });
      actions.append(button);
    });
    quotes.append(actions);
  });

  const progress = makeElement('div', 'deal-block site-progress-panel');
  progress.append(makeElement('h6', '', 'Site notes'));
  progress.append(makeElement(
    'p',
    'record-meta',
    'Record what happened on site. Attach photos, videos, or PDFs when you need visual proof.',
  ));

  const headers = review.token ? { 'X-Client-Token': review.token } : {};
  const allNotes = [...(review.progressNotes || [])].sort((a, b) => (
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  ));
  const visibleNotes = allNotes.filter((entry) => {
    if (!progressShowArchived && entry.archived) return false;
    if (progressCategoryFilter !== 'all' && entry.category !== progressCategoryFilter) return false;
    return true;
  });

  const filterRow = makeElement('div', 'progress-filter-row');
  const filterAll = makeElement(
    'button',
    progressCategoryFilter === 'all' ? 'btn btn-secondary progress-filter-chip is-active' : 'btn btn-ghost progress-filter-chip',
    'All notes',
  );
  filterAll.type = 'button';
  filterAll.addEventListener('click', () => {
    progressCategoryFilter = 'all';
    refreshClientReviewsAfterAction();
  });
  filterRow.append(filterAll);
  PROGRESS_CATEGORIES.forEach(({ id, label }) => {
    const chip = makeElement(
      'button',
      progressCategoryFilter === id ? 'btn btn-secondary progress-filter-chip is-active' : 'btn btn-ghost progress-filter-chip',
      label,
    );
    chip.type = 'button';
    chip.addEventListener('click', () => {
      progressCategoryFilter = id;
      refreshClientReviewsAfterAction();
    });
    filterRow.append(chip);
  });
  const archiveToggle = makeElement(
    'button',
    progressShowArchived ? 'btn btn-secondary progress-filter-chip is-active' : 'btn btn-ghost progress-filter-chip',
    progressShowArchived ? 'Hide archived' : 'Show archived',
  );
  archiveToggle.type = 'button';
  archiveToggle.addEventListener('click', () => {
    progressShowArchived = !progressShowArchived;
    refreshClientReviewsAfterAction();
  });
  filterRow.append(archiveToggle);
  progress.append(filterRow);

  const notesList = makeElement('div', 'progress-notes-list');
  if (!visibleNotes.length) {
    notesList.append(makeElement(
      'p',
      'record-meta',
      allNotes.length
        ? 'No notes match this filter.'
        : 'No site notes yet. Add the first update below.',
    ));
  }
  visibleNotes.forEach((entry) => {
    const noteCard = makeElement(
      'article',
      entry.archived ? 'client-progress-note is-archived' : 'client-progress-note',
    );
    const head = makeElement('div', 'progress-note-head');
    head.append(makeElement('strong', '', `${entry.authorName} · ${entry.authorRole}`));
    head.append(makeElement('span', 'progress-category-tag', progressCategoryLabel(entry.category)));
    noteCard.append(head);
    const stamped = milestoneRecordedAt(entry.createdAt);
    const edited = entry.updatedAt && entry.updatedAt !== entry.createdAt
      ? milestoneRecordedAt(entry.updatedAt)
      : '';
    noteCard.append(makeElement(
      'p',
      'record-meta progress-note-time',
      [
        stamped ? `Recorded ${stamped}` : '',
        edited ? `Updated ${edited}` : '',
        entry.archived ? 'Archived' : '',
      ].filter(Boolean).join(' · '),
    ));
    noteCard.append(makeElement('p', 'progress-note-body', entry.note));
    const mediaItems = Array.isArray(entry.media) ? entry.media : [];
    if (mediaItems.length) {
      const mediaWrap = makeElement('div', 'progress-note-media');
      mediaItems.forEach((item) => {
        if (item.kind === 'video') {
          const video = document.createElement('video');
          video.className = 'progress-note-video';
          video.controls = true;
          video.preload = 'metadata';
          video.playsInline = true;
          video.src = item.url;
          video.setAttribute('aria-label', item.originalName || 'Site video');
          mediaWrap.append(video);
        } else if (item.kind === 'document') {
          const link = makeElement('a', 'progress-note-doc', item.originalName || 'Document');
          link.href = item.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          mediaWrap.append(link);
        } else {
          const image = document.createElement('img');
          image.className = 'progress-note-image';
          image.src = item.url;
          image.alt = item.originalName || 'Site photo';
          image.loading = 'lazy';
          mediaWrap.append(image);
        }
      });
      noteCard.append(mediaWrap);
    }
    if (entry.mine && !['completed', 'archived', 'cancelled'].includes(review.status)) {
      const actions = makeElement('div', 'record-actions progress-note-actions');
      if (!entry.archived) {
        const editBtn = makeElement('button', 'btn btn-ghost deal-problem-btn', 'Edit note');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => {
          const editForm = makeElement('form', 'portal-form deal-form progress-edit-form');
          const editCategory = document.createElement('select');
          editCategory.name = 'category';
          PROGRESS_CATEGORIES.forEach(({ id, label }) => {
            editCategory.add(new Option(label, id, false, id === entry.category));
          });
          const editCategoryField = makeElement('label', 'deal-field', 'Category');
          editCategoryField.append(editCategory);
          const editNote = document.createElement('textarea');
          editNote.rows = 3;
          editNote.maxLength = PROGRESS_NOTE_MAX_CHARS;
          editNote.required = true;
          editNote.value = entry.note;
          const editNoteField = makeElement('label', 'deal-field', 'Site update');
          editNoteField.append(editNote);
          const saveEdit = makeElement('button', 'btn btn-secondary', 'Save changes');
          saveEdit.type = 'submit';
          const cancelEdit = makeElement('button', 'btn btn-ghost', 'Cancel');
          cancelEdit.type = 'button';
          cancelEdit.addEventListener('click', () => editForm.remove());
          editForm.append(editCategoryField, editNoteField, saveEdit, cancelEdit);
          editForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            saveEdit.disabled = true;
            editForm.querySelectorAll('.portal-status').forEach((el) => el.remove());
            try {
              const validated = validateProgressNoteText(editNote.value);
              if (validated.error) throw new Error(validated.error);
              await api(`/api/projects/${encodeURIComponent(review.requestId)}/progress/${encodeURIComponent(entry.id)}`, {
                method: 'PATCH',
                headers,
                body: JSON.stringify({ note: validated.value, category: editCategory.value }),
              });
              await refreshClientReviewsAfterAction();
            } catch (error) {
              saveEdit.disabled = false;
              editForm.append(makeElement('p', 'portal-status is-error', error.message));
            }
          });
          noteCard.append(editForm);
          window.JengaLinkI18n?.translateElement(editForm);
          editNote.focus();
        });
        actions.append(editBtn);
        const archiveBtn = makeElement('button', 'btn btn-ghost deal-problem-btn', 'Archive');
        archiveBtn.type = 'button';
        archiveBtn.addEventListener('click', async () => {
          const confirmed = await askSweetConfirm({
            title: 'Archive this site note?',
            text: 'Archived notes stay on the project but are hidden from the main timeline.',
            confirmText: 'Yes, archive',
            cancelText: 'Keep visible',
          });
          if (!confirmed) return;
          archiveBtn.disabled = true;
          try {
            await api(`/api/projects/${encodeURIComponent(review.requestId)}/progress/${encodeURIComponent(entry.id)}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ archived: true }),
            });
            await refreshClientReviewsAfterAction();
          } catch (error) {
            archiveBtn.disabled = false;
            noteCard.append(makeElement('p', 'portal-status is-error', error.message));
          }
        });
        actions.append(archiveBtn);
      } else {
        const restoreBtn = makeElement('button', 'btn btn-ghost deal-problem-btn', 'Restore');
        restoreBtn.type = 'button';
        restoreBtn.addEventListener('click', async () => {
          restoreBtn.disabled = true;
          try {
            await api(`/api/projects/${encodeURIComponent(review.requestId)}/progress/${encodeURIComponent(entry.id)}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ archived: false }),
            });
            await refreshClientReviewsAfterAction();
          } catch (error) {
            restoreBtn.disabled = false;
            noteCard.append(makeElement('p', 'portal-status is-error', error.message));
          }
        });
        actions.append(restoreBtn);
      }
      const deleteBtn = makeElement('button', 'btn btn-ghost deal-problem-btn', 'Delete');
      deleteBtn.type = 'button';
      deleteBtn.addEventListener('click', async () => {
        const confirmed = await askSweetConfirm({
          title: 'Delete this site note?',
          text: 'This permanently removes the note and any attached files.',
          confirmText: 'Yes, delete note',
          cancelText: 'Keep note',
          danger: true,
        });
        if (!confirmed) return;
        deleteBtn.disabled = true;
        try {
          await api(`/api/projects/${encodeURIComponent(review.requestId)}/progress/${encodeURIComponent(entry.id)}`, {
            method: 'DELETE',
            headers,
          });
          await refreshClientReviewsAfterAction();
        } catch (error) {
          deleteBtn.disabled = false;
          noteCard.append(makeElement('p', 'portal-status is-error', error.message));
        }
      });
      actions.append(deleteBtn);
      noteCard.append(actions);
    }
    notesList.append(noteCard);
  });
  progress.append(notesList);

  if (!['completed', 'archived', 'cancelled'].includes(review.status)) {
    const progressForm = makeElement('form', 'portal-form deal-form progress-add-form');
    const category = document.createElement('select');
    category.name = 'category';
    PROGRESS_CATEGORIES.forEach(({ id, label }) => {
      category.add(new Option(label, id));
    });
    const categoryField = makeElement('label', 'deal-field', 'Category');
    categoryField.append(category);
    categoryField.append(makeElement(
      'small',
      'field-hint',
      'Tag the update so the timeline can be filtered later.',
    ));
    const progressNote = document.createElement('textarea');
    progressNote.name = 'note';
  progressNote.required = true;
    progressNote.rows = 3;
    progressNote.maxLength = PROGRESS_NOTE_MAX_CHARS;
  progressNote.placeholder = 'What happened on site today';
    const noteField = makeElement('label', 'deal-field', 'Site update');
    noteField.append(progressNote);
    noteField.append(makeElement(
      'small',
      'field-hint',
      'Describe the work, delay, delivery, or inspection. Attach files if you need visual proof.',
    ));
    let pendingFiles = [];
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf';
    fileInput.multiple = true;
    fileInput.hidden = true;
    const attachBtn = makeElement('button', 'btn btn-ghost', 'Attach photo, video, or PDF');
    attachBtn.type = 'button';
    const attachHint = makeElement(
      'small',
      'field-hint',
      `Optional. Up to ${MAX_PROGRESS_ATTACHMENTS} files. Photos 8 MB, videos 50 MB, PDFs 5 MB.`,
    );
    const attachList = makeElement('div', 'progress-attach-list');
    const syncAttachList = () => {
      attachList.replaceChildren();
      pendingFiles.forEach((file, index) => {
        const chip = makeElement('div', 'progress-attach-chip');
        chip.append(makeElement('span', '', file.name));
        const remove = makeElement('button', 'btn btn-ghost', 'Remove');
        remove.type = 'button';
        remove.addEventListener('click', () => {
          pendingFiles = pendingFiles.filter((_, itemIndex) => itemIndex !== index);
          syncAttachList();
        });
        chip.append(remove);
        attachList.append(chip);
      });
    };
    attachBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const next = [...pendingFiles];
      for (const file of [...fileInput.files || []]) {
        if (next.length >= MAX_PROGRESS_ATTACHMENTS) break;
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        const isPdf = file.type === 'application/pdf';
        if (!isImage && !isVideo && !isPdf) continue;
        const maxBytes = isVideo ? 50 * 1024 * 1024 : isPdf ? 5 * 1024 * 1024 : 8 * 1024 * 1024;
        if (file.size > maxBytes) continue;
        next.push(file);
      }
      pendingFiles = next;
      fileInput.value = '';
      syncAttachList();
    });
    const attachField = makeElement('div', 'deal-field progress-attach-field');
    attachField.append(attachBtn, fileInput, attachHint, attachList);
  const progressSave = makeElement('button', 'btn btn-secondary', 'Add progress note');
  progressSave.type = 'submit';
    progressForm.append(categoryField, noteField, attachField, progressSave);
  window.JengaLinkI18n?.translateElement(progressForm);
  progressForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    progressSave.disabled = true;
      attachBtn.disabled = true;
      progressForm.querySelectorAll('.portal-status').forEach((el) => el.remove());
    try {
        const validated = validateProgressNoteText(progressNote.value);
        if (validated.error) throw new Error(validated.error);
        const created = await api(`/api/projects/${encodeURIComponent(review.requestId)}/progress`, {
        method: 'POST',
          headers,
          body: JSON.stringify({ note: validated.value, category: category.value }),
        });
        const noteId = created?.progress?.id;
        for (const file of pendingFiles) {
          if (!noteId) break;
          await uploadMedia(
            `/api/projects/${encodeURIComponent(review.requestId)}/progress/${encodeURIComponent(noteId)}/media`,
            file,
            headers,
          );
        }
        pendingFiles = [];
        await refreshClientReviewsAfterAction();
    } catch (error) {
      progressSave.disabled = false;
        attachBtn.disabled = false;
      progressForm.append(makeElement('p', 'portal-status is-error', error.message));
    }
  });
  progress.append(progressForm);
  }
  progressHost.append(progress);
  if (hosts?.payments || hosts?.quotes || hosts?.progress) {
    hosts.payments?.replaceChildren(payments);
    hosts.quotes?.replaceChildren(quotes);
    hosts.progress?.replaceChildren(progressHost);
    return;
  }
  section.append(payments, quotes, progressHost);
  projectCard.append(section);
}

function focusProfessionalRequestActions(requestId, selector = '.pro-project-actions') {
  const activePanel = document.querySelector('#professional-dashboard.pro-app .pro-panel:not([hidden])');
  if (activePanel?.dataset.proPanel) showProAppPanel(activePanel.dataset.proPanel);
  const cards = [...document.querySelectorAll(`[data-request-id="${CSS.escape(requestId)}"]`)];
  const card = cards.find((item) => activePanel?.contains(item)) || cards[0];
  const target = card?.querySelector(selector) || card;
  target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function refreshProfessionalRequestStay(requestId, selector) {
  await refreshAfterAction(() => renderProfessionalWorkspace(signedInUser));
  // Run after refreshAfterAction's scroll restore so we stay on this project card.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => focusProfessionalRequestActions(requestId, selector));
  });
}

function appendLabourQuoteForm(card, projectRequest) {
  if (projectRequest.response !== 'accepted' || ['completed', 'archived', 'cancelled'].includes(projectRequest.status)) return;
  const details = makeElement('details', 'deal-composer');
  details.append(makeElement('summary', '', 'Send an itemized labour quote'));
  const form = makeElement('form', 'portal-form deal-form');
  form.append(makeElement('h5', '', 'Labour quote (work only)'));
  form.append(makeElement(
    'p',
    'record-meta',
    'Price the labour and work stages only. Materials stay on supplier quotes. Sending a new quote supersedes your older open drafts.',
  ));
  const editor = quoteLineEditor('labour');
  const note = document.createElement('textarea');
  note.name = 'note';
  note.maxLength = 500;
  note.required = true;
  note.rows = 3;
  note.placeholder = 'Describe what this labour price includes';
  note.setAttribute('aria-label', 'What this labour price includes');
  const noteLabel = makeElement('label', 'full-width', 'Note for the client');
  noteLabel.append(note);
  const save = makeElement('button', 'btn btn-primary', 'Send labour quote');
  save.type = 'submit';
  form.append(editor.wrap, editor.addButton, noteLabel, save);
  window.JengaLinkI18n?.translateElement(form);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    form.querySelectorAll('.portal-status').forEach((el) => el.remove());
    const lines = Array.from(form.querySelectorAll('.quote-line-row'), (row) => ({
      description: row.querySelector('[name="description"]').value.trim(),
      amountKsh: Number(row.querySelector('[name="amountKsh"]').value),
    }));
    if (lines.some((line) => !line.description)) {
      form.append(makeElement(
        'p',
        'portal-status is-error',
        'Each work item needs a description so the client can review the scope.',
      ));
      return;
    }
    if (!note.value.trim()) {
      form.append(makeElement(
        'p',
        'portal-status is-error',
        'Add a short note explaining what this labour quote covers.',
      ));
      return;
    }
    save.disabled = true;
    try {
      await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/quotes`, {
        method: 'POST',
        body: JSON.stringify({ lines, note: note.value.trim() }),
      });
      await refreshProfessionalRequestStay(projectRequest.id);
    } catch (error) {
      save.disabled = false;
      form.append(makeElement('p', 'portal-status is-error', error.message));
    }
  });
  details.append(form);
  if (projectRequest.labourQuotes?.length) appendQuoteList(details, projectRequest.labourQuotes, 'labour');
  card.append(details);

  const actions = makeElement('div', 'pro-project-actions');
  const changeForm = makeElement('form', 'portal-form deal-form pro-change-form');
  changeForm.append(makeElement('h6', '', 'Propose a change'));
  changeForm.append(makeElement(
    'p',
    'record-meta',
    'Ask the client to approve extra work and cost without leaving this project. You can edit or withdraw a request until they answer.',
  ));
  const changeTitle = document.createElement('input');
  changeTitle.maxLength = 120;
  changeTitle.required = true;
  changeTitle.placeholder = 'e.g. Additional wiring for kitchen island';
  changeTitle.setAttribute('aria-label', 'Extra work title');
  const titleLabel = makeElement('label', '', 'What extra work is needed');
  titleLabel.append(changeTitle);
  const changeAmount = document.createElement('input');
  changeAmount.type = 'number';
  changeAmount.min = '1';
  changeAmount.step = '1';
  changeAmount.required = true;
  changeAmount.placeholder = 'e.g. 15000';
  changeAmount.setAttribute('aria-label', 'Extra amount in Kenyan shillings');
  const amountLabel = makeElement('label', '', 'Extra cost (KES)');
  amountLabel.append(changeAmount);
  const changeReason = document.createElement('textarea');
  changeReason.maxLength = 500;
  changeReason.required = true;
  changeReason.rows = 3;
  changeReason.placeholder = 'e.g. Client requested upgraded tile grade after the first quote was accepted';
  changeReason.setAttribute('aria-label', 'Why the work changed');
  const reasonLabel = makeElement('label', 'full-width', 'Why costs are changing');
  reasonLabel.append(changeReason);
  const changeSave = makeElement('button', 'btn btn-secondary', 'Propose a change');
  changeSave.type = 'submit';
  changeForm.append(titleLabel, amountLabel, reasonLabel, changeSave);
  window.JengaLinkI18n?.translateElement(changeForm);
  changeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    changeForm.querySelectorAll('.portal-status').forEach((el) => el.remove());
    const title = changeTitle.value.trim();
    const reason = changeReason.value.trim();
    changeSave.disabled = true;
    try {
      await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/change-orders`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          amountKsh: Number(changeAmount.value),
          reason,
        }),
      });
      await refreshProfessionalRequestStay(projectRequest.id, '.pro-change-form');
    } catch (error) {
      changeSave.disabled = false;
      changeForm.append(makeElement('p', 'portal-status is-error', error.message));
    }
  });
  actions.append(changeForm);

  const myChanges = (projectRequest.changeOrders || [])
    .slice()
    .sort((left, right) => Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0));
  if (myChanges.length) {
    const changeList = makeElement('div', 'pro-change-list');
    changeList.append(makeElement('h6', '', 'Your proposed changes'));
    myChanges.forEach((order) => {
      const row = makeElement('article', `pro-change-card deal-quote-${order.status}`);
      const head = makeElement('div', 'pro-change-card-head');
      head.append(makeElement('strong', '', order.title));
      head.append(makeElement(
        'span',
        `member-chip ${({
          submitted: 'is-warn',
          accepted: 'is-good',
          rejected: 'is-danger',
          withdrawn: 'is-muted',
        }[order.status] || 'is-muted')}`,
        ({
          submitted: '⏳ Waiting for client approval',
          accepted: 'Accepted',
          rejected: 'Rejected',
          withdrawn: 'Withdrawn',
        }[order.status] || order.status),
      ));
      row.append(head);
      row.append(makeElement('p', 'record-meta', `${formatKes(order.amountKsh)} · ${order.createdAt ? quoteDate(order.createdAt) : ''}`));
      row.append(makeElement('p', 'record-meta', order.reason));
      if (order.status === 'submitted') {
        const rowActions = makeElement('div', 'pro-change-card-actions');
        const edit = makeElement('button', 'btn btn-secondary', 'Edit change');
        edit.type = 'button';
        edit.addEventListener('click', () => {
          row.querySelector('.pro-change-edit-form')?.remove();
          const editForm = makeElement('form', 'portal-form deal-form pro-change-edit-form');
          const editTitle = document.createElement('input');
          editTitle.maxLength = 120;
          editTitle.required = true;
          editTitle.value = order.title;
          editTitle.placeholder = 'e.g. Additional wiring for kitchen island';
          const editAmount = document.createElement('input');
          editAmount.type = 'number';
          editAmount.min = '1';
          editAmount.step = '1';
          editAmount.required = true;
          editAmount.value = String(order.amountKsh);
          editAmount.placeholder = 'e.g. 15000';
          const editReason = document.createElement('textarea');
          editReason.maxLength = 500;
          editReason.required = true;
          editReason.rows = 3;
          editReason.value = order.reason;
          editReason.placeholder = 'e.g. Client requested upgraded tile grade after the first quote was accepted';
          const saveEdit = makeElement('button', 'btn btn-primary', 'Save changes');
          saveEdit.type = 'submit';
          const cancelEdit = makeElement('button', 'btn btn-secondary', 'Cancel');
          cancelEdit.type = 'button';
          cancelEdit.addEventListener('click', () => editForm.remove());
          editForm.append(editTitle, editAmount, editReason, saveEdit, cancelEdit);
          editForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            editForm.querySelectorAll('.portal-status').forEach((el) => el.remove());
            const title = editTitle.value.trim();
            const reason = editReason.value.trim();
            saveEdit.disabled = true;
            try {
              await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/change-orders/${encodeURIComponent(order.id)}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  title,
                  amountKsh: Number(editAmount.value),
                  reason,
                }),
              });
              await refreshProfessionalRequestStay(projectRequest.id, '.pro-change-list');
            } catch (error) {
              saveEdit.disabled = false;
              editForm.append(makeElement('p', 'portal-status is-error', error.message));
            }
          });
          row.append(editForm);
          window.JengaLinkI18n?.translateElement(editForm);
          editTitle.focus();
        });
        const withdraw = makeElement('button', 'btn btn-secondary', 'Withdraw change');
        withdraw.type = 'button';
        withdraw.addEventListener('click', async () => {
          const confirmed = await askSweetConfirm({
            title: 'Withdraw this proposed change?',
            text: 'The client will no longer see this request. You can propose a new one later.',
            confirmText: 'Yes, withdraw',
            cancelText: 'Keep request',
            danger: true,
          });
          if (!confirmed) return;
          withdraw.disabled = true;
          edit.disabled = true;
          try {
            await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/change-orders/${encodeURIComponent(order.id)}`, {
              method: 'PATCH',
              body: JSON.stringify({ action: 'withdraw' }),
            });
            await refreshProfessionalRequestStay(projectRequest.id, '.pro-change-list');
          } catch (error) {
            withdraw.disabled = false;
            edit.disabled = false;
            row.append(makeElement('p', 'portal-status is-error', error.message));
          }
        });
        rowActions.append(edit, withdraw);
        row.append(rowActions);
      }
      changeList.append(row);
    });
    actions.append(changeList);
    window.JengaLinkI18n?.translateElement(changeList);
  }

  const milestoneActions = makeElement('div', 'pro-milestone-actions');
  (projectRequest.milestones || []).filter((milestone) => milestone.status === 'held' && !milestone.readyForPayment).forEach((milestone) => {
    const ready = makeElement('button', 'btn btn-primary pro-milestone-btn', `Mark “${milestone.title}” ready for payment`);
    ready.type = 'button';
    ready.addEventListener('click', async () => {
      ready.disabled = true;
      try {
        await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/milestones/${encodeURIComponent(milestone.id)}/ready`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
        await refreshProfessionalRequestStay(projectRequest.id, '.pro-milestone-actions');
      } catch (error) {
        ready.disabled = false;
        milestoneActions.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    milestoneActions.append(ready);
  });
  (projectRequest.milestones || []).filter((milestone) => milestone.status === 'released' && !milestone.receiptConfirmed).forEach((milestone) => {
    const button = makeElement('button', 'btn btn-primary pro-milestone-btn', `Confirm I received ${formatKes(milestone.amountKsh)}`);
    button.type = 'button';
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}/milestones/${encodeURIComponent(milestone.id)}/receipt`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
        await refreshProfessionalRequestStay(projectRequest.id, '.pro-milestone-actions');
      } catch (error) {
        button.disabled = false;
        milestoneActions.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    milestoneActions.append(button);
  });
  if (milestoneActions.childElementCount) actions.append(milestoneActions);
  card.append(actions);
}

function appendMaterialQuoteForm(card, projectRequest) {
  if (projectRequest.response !== 'accepted' || ['archived', 'cancelled'].includes(projectRequest.status)) return;
  const details = makeElement('details', 'deal-composer');
  details.append(makeElement('summary', '', 'Build a material quote'));
  if (!['completed'].includes(projectRequest.status)) {
    const form = makeElement('form', 'portal-form deal-form material-quote-form');
    form.append(makeElement('h5', 'material-quote-builder-title', 'Material quote builder'));
    form.append(makeElement(
      'p',
      'record-meta',
      'Clients compare the total delivered cost (goods + delivery + offloading), not unit price alone.',
    ));

    const linesFieldset = makeElement('fieldset', 'material-quote-section');
    linesFieldset.append(makeElement('legend', '', 'Products'));
    linesFieldset.append(makeElement(
      'p',
      'record-meta',
      'Example: Cement 42.5N · 100 bags · Ksh 750 each · In stock',
    ));
    const editor = quoteLineEditor('material');
    linesFieldset.append(editor.wrap, editor.addButton);

    const logistics = makeElement('fieldset', 'material-quote-section material-quote-logistics');
    logistics.append(makeElement('legend', '', 'Delivery and costs'));
    const days = document.createElement('input');
    days.name = 'deliveryDays';
    days.type = 'number';
    days.min = '1';
    days.max = '365';
    days.step = '1';
    days.required = true;
    days.value = '3';
    days.setAttribute('aria-label', 'Estimated delivery lead time in days');
    const daysLabel = makeElement('label', '', 'Estimated delivery (days)');
    daysLabel.append(days);
    const etaHint = makeElement('p', 'record-meta material-quote-eta', '');
    const deliveryFee = document.createElement('input');
    deliveryFee.name = 'deliveryFeeKsh';
    deliveryFee.type = 'number';
    deliveryFee.min = '0';
    deliveryFee.step = '1';
    deliveryFee.required = true;
    deliveryFee.placeholder = '0';
    deliveryFee.setAttribute('aria-label', 'Delivery cost in Kenyan shillings');
    const deliveryLabel = makeElement('label', '', 'Delivery cost (KES)');
    deliveryLabel.append(deliveryFee);
    deliveryLabel.append(makeElement('small', '', 'Transport to site. Use 0 if the client collects.'));
    const offloadingFee = document.createElement('input');
    offloadingFee.name = 'offloadingFeeKsh';
    offloadingFee.type = 'number';
    offloadingFee.min = '0';
    offloadingFee.step = '1';
    offloadingFee.required = true;
    offloadingFee.placeholder = '0';
    offloadingFee.setAttribute('aria-label', 'Offloading cost in Kenyan shillings');
    const offloadLabel = makeElement('label', '', 'Offloading cost (KES)');
    offloadLabel.append(offloadingFee);
    offloadLabel.append(makeElement('small', '', 'Labour to unload. Use 0 if included in delivery or not needed.'));
    logistics.append(daysLabel, etaHint, deliveryLabel, offloadLabel);

    const terms = makeElement('fieldset', 'material-quote-section material-quote-terms');
    terms.append(makeElement('legend', '', 'Validity and payment'));
    const validDays = document.createElement('input');
    validDays.name = 'validDays';
    validDays.type = 'number';
    validDays.min = '1';
    validDays.max = '90';
    validDays.step = '1';
    validDays.required = true;
    validDays.value = '7';
    validDays.setAttribute('aria-label', 'Quote validity in days');
    const validLabel = makeElement('label', '', 'Quote valid for (days)');
    validLabel.append(validDays);
    const paymentTerms = document.createElement('select');
    paymentTerms.name = 'paymentTerms';
    paymentTerms.required = true;
    paymentTerms.setAttribute('aria-label', 'Payment terms');
    [
      ['', 'Choose payment terms'],
      ['Pay on delivery', 'Pay on delivery'],
      ['50% deposit, balance on delivery', '50% deposit, balance on delivery'],
      ['Full payment before dispatch', 'Full payment before dispatch'],
      ['7 days after delivery', '7 days after delivery'],
      ['Other — see notes', 'Other — see notes'],
    ].forEach(([value, label], index) => {
      paymentTerms.add(new Option(label, value, index === 0, index === 0));
    });
    const paymentLabel = makeElement('label', '', 'Payment terms');
    paymentLabel.append(paymentTerms);
    const note = document.createElement('textarea');
    note.name = 'note';
    note.maxLength = 500;
    note.rows = 2;
    note.placeholder = 'Packaging, brand alternatives, or other terms';
    note.setAttribute('aria-label', 'Extra quote notes');
    const noteLabel = makeElement('label', 'full-width', 'Notes (optional)');
    noteLabel.append(note);
    terms.append(validLabel, paymentLabel, noteLabel);

    const totalPreview = makeElement('div', 'material-quote-total-card');
    totalPreview.append(makeElement('p', 'quote-breakdown-label', 'Total delivered cost'));
    const totalLines = makeElement('div', 'material-quote-total-lines');
    totalPreview.append(totalLines);
    const refreshTotal = () => {
      const goods = Array.from(form.querySelectorAll('.quote-line-row'), (row) => {
        const quantity = Number(row.querySelector('[name="quantity"]')?.value);
        const unitPrice = Number(row.querySelector('[name="unitPriceKsh"]')?.value);
        return Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0;
      }).reduce((sum, value) => sum + value, 0);
      const delivery = Number(deliveryFee.value);
      const offloading = Number(offloadingFee.value);
      const deliverySafe = Number.isFinite(delivery) ? delivery : 0;
      const offloadSafe = Number.isFinite(offloading) ? offloading : 0;
      const total = Math.round(goods + deliverySafe + offloadSafe);
      const eta = estimatedDeliveryDate(days.value);
      etaHint.textContent = eta
        ? `Estimated delivery date: ${eta}`
        : 'Enter delivery days to see an estimated date.';
      totalLines.replaceChildren();
      [
        ['Goods', Math.round(goods)],
        ['Delivery', Math.round(deliverySafe)],
        ['Offloading', Math.round(offloadSafe)],
        ['Total delivered', total],
      ].forEach(([label, amount], index, list) => {
        const row = makeElement('div', index === list.length - 1 ? 'quote-breakdown-row is-total' : 'quote-breakdown-row');
        row.append(makeElement('span', '', label));
        row.append(makeElement('strong', '', formatKes(amount)));
        totalLines.append(row);
      });
    };
    editor.wrap.addEventListener('input', refreshTotal);
    [days, deliveryFee, offloadingFee].forEach((input) => input.addEventListener('input', refreshTotal));

    const save = makeElement('button', 'btn btn-primary', 'Send material quote');
    save.type = 'submit';
    const actions = makeElement('div', 'material-quote-actions');
    actions.append(save);
    form.append(linesFieldset, logistics, terms, totalPreview, actions);
    window.JengaLinkI18n?.translateElement(form);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const lines = Array.from(form.querySelectorAll('.quote-line-row'), (row) => ({
        item: row.querySelector('[name="item"]').value,
        specification: row.querySelector('[name="specification"]')?.value || '',
        unit: row.querySelector('[name="unit"]')?.value || 'unit',
        quantity: Number(row.querySelector('[name="quantity"]').value),
        unitPriceKsh: Number(row.querySelector('[name="unitPriceKsh"]').value),
        stockStatus: row.querySelector('[name="stockStatus"]')?.value || 'available',
      }));
      save.disabled = true;
      try {
        await api(`/api/supplier/requests/${encodeURIComponent(projectRequest.id)}/material-quotes`, {
          method: 'POST',
          body: JSON.stringify({
            lines,
            deliveryDays: Number(days.value),
            deliveryFeeKsh: Number(deliveryFee.value),
            offloadingFeeKsh: Number(offloadingFee.value),
            validDays: Number(validDays.value),
            paymentTerms: paymentTerms.value,
            note: note.value,
          }),
        });
        await refreshAfterAction(() => renderSupplierWorkspace());
      } catch (error) {
        save.disabled = false;
        form.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    details.append(form);
    refreshTotal();
  }
  if (projectRequest.materialQuotes?.length) appendQuoteList(details, projectRequest.materialQuotes, 'material');
  card.append(details);

  const focusSupplierRequestActions = (requestId, selector) => {
    const activePanel = document.querySelector('.pro-panel[data-supplier-panel]:not([hidden])');
    if (activePanel?.dataset.supplierPanel) showSupplierAppPanel(activePanel.dataset.supplierPanel);
    const cards = [...document.querySelectorAll(`[data-request-id="${CSS.escape(requestId)}"]`)];
    const card = cards.find((item) => activePanel?.contains(item)) || cards[0];
    const target = card?.querySelector(selector) || card;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const stockChecks = (projectRequest.materialQuotes || []).filter((quote) => quote.status === 'stock-check');
  stockChecks.forEach((quote) => {
    const stockBlock = makeElement('div', 'material-stock-check');
    stockBlock.dataset.quoteId = quote.id;
    stockBlock.append(makeElement('h6', '', 'Confirm stock'));
    stockBlock.append(makeElement(
      'p',
      'record-meta',
      'The client asked whether these goods are still available before accepting the quote.',
    ));
    const actions = makeElement('div', 'material-stock-check-actions');
    [['yes', 'These goods are in stock'], ['no', 'These goods are not in stock']].forEach(([answer, label]) => {
      const button = makeElement(
        'button',
        answer === 'yes' ? 'btn btn-primary material-stock-check-btn' : 'btn btn-secondary material-stock-check-btn',
        label,
      );
      button.type = 'button';
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          await api(`/api/supplier/requests/${encodeURIComponent(projectRequest.id)}/material-quotes/${encodeURIComponent(quote.id)}/stock`, {
            method: 'POST',
            body: JSON.stringify({ available: answer === 'yes' }),
          });
          await refreshAfterAction(() => renderSupplierWorkspace());
          if (answer === 'yes') {
            focusSupplierRequestActions(projectRequest.id, '.material-delivery-updates');
          }
        } catch (error) {
          button.disabled = false;
          stockBlock.append(makeElement('p', 'portal-status is-error', error.message));
        }
      });
      actions.append(button);
    });
    stockBlock.append(actions);
    card.append(stockBlock);
  });

  const deliveryUpdates = makeElement('div', 'material-delivery-updates');
  (projectRequest.materialQuotes || []).forEach((quote) => {
    const next = { accepted: 'preparing', preparing: 'dispatched', dispatched: 'delivered' }[quote.deliveryStatus];
    if (!next || quote.status !== 'accepted') return;
    const updateRow = makeElement('div', 'material-delivery-update');
    updateRow.dataset.quoteId = quote.id;
    const button = makeElement('button', 'btn btn-secondary', `Mark the delivery as ${deliveryStatusLabel(next).toLowerCase()}`);
    button.type = 'button';
    const location = document.createElement('input');
    location.maxLength = 160;
    location.placeholder = 'Where is the delivery now?';
    location.setAttribute('aria-label', 'Delivery location');
    window.JengaLinkI18n?.translateElement(location);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api(`/api/supplier/requests/${encodeURIComponent(projectRequest.id)}/material-quotes/${encodeURIComponent(quote.id)}/delivery`, {
          method: 'POST',
          body: JSON.stringify({ deliveryStatus: next, location: location.value }),
        });
        await refreshAfterAction(() => renderSupplierWorkspace());
        focusSupplierRequestActions(projectRequest.id, '.material-delivery-updates, .material-stock-check');
      } catch (error) {
        button.disabled = false;
        updateRow.append(makeElement('p', 'portal-status is-error', error.message));
      }
    });
    if (next === 'dispatched') updateRow.append(location);
    updateRow.append(button);
    deliveryUpdates.append(updateRow);
  });
  if (deliveryUpdates.childElementCount) card.append(deliveryUpdates);
}

function renderSupplierRequests(requests) {
  const container = document.querySelector('#supplier-requests');
  container.replaceChildren();
  if (!requests.length) {
    container.append(makeElement('p', 'empty-state', 'No supply requests have been sent to your business yet.'));
    return;
  }
  const categoryNames = new Map(catalogData.supplierCategories.map((category) => [category.id, category.name]));
  providerRequestOrder(requests).forEach((projectRequest) => {
    const card = makeElement('article', 'admin-record supplier-request-record');
    card.dataset.requestId = projectRequest.id;
    card.append(makeElement('h4', '', displayProjectType(projectRequest.projectType)));
    card.append(makeElement(
      'p',
      'record-meta',
      `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region} · ${
        (projectRequest.supplierCategories || []).map((category) => categoryNames.get(category) || category).join(', ')
      }`,
    ));
    card.append(makeElement('p', 'record-meta', `Client: ${projectRequest.name} · ${projectRequest.email}${projectRequest.phone ? ` · ${projectRequest.phone}` : ''}`));
    if (projectRequest.assignedCategory) {
      card.append(makeElement(
        'p',
        'record-meta',
        `Your supply category: ${categoryNames.get(projectRequest.assignedCategory) || projectRequest.assignedCategory}`,
      ));
    }
    appendProjectBudget(card, projectRequest);
    card.append(makeElement('p', 'request-details', projectRequest.details));
    appendProviderRequestStatus(card, projectRequest);
    appendMaterialQuoteForm(card, projectRequest);
    if (projectRequest.response === 'pending'
        && !['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
      const actions = makeElement('div', 'record-actions');
      for (const [response, label] of [['accepted', 'Accept project'], ['declined', 'Decline project']]) {
        const button = makeElement('button', response === 'accepted' ? 'btn btn-primary' : 'btn btn-secondary', label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            await api(`/api/supplier/requests/${encodeURIComponent(projectRequest.id)}`, {
              method: 'PATCH',
              body: JSON.stringify({ response }),
            });
            await renderSupplierWorkspace();
          } catch (error) {
            actions.append(makeElement('p', 'portal-status is-error', error.message));
            button.disabled = false;
          }
        });
        actions.append(button);
      }
      card.append(actions);
    }
    if (projectRequest.response !== 'declined') {
      const messageActions = makeElement('div', 'supplier-offer-message-actions');
      const openMessages = makeElement('button', 'btn btn-secondary', 'Open messages');
      openMessages.type = 'button';
      if (projectRequest.unreadMessages) {
        openMessages.append(makeElement(
          'span',
          'conversation-unread',
          `${projectRequest.unreadMessages} new`,
        ));
      }
      openMessages.addEventListener('click', () => {
        showSupplierAppPanel('messages');
        requestAnimationFrame(() => {
          const target = document.querySelector(
            `#supplier-messages-host [data-request-id="${CSS.escape(projectRequest.id)}"]`,
          );
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      messageActions.append(
        makeElement('p', 'record-meta', 'Chat with the client from Messages so it stays separate from your quote.'),
        openMessages,
      );
      card.append(messageActions);
    }
    container.append(card);
  });
}

function isPastProviderRequest(projectRequest) {
  return ['completed', 'archived', 'cancelled'].includes(projectRequest.status)
    || projectRequest.response === 'declined';
}

function updateProProjectTabCounts(requests = []) {
  const list = Array.isArray(requests) ? requests : [];
  const activeCount = list.filter((item) => !isPastProviderRequest(item)).length;
  const pastCount = list.length - activeCount;
  document.querySelectorAll('[data-pro-project-filter]').forEach((tab) => {
    const filter = tab.dataset.proProjectFilter || 'active';
    const count = filter === 'past' ? pastCount : activeCount;
    const label = filter === 'past' ? 'Past' : 'Active';
    tab.textContent = `${label} (${count})`;
  });
}

function renderProfessionalRequests(requests, user) {
  const container = document.querySelector('#professional-requests');
  container.replaceChildren();
  if (!requests.length) {
    container.append(makeElement('p', 'empty-state', 'No project requests have been assigned to you.'));
    return;
  }

  const filtered = requests.filter((projectRequest) => (
    proProjectFilter === 'past'
      ? isPastProviderRequest(projectRequest)
      : !isPastProviderRequest(projectRequest)
  ));
  if (!filtered.length) {
    container.append(makeElement(
      'p',
      'empty-state',
      proProjectFilter === 'past'
        ? 'No past projects yet.'
        : 'No active projects right now.',
    ));
    return;
  }

  const tradeNames = new Map(catalogData.trades.map((trade) => [trade.id, trade.name]));
  providerRequestOrder(filtered).forEach((projectRequest) => {
    const card = makeElement('article', 'admin-record professional-request-record');
    card.dataset.requestId = projectRequest.id;
    card.append(makeElement('h4', '', displayProjectType(projectRequest.projectType)));
    card.append(makeElement(
      'p',
      'record-meta',
      `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region}`,
    ));
    card.append(makeElement('p', 'record-meta', `Client: ${projectRequest.name} · ${projectRequest.email}${projectRequest.phone ? ` · ${projectRequest.phone}` : ''}`));
    card.append(makeElement(
      'p',
      'record-meta',
      `Your assigned trade: ${tradeNames.get(projectRequest.assignedProfession) || projectRequest.assignedProfession}`,
    ));
    appendProjectBudget(card, projectRequest);
    card.append(makeElement('p', 'request-details', projectRequest.details));
    appendProviderRequestStatus(card, projectRequest);
    appendLabourQuoteForm(card, projectRequest);
    if (projectRequest.response === 'pending'
        && !['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
      const actions = makeElement('div', 'record-actions');
      for (const [response, label] of [['accepted', 'Accept project'], ['declined', 'Decline project']]) {
        const button = makeElement('button', response === 'accepted' ? 'btn btn-primary' : 'btn btn-secondary', label);
        button.type = 'button';
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            await api(`/api/professional/requests/${encodeURIComponent(projectRequest.id)}`, {
              method: 'PATCH',
              body: JSON.stringify({ response }),
            });
            await refreshProfessionalRequestStay(projectRequest.id);
          } catch (error) {
            const status = makeElement('p', 'portal-status is-error', error.message);
            actions.append(status);
            button.disabled = false;
          }
        });
        actions.append(button);
      }
      card.append(actions);
    }
    container.append(card);
  });
}

function renderProfessionals(professionals) {
  const container = document.querySelector('#admin-professionals');
  container.replaceChildren();

  if (!professionals.length) {
    container.append(makeElement('p', 'empty-state', 'No professionals have registered yet.'));
    return;
  }

  professionals.forEach((professional) => {
    const form = makeElement('form', 'admin-record professional-record');
    form.dataset.id = professional.id;
    form.append(makeElement('p', 'record-meta', professional.email));

    const nameInput = document.createElement('input');
    nameInput.name = 'name';
    nameInput.value = professional.name;
    nameInput.maxLength = 100;
    nameInput.required = true;
    addLabelledControl(form, 'Name', nameInput);

    const phoneInput = document.createElement('input');
    phoneInput.name = 'phone';
    phoneInput.type = 'tel';
    phoneInput.maxLength = 30;
    phoneInput.value = professional.phone;
    addLabelledControl(form, 'Professional phone', phoneInput);

    const profileInput = document.createElement('textarea');
    profileInput.name = 'profile';
    profileInput.maxLength = 1000;
    profileInput.rows = 3;
    profileInput.value = professional.profile;
    addLabelledControl(form, 'Profile summary', profileInput);

    const professionSelect = document.createElement('select');
    professionSelect.name = 'profession';
    catalogData.trades.forEach((trade) => {
      professionSelect.add(new Option(trade.name, trade.id, false, trade.id === professional.profession));
    });
    addLabelledControl(form, 'Profession', professionSelect);

    const experienceInput = document.createElement('input');
    experienceInput.name = 'yearsExperience';
    experienceInput.type = 'number';
    experienceInput.min = '0';
    experienceInput.max = '60';
    experienceInput.step = '1';
    experienceInput.value = Number.isInteger(professional.yearsExperience)
      ? professional.yearsExperience
      : '';
    experienceInput.required = true;
    addLabelledControl(form, 'Years of professional experience', experienceInput);

    addAdminLocationFields(form, professional);
    appendRatingSummary(form, professional.averageRating, professional.ratingCount, 'project');

    const activeLabel = makeElement('label', 'checkbox-label', 'Listing active');
    const activeInput = document.createElement('input');
    activeInput.type = 'checkbox';
    activeInput.name = 'active';
    activeInput.checked = professional.active;
    activeLabel.prepend(activeInput);
    form.append(activeLabel);

    const verifiedLabel = makeElement('label', 'checkbox-label', 'Profession and location verified');
    const verifiedInput = document.createElement('input');
    verifiedInput.type = 'checkbox';
    verifiedInput.name = 'verified';
    verifiedInput.checked = professional.verified;
    verifiedLabel.prepend(verifiedInput);
    form.append(verifiedLabel);

    const actions = makeElement('div', 'record-actions');
    const saveButton = makeElement('button', 'btn btn-primary', 'Save listing');
    saveButton.type = 'submit';
    const status = makeElement('p', 'portal-status');
    status.setAttribute('role', 'status');
    actions.append(saveButton, status);
    form.append(actions);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      saveButton.disabled = true;
      setStatus(status, 'Saving…');
      try {
        await api(`/api/admin/professionals/${encodeURIComponent(professional.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameInput.value,
            phone: phoneInput.value,
            profile: profileInput.value,
            profession: professionSelect.value,
            yearsExperience: Number(experienceInput.value),
            active: activeInput.checked,
            verified: verifiedInput.checked,
            region: form.elements.region.value,
            district: form.elements.district.value,
            ward: form.elements.ward.value,
          }),
        });
        setStatus(status, 'Listing updated.');
      } catch (error) {
        setStatus(status, error.message, true);
      } finally {
        saveButton.disabled = false;
      }
    });
    container.append(form);
  });
}

function renderRequests(requests, professionals, suppliers) {
  const container = document.querySelector('#admin-requests');
  container.replaceChildren();

  if (!requests.length) {
    container.append(makeElement('p', 'empty-state', 'No project requests have been submitted yet.'));
    return;
  }

  const statusOptions = [
    ['received', 'Received'],
    ['reviewing', 'Reviewing'],
    ['matched', 'Team matched'],
    ['completed', 'Completed'],
    ['archived', 'Archived'],
    ['cancelled', 'Cancelled'],
  ];
  const tradeNames = new Map(catalogData.trades.map((trade) => [trade.id, trade.name]));
  const supplierNames = new Map(suppliers.map((supplier) => [supplier.id, supplier.businessName]));
  const supplierCategoryNames = new Map(catalogData.supplierCategories.map((category) => [category.id, category.name]));

  requests.forEach((projectRequest) => {
    const card = makeElement('article', 'admin-record request-record');
    const heading = makeElement('div', 'request-heading');
    heading.append(
      makeElement('h4', '', projectRequest.name),
      makeElement('span', 'request-reference', `Ref ${projectRequest.id}`),
    );
    card.append(heading);
    card.append(makeElement(
      'p',
      'record-meta',
      `${projectRequest.email}${projectRequest.phone ? ` · ${projectRequest.phone}` : ''}`,
    ));

    const projectType = displayProjectType(projectRequest.projectType);
    const region = projectRequest.region || projectRequest.county || 'Kenya';
    const formattedBudget = formatProjectBudget(projectRequest);
    const budget = formattedBudget ? ` · ${formattedBudget}` : '';
    card.append(makeElement(
      'p',
      '',
      `${projectType} in ${region}${projectRequest.district ? `, ${projectRequest.district}` : ''}${projectRequest.ward ? `, ${projectRequest.ward}` : ''}${budget}`,
    ));
    card.append(makeElement('p', 'request-details', projectRequest.details));
    if (projectRequest.trades.length) {
      card.append(makeElement(
        'p',
        'record-meta',
        `Requested professions: ${projectRequest.trades.map((id) => tradeNames.get(id) || id).join(', ')}`,
      ));
    }
    if ((projectRequest.supplierCategories || []).length) {
      card.append(makeElement(
        'p',
        'record-meta',
        `Supply categories: ${projectRequest.supplierCategories
          .map((category) => supplierCategoryNames.get(category) || category).join(', ')}`,
      ));
    }
    if ((projectRequest.supplierIds || []).length) {
      const supplierResponses = (projectRequest.supplierIds || []).map((supplierId) => (
        `${supplierNames.get(supplierId) || 'Supplier'}: ${projectRequest.supplierResponses?.[supplierId] || 'pending'}`
      ));
      card.append(makeElement('p', 'record-meta', `Selected supplier responses: ${supplierResponses.join(' · ')}`));
    }

    const statusForm = makeElement('form', 'request-management-form');
    const responseSummary = Object.entries(projectRequest.professionalResponses || {})
      .map(([professionalId, response]) => {
        const professional = professionals.find((candidate) => candidate.id === professionalId);
        return `${professional?.name || 'Professional'}: ${response}`;
      });
    if (responseSummary.length) {
      card.append(makeElement('p', 'record-meta', `Professional responses: ${responseSummary.join(' · ')}`));
    }
    const assignmentFieldset = makeElement('fieldset', 'assignment-options');
    assignmentFieldset.append(makeElement('legend', '', 'Assign professionals'));
    const eligibleProfessionals = professionals.filter((professional) => professional.active && professional.verified
      && professional.region && professional.district && professional.ward
      && (!projectRequest.trades.length || projectRequest.trades.includes(professional.profession)));
    if (!eligibleProfessionals.length) {
      assignmentFieldset.append(makeElement('p', 'empty-state', 'No active, verified professionals match the requested trades.'));
    }
    eligibleProfessionals.forEach((professional) => {
      const label = makeElement('label', 'checkbox-label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'professionalIds';
      checkbox.value = professional.id;
      checkbox.checked = (projectRequest.professionalIds || []).includes(professional.id);
      label.append(checkbox, document.createTextNode(
        `${professional.name} · ${professional.profession} · ${professional.ward}, ${professional.district}, ${professional.region}`,
      ));
      assignmentFieldset.append(label);
    });
    statusForm.append(assignmentFieldset);
    const statusSelect = document.createElement('select');
    statusSelect.setAttribute('aria-label', `Status for request ${projectRequest.id}`);
    statusOptions.forEach(([value, label]) => {
      statusSelect.add(new Option(label, value, false, value === projectRequest.status));
    });
    const saveButton = makeElement('button', 'btn btn-secondary', 'Update status');
    saveButton.type = 'submit';
    const status = makeElement('p', 'portal-status');
    status.setAttribute('role', 'status');
    const controls = makeElement('div', 'record-actions');
    controls.append(statusSelect, saveButton, status);
    statusForm.append(controls);
    statusForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      saveButton.disabled = true;
      setStatus(status, 'Saving…');
      try {
        await api(`/api/admin/requests/${encodeURIComponent(projectRequest.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: statusSelect.value,
            professionalIds: Array.from(
              statusForm.querySelectorAll('input[name="professionalIds"]:checked'),
              (checkbox) => checkbox.value,
            ),
          }),
        });
        setStatus(status, 'Request status updated.');
      } catch (error) {
        setStatus(status, error.message, true);
      } finally {
        saveButton.disabled = false;
      }
    });
    card.append(statusForm);
    const quoteCounts = [
      (projectRequest.labourQuotes || []).length,
      (projectRequest.materialQuotes || []).length,
      (projectRequest.changeOrders || []).length,
    ];
    if (quoteCounts.some((count) => count > 0)) {
      const clearQuotes = makeElement('button', 'btn btn-secondary', 'Delete / clear test quotes');
      clearQuotes.type = 'button';
      clearQuotes.addEventListener('click', async () => {
        const confirmed = await askSweetConfirm({
          title: 'Clear all quotes on this project?',
          text: 'This permanently removes labour quotes, material quotes, and change requests, and resets accepted quote totals.',
          confirmText: 'Yes, clear quotes',
          cancelText: 'Keep quotes',
          danger: true,
        });
        if (!confirmed) return;
        clearQuotes.disabled = true;
        try {
          await api(`/api/admin/requests/${encodeURIComponent(projectRequest.id)}/quotes/clear`, {
            method: 'POST',
            body: JSON.stringify({}),
          });
          await showSweetNotice({
            title: 'Quotes cleared',
            text: 'Test quotes were removed and project quote totals were reset.',
          });
          await renderAdminDashboard();
        } catch (error) {
          setStatus(status, error.message, true);
          clearQuotes.disabled = false;
        }
      });
      card.append(clearQuotes);
    }
    const deleteButton = makeElement('button', 'btn btn-secondary', 'Delete project request');
    deleteButton.type = 'button';
    deleteButton.addEventListener('click', async () => {
      const confirmed = await askSweetConfirm({
        title: 'Delete this project?',
        text: 'This permanently deletes the project request and its ratings.',
        confirmText: 'Yes, delete project',
        cancelText: 'Keep project',
        danger: true,
      });
      if (!confirmed) return;
      deleteButton.disabled = true;
      try {
        await api(`/api/admin/requests/${encodeURIComponent(projectRequest.id)}`, { method: 'DELETE' });
        await showSweetNotice({
          title: 'Project deleted',
          text: 'This project request and its ratings have been deleted.',
        });
        card.remove();
      } catch (error) {
        setStatus(status, error.message, true);
        deleteButton.disabled = false;
      }
    });
    card.append(deleteButton);
    container.append(card);
  });
}

function setupWorkspaceTabs(role) {
  const tabs = document.querySelector('#workspace-tabs');
  if (!tabs) return;
  const adminPanels = [
    ['visits', 'People today'],
    ['professionals', 'Professionals'],
    ['suppliers', 'Suppliers'],
    ['documents', 'Documents'],
    ['requests', 'Projects'],
    ['users', 'Accounts'],
    ['ratings', 'Feedback'],
  ];
  if (role !== 'admin') {
    tabs.hidden = true;
    tabs.replaceChildren();
    return;
  }
  tabs.hidden = false;
  tabs.replaceChildren();
  adminPanels.forEach(([id, label], index) => {
    const button = makeElement('button', 'workspace-tab', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === 0));
    if (index === 0) button.classList.add('is-active');
    button.addEventListener('click', () => {
      tabs.querySelectorAll('.workspace-tab').forEach((tab) => {
        tab.classList.toggle('is-active', tab === button);
        tab.setAttribute('aria-pressed', String(tab === button));
      });
      document.querySelectorAll('[data-admin-panel]').forEach((panel) => {
        panel.hidden = panel.getAttribute('data-admin-panel') !== id;
      });
      document.querySelector(`[data-admin-panel="${id}"]`)?.scrollIntoView({ block: 'start' });
    });
    tabs.append(button);
  });
  document.querySelectorAll('[data-admin-panel]').forEach((panel, index) => {
    panel.hidden = index !== 0;
  });
}

function formState(form) {
  return JSON.stringify([...form.elements].flatMap((field) => {
    if (!field || ['button', 'submit', 'reset', 'image'].includes(field.type)) return [];
    if (field.type === 'checkbox' || field.type === 'radio') return [[field.name, field.value, field.checked]];
    if (field.type === 'file') return [[field.name, '']];
    return [[field.name, field.value]];
  }));
}

function capturePageForms(root = document) {
  (root?.querySelectorAll('form') || []).forEach((form) => {
    form.dataset.savedState = formState(form);
  });
}

function openSectionKeys() {
  return [...document.querySelectorAll('details[open]')].map((details) => {
    const project = details.closest('[id]');
    const label = details.querySelector('summary')?.textContent?.trim() || '';
    return `${project?.id || ''}|${details.className}|${label}`;
  });
}

function restoreOpenSections(keys) {
  const open = new Set(keys);
  document.querySelectorAll('details').forEach((details) => {
    const project = details.closest('[id]');
    const label = details.querySelector('summary')?.textContent?.trim() || '';
    details.open = open.has(`${project?.id || ''}|${details.className}|${label}`);
  });
}

function restoreScrollQuietly(scrollY) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, scrollY);
  root.style.scrollBehavior = previous;
}

async function refreshAfterAction(renderFn) {
  const scrollY = window.scrollY;
  const openSections = openSectionKeys();
  await renderFn();
    restoreOpenSections(openSections);
  const root = document.querySelector('#portal-dashboard') || document.body;
  capturePageForms(root);
  window.JengaLinkI18n?.translateElement(root);
  requestAnimationFrame(() => restoreScrollQuietly(scrollY));
}

async function refreshClientReviewsAfterAction() {
  await refreshAfterAction(() => renderClientReviews());
}

async function showDashboard(user) {
  syncSessionUser(user);
  if (!portal || !portalDashboard) return;
  portal.hidden = false;
  portalDashboard.hidden = false;
  setStatus(dashboardStatus, '');
  setupWorkspaceTabs(user.role);
  const newProjectLink = document.querySelector('#new-project-link');
  if (newProjectLink) newProjectLink.hidden = user.role !== 'client' && user.role !== 'admin';

  const clientDashboard = document.querySelector('#client-dashboard');
  const professionalDashboard = document.querySelector('#professional-dashboard');
  const supplierDashboard = document.querySelector('#supplier-dashboard');
  const adminDashboard = document.querySelector('#admin-dashboard');
  clientDashboard.hidden = user.role !== 'client';
  professionalDashboard.hidden = user.role !== 'professional';
  supplierDashboard.hidden = user.role !== 'supplier';
  adminDashboard.hidden = user.role !== 'admin';
  window.requestAnimationFrame(() => {
    portalDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.querySelector('#dashboard-title').focus({ preventScroll: true });
  });

  if (user.role === 'client') {
    try {
      await renderClientWorkspace();
    } catch (error) {
      setStatus(dashboardStatus, error.message, true);
    }
  } else if (user.role === 'professional') {
    try {
      await renderProfessionalWorkspace(user);
    } catch (error) {
      setStatus(dashboardStatus, error.message, true);
    }
  } else if (user.role === 'admin') {
    try {
      await renderAdminDashboard();
    } catch (error) {
      setStatus(dashboardStatus, error.message, true);
    }
  } else if (user.role === 'supplier') {
    try {
      await renderSupplierWorkspace();
    } catch (error) {
      setStatus(dashboardStatus, error.message, true);
    }
  }
}

function updateDashboardTitle(user) {
  const title = document.querySelector('#dashboard-title');
  if (!title || !user) return;
  title.textContent = window.JengaLinkI18n?.language === 'sw'
    ? `Karibu, ${user.name}`
    : `Welcome, ${user.name}`;
}

document.querySelectorAll('[data-language-switch]').forEach((select) => {
  select.addEventListener('change', () => {
    updateDashboardTitle(signedInUser);
    const suggestion = document.querySelector('#client-password-suggestion');
    if (suggestion?.dataset.passwordSuggestion) {
      const prompt = window.JengaLinkI18n?.language === 'sw'
        ? 'Nenosiri lililopendekezwa (chagua na unakili ukitaka kulihifadhi):'
        : 'Suggested password (select and copy if you want to save it):';
      suggestion.textContent = `${prompt} ${suggestion.dataset.passwordSuggestion}`;
    }
  });
});

function updateSignedInNavigation(user) {
  if (!user) return;
  const label = user.role === 'client' ? 'My projects' : 'Workspace';
  document.querySelectorAll('[data-auth-link]').forEach((link) => {
    link.href = '/app';
    link.textContent = label;
    window.JengaLinkI18n?.translateElement(link);
  });
  const intro = document.querySelector('#request-intro-copy');
  if (intro && user.role === 'client') {
    intro.textContent = 'Your name, email, and phone are filled in. Add the site, the people you need, and a short description.';
    window.JengaLinkI18n?.translateElement(intro);
  }
}

function showSignIn() {
  signedInUser = null;
  stopClientUnreadPolling();
  stopProUnreadPolling();
  stopSupplierUnreadPolling();
  if (portalDashboard) portalDashboard.hidden = true;
  if (portal) portal.hidden = true;
  if (requestForm?.elements.email) requestForm.elements.email.readOnly = false;
}

document.querySelector('#professional-profile-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#professional-profile-status');
  const formData = new FormData(form);
  submit.disabled = true;
  setStatus(status, 'Saving your professional profile…');
  try {
    const result = await api('/api/professional/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: trimmedText(formData.get('name')),
        phone: trimmedText(formData.get('phone')),
        profile: trimmedText(formData.get('profile')),
        ncaNumber: trimmedText(formData.get('ncaNumber')),
        notificationChannels: notificationPreferences(formData),
        profession: formData.get('profession'),
        yearsExperience: Number(formData.get('yearsExperience')),
        region: formData.get('region'),
        district: formData.get('district'),
        ward: formData.get('ward'),
      }),
    });
    if (result?.user) syncSessionUser(result.user);
    setStatus(status, 'Profile saved. Trade or location changes require admin reverification.');
    await refreshProfessionalWorkspace();
  } catch (error) {
    setStatus(status, error.message, true);
  } finally {
    submit.disabled = false;
  }
});

function renderPortfolioManager(container, items, role) {
  if (!container) return;
  container.replaceChildren();
  const portfolio = Array.isArray(items) ? items : [];
  if (!portfolio.length) {
    container.append(makeElement('p', 'empty-state', 'No past work photos or video have been added yet.'));
    return;
  }
  portfolio.forEach((item) => {
    const card = makeElement('figure', 'portfolio-manager-item');
    if (item.kind === 'video') {
      const video = document.createElement('video');
      video.className = 'provider-profile-video';
      video.controls = true;
      video.preload = 'metadata';
      video.src = item.url;
      video.setAttribute('aria-label', 'Your past work video');
      card.append(video);
    } else {
      const image = makeElement('img', 'provider-profile-image');
      image.src = item.url;
      image.alt = 'Your past work photo';
      card.append(image);
    }
    const remove = makeElement('button', 'btn btn-secondary', 'Remove');
    remove.type = 'button';
    remove.addEventListener('click', async () => {
      const confirmed = await askSweetConfirm({
        title: 'Remove this past work file?',
        text: 'Clients will no longer see it on your profile.',
        confirmText: 'Remove',
        danger: true,
      });
      if (!confirmed) return;
      remove.disabled = true;
      try {
        await api(`/api/${role}/portfolio/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
        if (role === 'professional') {
          await refreshProfessionalWorkspace();
        } else {
          await refreshSupplierWorkspace();
        }
      } catch (error) {
        const status = container.parentElement?.querySelector('.portal-status');
        setStatus(status, error.message, true);
        remove.disabled = false;
      }
    });
    card.append(remove);
    container.append(card);
  });
}

function bindPortfolioUpload(formId, path, statusId, refresh) {
  const form = document.querySelector(formId);
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = form.elements.portfolio.files[0];
    const button = form.querySelector('button[type="submit"]');
    const status = document.querySelector(statusId);
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
    if (!file || !allowed.includes(file.type)) {
      setStatus(status, 'Choose a JPEG, PNG, or WebP photo, or an MP4 or WebM video.', true);
      return;
    }
    const maxBytes = file.type.startsWith('video/') ? 50 * 1024 * 1024 : 8 * 1024 * 1024;
    if (file.size > maxBytes) {
      setStatus(status, 'Past work photos must be 8 MB or smaller, and videos must be 50 MB or smaller.', true);
      return;
    }
    button.disabled = true;
    setStatus(status, 'Uploading your past work…');
    try {
      await uploadMedia(path, file);
      form.reset();
      await refresh();
      setStatus(status, 'Past work added. Clients can view it from your profile.');
    } catch (error) {
      setStatus(status, error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

function bindProviderPhotoUpload(formId, path, statusId, refresh) {
  const form = document.querySelector(formId);
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = form.elements.photo.files[0];
    const button = form.querySelector('button[type="submit"]');
    const status = document.querySelector(statusId);
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus(status, 'Choose a JPEG, PNG, or WebP photo.', true);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus(status, 'Profile photos must be 5 MB or smaller.', true);
      return;
    }
    button.disabled = true;
    setStatus(status, 'Uploading your profile photo…');
    try {
      await uploadMedia(path, file);
      form.reset();
      await refresh();
      setStatus(status, 'Profile photo updated.');
    } catch (error) {
      setStatus(status, error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

bindProviderPhotoUpload(
  '#professional-photo-form',
  '/api/professional/photo',
  '#professional-photo-status',
  async () => refreshAfterAction(() => refreshProfessionalWorkspace()),
);

bindPortfolioUpload(
  '#professional-portfolio-form',
  '/api/professional/portfolio',
  '#professional-portfolio-status',
  async () => refreshAfterAction(() => refreshProfessionalWorkspace()),
);

bindPortfolioUpload(
  '#supplier-portfolio-form',
  '/api/supplier/portfolio',
  '#supplier-portfolio-status',
  async () => refreshAfterAction(() => refreshSupplierWorkspace()),
);

bindProviderPhotoUpload(
  '#supplier-photo-form',
  '/api/supplier/photo',
  '#supplier-photo-status',
  async () => refreshAfterAction(() => refreshSupplierWorkspace()),
);

function bindVerificationUpload(formId, path, statusId, refresh) {
  const form = document.querySelector(formId);
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const files = Array.from(form.elements.document.files);
    const button = form.querySelector('button[type="submit"]');
    const status = document.querySelector(statusId);
    if (!files.length) {
      setStatus(status, 'Choose a document to upload.', true);
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setStatus(status, 'Each document must be 5 MB or smaller.', true);
      return;
    }
    button.disabled = true;
    setStatus(status, 'Uploading your document securely…');
    try {
      for (let index = 0; index < files.length; index += 1) {
        setStatus(status, `Uploading document ${index + 1} of ${files.length}…`);
        await uploadDocument(path, files[index]);
      }
      form.reset();
      await refresh();
      await showSweetNotice({
        title: 'Documents uploaded',
        text: files.length === 1
          ? 'Your document was uploaded and is awaiting administrator review.'
          : 'Your documents were uploaded and are awaiting administrator review.',
      });
      setStatus(
        status,
        `${files.length} document${files.length === 1 ? '' : 's'} uploaded and awaiting administrator review.`,
      );
    } catch (error) {
      setStatus(status, error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

function registrationDocument(form) {
  const file = form.elements.document.files[0];
  if (!file) throw new Error('Choose your verification document before creating your account.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Your verification document must be 5 MB or smaller.');
  return file;
}

async function uploadRegistrationDocument(file, path, statusId, refresh) {
  const status = document.querySelector(statusId);
  try {
    setStatus(status, 'Account created. Uploading your verification document…');
    await uploadDocument(path, file);
    await refresh();
    setStatus(status, 'Document uploaded successfully and is awaiting admin verification.');
  } catch (error) {
    setStatus(status, `Your account was created, but the document upload failed: ${error.message} Upload it from your workspace.`, true);
  }
}

bindVerificationUpload(
  '#professional-document-form',
  '/api/professional/documents',
  '#professional-document-status',
  async () => refreshAfterAction(() => refreshProfessionalWorkspace()),
);

bindVerificationUpload(
  '#supplier-document-form',
  '/api/supplier/documents',
  '#supplier-document-status',
  async () => refreshAfterAction(() => refreshSupplierWorkspace()),
);

supplierForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = supplierForm.querySelector('button[type="submit"]');
  const status = document.querySelector('#supplier-status');
  const formData = new FormData(supplierForm);
  button.disabled = true;
  setStatus(status, 'Creating your supplier account…');
  try {
    const file = registrationDocument(supplierForm);
    const result = await api('/api/suppliers', {
      method: 'POST',
      body: JSON.stringify({
        businessName: trimmedText(formData.get('businessName')),
        contactName: trimmedText(formData.get('contactName')),
        email: trimmedText(formData.get('email')),
        phone: trimmedText(formData.get('phone')),
        notificationChannels: notificationPreferences(formData),
        password: formData.get('password'),
        businessType: trimmedText(formData.get('businessType')),
        description: trimmedText(formData.get('description')),
        region: formData.get('region'),
        district: formData.get('district'),
        ward: formData.get('ward'),
      }),
    });
    supplierForm.reset();
    await showDashboard(result.user);
    await uploadRegistrationDocument(
      file,
      '/api/supplier/documents',
      '#supplier-document-status',
      async () => refreshAfterAction(() => refreshSupplierWorkspace()),
    );
  } catch (error) {
    setStatus(status, error.message, true);
  } finally {
    button.disabled = false;
  }
});

document.querySelector('#supplier-profile-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#supplier-profile-status');
  const formData = new FormData(form);
  button.disabled = true;
  setStatus(status, 'Saving your supplier profile…');
  try {
    const leadRaw = formData.get('leadTimeDays');
    const leadTimeDays = leadRaw === '' || leadRaw == null ? null : Number(leadRaw);
    const result = await api('/api/supplier/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        businessName: trimmedText(formData.get('businessName')),
        contactName: trimmedText(formData.get('contactName')),
        phone: trimmedText(formData.get('phone')),
        notificationChannels: notificationPreferences(formData),
        businessType: trimmedText(formData.get('businessType')),
        description: trimmedText(formData.get('description')),
        region: formData.get('region'),
        district: formData.get('district'),
        ward: formData.get('ward'),
        deliveryCoverage: trimmedText(formData.get('deliveryCoverage')),
        minOrderNote: trimmedText(formData.get('minOrderNote')),
        leadTimeDays,
      }),
    });
    if (result?.user) syncSessionUser(result.user);
    await refreshSupplierWorkspace();
    setStatus(status, 'Supplier profile saved. Business or location changes require reverification.');
  } catch (error) {
    setStatus(status, error.message, true);
  } finally {
    button.disabled = false;
  }
});

professionalForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = professionalForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  setStatus(professionalStatus, 'Creating your profile…');
  try {
    const file = registrationDocument(professionalForm);
    const formData = new FormData(professionalForm);
    const result = await api('/api/professionals', {
      method: 'POST',
      body: JSON.stringify({
        name: trimmedText(formData.get('name')),
        email: trimmedText(formData.get('email')),
        phone: trimmedText(formData.get('phone')),
        notificationChannels: notificationPreferences(formData),
        password: formData.get('password'),
        profession: formData.get('profession'),
        yearsExperience: Number(formData.get('yearsExperience')),
        region: formData.get('region'),
        district: formData.get('district'),
        ward: formData.get('ward'),
      }),
    });
    professionalForm.reset();
    await showDashboard(result.user);
    await uploadRegistrationDocument(
      file,
      '/api/professional/documents',
      '#professional-document-status',
      async () => refreshAfterAction(() => refreshProfessionalWorkspace()),
    );
  } catch (error) {
    setStatus(professionalStatus, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector('#logout-button')?.addEventListener('click', async () => {
  try {
    stopClientUnreadPolling();
    stopProUnreadPolling();
    stopSupplierUnreadPolling();
    await api('/api/auth/logout', { method: 'POST' });
    showSignIn();
    window.location.assign('/login?signed-out=1');
  } catch (error) {
    setStatus(dashboardStatus, error.message, true);
  }
});


renderPublicFeedback().catch((error) => {
  const container = document.querySelector('#public-feedback');
  if (container) container.append(makeElement('p', 'portal-status is-error', error.message));
});

const guestProjectLinkOpened = rememberGuestProjectAccessLink();

Promise.all([
  catalogPromise,
  api('/api/auth/me'),
]).then(async ([, result]) => {
  if (result.user) {
    let claimedProject = false;
    let claimError = null;
    try {
      claimedProject = await claimPendingGuestProject(result.user);
    } catch (error) {
      claimError = error;
    }
    updateSignedInNavigation(result.user);
    await showDashboard(result.user);
    if (result.user.role === 'client') await prefillSignedInClientRequest(result.user);
    await renderClientReviews();
    if (claimedProject && !portal) {
      window.location.assign('/app');
      return;
    }
    if (claimedProject) setStatus(dashboardStatus, 'Your project is now saved to your client account.');
    else if (claimError) {
      setStatus(
        dashboardStatus || guestProjectAccessStatus || requestStatus,
        `You are signed in, but this project could not be linked: ${claimError.message} Open the private project link and try again.`,
        true,
      );
    }
    return;
  }
  showSignIn();
  if (portal) window.location.assign('/login');
  await renderClientReviews();
  return undefined;
}).catch(async (error) => {
  setStatus(
    document.querySelector('#project-request-status') || document.querySelector('#dashboard-status'),
    error.message,
    true,
  );
  await renderClientReviews();
});

catalogPromise.then(async () => {
  if (guestProjectLinkOpened) {
    document.querySelector('.client-reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}).catch((error) => {
  setStatus(document.querySelector('#client-reviews-status'), error.message, true);
});
