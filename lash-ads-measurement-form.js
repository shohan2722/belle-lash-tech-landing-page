(() => {
  const parentOrigin = 'https://lash.belleacademy.com';
  const widgetPath = '/widget/form/gAihwNKulEVzLuIhKOgs';
  const consentId = 'lash-ads-measurement-opt-in';
  const messageType = 'belle-lash-ads-measurement';
  const checkbox = document.getElementById(consentId);

  if (location.origin !== 'https://link.multilevel.agency' ||
      location.pathname.replace(/\/$/, '') !== widgetPath ||
      window.parent === window || !checkbox) return;

  const form = checkbox.closest('form');
  const emailField = form?.querySelector('input[type="email"]');
  if (!emailField) return;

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
    if (!checkbox.checked || !emailField.validity.valid || !window.crypto?.subtle) return;

    const email = normalizeEmail(emailField.value);
    if (!email) return;
    try {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
      if (currentRequest !== requestNumber || !checkbox.checked) return;
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      candidate = { email, hash };
    } catch {
      // The ordinary inquiry remains available when hashing is unavailable.
    }
  }

  checkbox.addEventListener('change', prepareHash);
  emailField.addEventListener('input', prepareHash);
  emailField.addEventListener('change', prepareHash);
  form.addEventListener('submit', () => {
    const hash = checkbox.checked && emailField.validity.valid &&
      candidate?.email === normalizeEmail(emailField.value) ? (candidate?.hash ?? null) : null;
    window.parent.postMessage({ type: messageType, hash }, parentOrigin);
  }, true);
  prepareHash();
})();
