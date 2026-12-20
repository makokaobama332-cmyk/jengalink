'use strict';

const nav = document.querySelector('.nav');
const navToggle = document.querySelector('.nav-toggle');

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

if (window.location.hash.startsWith('#guest-project-access?')) {
  window.location.replace(`/request${window.location.hash}`);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) {
    element.textContent = text;
    window.JengaLinkI18n?.translateElement(element);
  }
  return element;
}

async function renderPublicFeedback() {
  const container = document.querySelector('#public-feedback');
  if (!container) return;
  const response = await fetch('/api/public/feedback');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Feedback could not be loaded.');
  const { feedback } = result;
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
    const filled = Math.max(0, Math.min(5, Math.round(score)));
    const glyphs = document.createElement('span');
    glyphs.className = 'rating-stars';
    glyphs.setAttribute('aria-hidden', 'true');
    const filledMarks = document.createElement('span');
    filledMarks.textContent = '★'.repeat(filled);
    const emptyMarks = document.createElement('span');
    emptyMarks.className = 'rating-stars-empty';
    emptyMarks.textContent = '☆'.repeat(5 - filled);
    glyphs.append(filledMarks, emptyMarks);
    stars.append(glyphs, makeElement('span', 'rating-value', `${score}/5`));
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
        const source = media.url || `/api/public/feedback-media/${encodeURIComponent(media.id)}`;
        if (media.kind === 'image') {
          const image = makeElement('img', 'feedback-media-image');
          image.src = source;
          image.alt = `Client-shared project photo for ${role.toLowerCase()} feedback`;
          image.loading = 'lazy';
          mediaGallery.append(image);
        } else {
          const video = document.createElement('video');
          video.className = 'feedback-media-video';
          video.controls = true;
          video.preload = 'metadata';
          video.src = source;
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
  window.JengaLinkI18n?.translateElement(container);
}

async function markSignedInNavigation() {
  const authLink = document.querySelector('[data-auth-link]');
  try {
    const response = await fetch('/api/auth/me');
    const result = await response.json();
    if (result.user && authLink) {
      authLink.href = '/app';
      authLink.textContent = result.user.role === 'client' ? 'My projects' : 'Workspace';
      window.JengaLinkI18n?.translateElement(authLink);
      const accountLink = document.querySelector('.hero-account-link');
      if (accountLink) {
        accountLink.replaceChildren();
        const workspace = document.createElement('a');
        workspace.href = '/app';
        workspace.textContent = result.user.role === 'client' ? 'Go to my projects' : 'Go to your workspace';
        accountLink.append(workspace);
        window.JengaLinkI18n?.translateElement(accountLink);
      }
    }
  } catch {
    // Keep the public sign-in link if the session check fails.
  }
}

renderPublicFeedback().catch((error) => {
  const container = document.querySelector('#public-feedback');
  if (container) container.append(makeElement('p', 'portal-status is-error', error.message));
});

markSignedInNavigation();

function noteLiveUpdate() {
  let note = document.querySelector('#live-update-note');
  if (!note) {
    note = document.createElement('p');
    note.id = 'live-update-note';
    note.className = 'live-update-note';
    note.setAttribute('role', 'status');
    const host = document.querySelector('main h1') || document.body;
    host.insertAdjacentElement('afterend', note);
  }
  note.hidden = false;
  note.textContent = 'Updated with the latest changes.';
  window.JengaLinkI18n?.translateElement(note);
}

if (window.EventSource) {
  let lastRevision = null;
  let refreshTimer = null;
  const source = new EventSource('/api/updates');
  source.addEventListener('change', (event) => {
    let revision = null;
    try {
      revision = JSON.parse(event.data).revision;
    } catch {
      return;
    }
    const previous = lastRevision;
    lastRevision = revision;
    if (previous == null || previous === revision) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      const scrollY = window.scrollY;
      renderPublicFeedback().then(() => {
        noteLiveUpdate();
        const scrolling = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, scrollY);
        document.documentElement.style.scrollBehavior = scrolling;
      }).catch(() => {});
    }, 400);
  });
}
