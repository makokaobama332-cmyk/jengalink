if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

(() => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  let dismissed = false;
  try {
    dismissed = localStorage.getItem('jengalink-install-dismissed') === '1';
  } catch {
    dismissed = true;
  }
  if (standalone || dismissed) return;

  const bar = document.createElement('div');
  bar.className = 'install-hint';
  const text = document.createElement('p');
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'btn btn-secondary';
  dismiss.textContent = 'Not now';
  dismiss.addEventListener('click', () => {
    try {
      localStorage.setItem('jengalink-install-dismissed', '1');
    } catch {
      // The hint stays closed for this page view.
    }
    bar.remove();
  });

  const show = (message, install) => {
    text.textContent = message;
    bar.replaceChildren(text, dismiss);
    if (install) bar.append(install);
    if (!bar.isConnected) document.body.append(bar);
    window.JengaLinkI18n?.translateElement(bar);
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    const install = document.createElement('button');
    install.type = 'button';
    install.className = 'btn btn-primary';
    install.textContent = 'Add to home screen';
    install.addEventListener('click', async () => {
      event.prompt();
      await event.userChoice;
      bar.remove();
    });
    show('Add JengaLink to your home screen to open it like a phone app.', install);
  });

  const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (ios) {
    window.addEventListener('load', () => {
      show('On iPhone, tap Share, then Add to Home Screen.');
    });
  }
})();
