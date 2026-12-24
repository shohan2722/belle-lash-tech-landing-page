(() => {
  const site = 'https://lash.belleacademy.com';
  const key = 'belle-lash-ads-measurement';
  if (location.origin !== 'https://link.multilevel.agency' ||
      location.pathname.replace(/\/$/, '') !== '/widget/form/gAihwNKulEVzLuIhKOgs' ||
      window.parent === window || !window.crypto?.randomUUID || !window.crypto.subtle) return;

  const widget = document.getElementById('_builder-form');
  const emailField = widget?.querySelector('input[type="email"]');
  const terms = widget?.querySelector('a[href="https://lash.belleacademy.com/lash-tech-terms"]');
  if (!emailField || !terms || terms.dataset.measurementReady) return;

  const id = window.crypto.randomUUID();
  terms.dataset.measurementReady = 'true';
  terms.hash = 'lash-inquiry=' + id;
  let allowed = false;

  function normalizeEmail(value) {
    const email = value.trim().toLowerCase();
    const at = email.lastIndexOf('@');
    if (at <= 0 || at === email.length - 1) return '';
    const domain = email.slice(at + 1);
    return domain === 'gmail.com' || domain === 'googlemail.com'
      ? email.slice(0, at).replaceAll('.', '') + '@' + domain
      : email;
  }

  let requestNumber = 0;
  let candidate = null;

  async function prepareHash() {
    const currentRequest = ++requestNumber;
    candidate = null;
    if (!allowed || !emailField.validity.valid || !window.crypto?.subtle) return;

    const email = normalizeEmail(emailField.value);
    if (!email) return;
    try {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
      if (currentRequest !== requestNumber || !allowed) return;
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      candidate = { email, hash };
    } catch {
      // The ordinary inquiry remains available when hashing is unavailable.
    }
  }


  window.addEventListener('message', event => {
    if (event.origin !== site || event.source !== window.parent ||
        event.data?.type !== key || event.data.id !== id) return;
    allowed = event.data.allow === true;
    prepareHash();
  });
  emailField.addEventListener('input', prepareHash);
  emailField.addEventListener('change', prepareHash);

  function handOff() {
    const hash = allowed && emailField.validity.valid &&
      candidate?.email === normalizeEmail(emailField.value) ? candidate.hash : null;
    window.parent.postMessage({ type: key, id, hash }, site);
  }

  widget.addEventListener('click', event => {
    if (event.target.closest('button[type="submit"]')) handOff();
  }, true);
  widget.addEventListener('submit', handOff, true);
  window.parent.postMessage({ type: key, id, ready: true }, site);
})();
