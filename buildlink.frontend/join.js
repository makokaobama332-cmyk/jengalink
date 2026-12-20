'use strict';

const professionalForm = document.querySelector('#professional-join-form');
const supplierForm = document.querySelector('#supplier-join-form');
const locationCatalog = { regions: {} };

function setJoinStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('is-error', isError);
  element.classList.toggle('is-success', Boolean(message) && !isError);
  window.JengaLinkI18n?.translateElement(element);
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
    throw new Error(typeof result?.error === 'string' && result.error.trim()
      ? result.error
      : 'The request could not be completed.');
  }
  return result;
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function notificationChannels(form) {
  return Array.from(form.querySelectorAll('input[name="notificationChannels"]:checked'), (input) => input.value);
}

function configureLocations(prefix) {
  const region = document.querySelector(`#${prefix}-region`);
  const district = document.querySelector(`#${prefix}-district`);
  const ward = document.querySelector(`#${prefix}-ward`);
  if (!region || !district || !ward) return;
  region.replaceChildren(new Option('Choose a county', ''));
  Object.keys(locationCatalog.regions).forEach((name) => region.add(new Option(name, name)));

  function fillWards(selectedWard = '') {
    const wards = locationCatalog.regions[region.value]?.districts?.[district.value]?.wards || [];
    ward.replaceChildren(new Option('Choose a ward', ''));
    wards.forEach((name) => ward.add(new Option(name, name, false, name === selectedWard)));
    ward.disabled = !district.value;
  }

  function fillDistricts() {
    const districts = locationCatalog.regions[region.value]?.districts || {};
    district.replaceChildren(new Option('Choose a sub-county', ''));
    Object.keys(districts).forEach((name) => district.add(new Option(name, name)));
    district.disabled = !region.value;
    fillWards();
  }

  region.addEventListener('change', fillDistricts);
  district.addEventListener('change', () => fillWards());
  fillDistricts();
}

async function loadJoinCatalog() {
  const catalog = await api('/api/catalog');
  locationCatalog.regions = catalog.locations || {};
  configureLocations('join-professional');
  configureLocations('join-supplier');

  const profession = document.querySelector('#join-profession');
  profession.replaceChildren(new Option('Choose your profession', ''));
  (catalog.trades || []).forEach((trade) => profession.add(new Option(trade.name, trade.id)));

  const category = document.querySelector('#join-supplier-category');
  category.replaceChildren(new Option('Choose a supply category', ''));
  (catalog.supplierCategories || []).forEach((item) => category.add(new Option(item.name, item.id)));
  window.JengaLinkI18n?.translateElement(document.body);
}

document.querySelectorAll('[data-provider-type]').forEach((button) => {
  button.addEventListener('click', () => {
    const supplierSelected = button.dataset.providerType === 'supplier';
    professionalForm.hidden = supplierSelected;
    supplierForm.hidden = !supplierSelected;
    document.querySelectorAll('[data-provider-type]').forEach((option) => {
      const active = option === button;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-pressed', String(active));
    });
  });
});

async function uploadCredential(path, file) {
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
    throw new Error('Your account was created, but the credential upload response could not be read. Sign in to upload it from your workspace.');
  }
  if (!response.ok) throw new Error(result.error || 'Your account was created, but the credential could not be uploaded. Sign in to try again.');
}

function validateCredential(form) {
  const file = form.elements.document.files?.[0];
  if (!file) throw new Error('Choose your verification document before creating your account.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Your verification document must be 5 MB or smaller.');
  return file;
}

function showWorkspaceLink(status) {
  const link = document.createElement('a');
  link.href = '/app';
  link.className = 'btn btn-secondary join-workspace-link';
  link.textContent = 'Open your workspace';
  status.append(document.createElement('br'), link);
}

professionalForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('[type="submit"]');
  const status = document.querySelector('#professional-join-status');
  let accountCreated = false;
  button.disabled = true;
  try {
    const file = validateCredential(form);
    const data = new FormData(form);
    const result = await api('/api/professionals', {
      method: 'POST',
      body: JSON.stringify({
        name: clean(data.get('name')),
        email: clean(data.get('email')),
        phone: clean(data.get('phone')),
        notificationChannels: notificationChannels(form),
        password: data.get('password'),
        profession: clean(data.get('profession')),
        yearsExperience: Number(data.get('yearsExperience')),
        region: data.get('region'),
        district: data.get('district'),
        ward: data.get('ward'),
      }),
    });
    if (!result?.user || result.user.role !== 'professional') {
      throw new Error('Your professional account could not be confirmed. Please try again.');
    }
    accountCreated = true;
    await uploadCredential('/api/professional/documents', file);
    form.reset();
    setJoinStatus(status, 'Your professional account is ready. Your credential is waiting for administrator review.');
    showWorkspaceLink(status);
    await showSweetNotice({
      title: 'Account ready',
      text: 'Your professional account is ready. Your credential is waiting for administrator review.',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'We could not create your account. Please try again.';
    setJoinStatus(status, accountCreated
      ? `Your account was created, but credential upload did not finish: ${message} Sign in and upload it from your workspace.`
      : message, true);
    if (accountCreated) showWorkspaceLink(status);
  } finally {
    button.disabled = accountCreated;
  }
});

supplierForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('[type="submit"]');
  const status = document.querySelector('#supplier-join-status');
  let accountCreated = false;
  button.disabled = true;
  try {
    const file = validateCredential(form);
    const data = new FormData(form);
    const result = await api('/api/suppliers', {
      method: 'POST',
      body: JSON.stringify({
        businessName: clean(data.get('businessName')),
        contactName: clean(data.get('contactName')),
        email: clean(data.get('email')),
        phone: clean(data.get('phone')),
        notificationChannels: notificationChannels(form),
        password: data.get('password'),
        businessType: clean(data.get('businessType')),
        description: clean(data.get('description')),
        region: data.get('region'),
        district: data.get('district'),
        ward: data.get('ward'),
      }),
    });
    if (!result?.user || result.user.role !== 'supplier') {
      throw new Error('Your supplier account could not be confirmed. Please try again.');
    }
    accountCreated = true;
    await uploadCredential('/api/supplier/documents', file);
    form.reset();
    setJoinStatus(status, 'Your supplier account is ready. Your trading license is waiting for administrator review.');
    showWorkspaceLink(status);
    await showSweetNotice({
      title: 'Account ready',
      text: 'Your supplier account is ready. Your trading license is waiting for administrator review.',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'We could not create your account. Please try again.';
    setJoinStatus(status, accountCreated
      ? `Your account was created, but license upload did not finish: ${message} Sign in and upload it from your workspace.`
      : message, true);
    if (accountCreated) showWorkspaceLink(status);
  } finally {
    button.disabled = accountCreated;
  }
});

loadJoinCatalog().catch((error) => {
  document.querySelectorAll('.join-form button[type="submit"]').forEach((button) => {
    button.disabled = true;
  });
  const message = error instanceof Error
    ? error.message
    : 'JengaLink account options could not be loaded. Refresh the page to try again.';
  document.querySelectorAll('.join-form .portal-status').forEach((status) => {
    setJoinStatus(status, message, true);
  });
});
