(() => {
  'use strict';
  if (window.BelleConsent) return;

  const consentEvents = [
    'CookieScriptLoaded',
    'CookieScriptCurrentState',
    'CookieScriptAccept',
    'CookieScriptAcceptAll',
    'CookieScriptReject'
  ];

  function current() {
    try {
      const cmp = window.CookieScript && window.CookieScript.instance;
      if (!cmp || typeof cmp.currentState !== 'function') return null;
      const state = cmp.currentState();
      if (!state || !Array.isArray(state.categories)) return null;
      return state;
    } catch {
      return null;
    }
  }

  // The CookieScript "targeting" category is the visitor's Advertising measurement choice.
  // CookieScript reports action "reject" for a custom "Save choices" selection even when the
  // visitor accepted Advertising measurement, so trust the accepted categories list instead.
  function granted() {
    const state = current();
    return !!state && state.categories.includes('targeting');
  }

  function ready(callback, timeoutMs = 800) {
    if (current()) {
      callback();
      return;
    }
    let finished = false;
    let timer;
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      consentEvents.forEach(name => window.removeEventListener(name, onEvent));
      callback();
    }
    function onEvent() {
      if (current()) finish();
    }
    consentEvents.forEach(name => window.addEventListener(name, onEvent));
    timer = setTimeout(finish, timeoutMs);
  }

  function onChange(callback) {
    function handler() {
      if (current()) callback();
    }
    consentEvents.forEach(name => window.addEventListener(name, handler));
  }

  function openPreferences() {
    try {
      const cmp = window.CookieScript && window.CookieScript.instance;
      if (cmp && typeof cmp.show === 'function') {
        cmp.show();
        return;
      }
    } catch {
      // Fall through to the loaded event below.
    }
    window.addEventListener('CookieScriptLoaded', function onLoaded() {
      window.removeEventListener('CookieScriptLoaded', onLoaded);
      try {
        window.CookieScript.instance.show();
      } catch {
        // Leave the page usable if the banner is unavailable.
      }
    });
  }

  function bindChoiceLinks() {
    document.querySelectorAll('[data-cookie-choices]').forEach(element => {
      if (element.dataset.cookieChoicesBound) return;
      element.dataset.cookieChoicesBound = 'true';
      element.addEventListener('click', event => {
        event.preventDefault();
        openPreferences();
      });
    });
  }

  // Keep the existing mobile sticky CTA from stacking with the bottom banner while it is open.
  function updateBannerLayout() {
    const banner = document.querySelector('.cookiescript_injected');
    let height = 0;
    if (banner) {
      const style = getComputedStyle(banner);
      const rect = banner.getBoundingClientRect();
      if (style.display !== 'none' && style.visibility !== 'hidden' && rect.height > 0) {
        height = Math.ceil(rect.height);
      }
    }
    const root = document.documentElement;
    root.classList.toggle('cs-banner-open', height > 0);
    if (height > 0) root.style.setProperty('--cs-banner-height', height + 'px');
    else root.style.removeProperty('--cs-banner-height');
  }

  window.BelleConsent = { current, granted, ready, onChange, open: openPreferences };

  function start() {
    bindChoiceLinks();
    updateBannerLayout();
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        bindChoiceLinks();
        updateBannerLayout();
      });
    };
    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    window.addEventListener('resize', schedule, { passive: true });
    consentEvents.forEach(name => window.addEventListener(name, schedule));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
