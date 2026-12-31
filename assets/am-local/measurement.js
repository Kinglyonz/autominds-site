(() => {
  'use strict';

  // GTM runs only in the empty sandbox below. It cannot read the surrounding
  // page, its forms, its storage or its URL. Keep the event vocabulary closed.
  const placements = ['header', 'pricing', 'faq'];
  if (document.currentScript.hasAttribute('data-license-sandbox')) {
    if (window === window.parent || window.origin !== 'null') return;
    const layer = window.dataLayer = window.dataLayer || [];
    function command() { layer.push(arguments); }
    command('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied',
      ad_personalization: 'denied', personalization_storage: 'denied'
    });
    command('set', {
      allow_ad_personalization_signals: false, allow_google_signals: false,
      ads_data_redaction: true, send_page_view: false, page_referrer: '',
      page_location: 'https://autominds.org/local-ai'
    });
    layer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    window.addEventListener('message', ({source, data}) => {
      if (source !== window.parent) return;
      if (placements.includes(data)) layer.push({event: 'local_ai_license_click', placement: data});
      if (data === 'accepted') layer.push({event: 'local_ai_inquiry_accepted'});
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.crossOrigin = 'anonymous';
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MXPLFKDM';
    document.head.append(tag);
    return;
  }

  const panel = document.getElementById('am-choice');
  const settings = document.querySelector('.am-settings');
  if (!panel || !settings) return;
  const product = !!document.getElementById('data-use');
  const licenseForm = !product && new URLSearchParams(location.search).get('interest') === 'local-ai';
  const preference = 'autominds-license-analytics-v1';
  const pending = 'autominds-license-link';
  const privateSignal = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === '1' || v === 'yes');
  let choice, frame, ready = false, queue = [];
  const allowed = () => choice === 'allow' && !privateSignal() && (product || licenseForm);

  function syncFrame() {
    if (!allowed()) {
      frame?.remove();
      frame = null;
      ready = false;
      queue = [];
      try { sessionStorage.removeItem(pending); } catch {}
      return;
    }
    if (frame) return;
    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Inquiry analytics';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('credentialless', '');
    frame.referrerPolicy = 'no-referrer';
    frame.srcdoc = '<!doctype html><meta name="referrer" content="no-referrer">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; ' +
      'script-src ' + location.origin + '/assets/am-local/measurement.js https://www.googletagmanager.com; ' +
      'connect-src https://*.google-analytics.com https://analytics.google.com; ' +
      'img-src https://*.google-analytics.com; base-uri \'none\'; form-action \'none\'">' +
      '<script data-license-sandbox src="/assets/am-local/measurement.js"></script>';
    frame.addEventListener('load', event => {
      if (event.target !== frame || !allowed()) return;
      ready = true;
      queue.splice(0).forEach(count);
    }, {once:true});
    document.body.append(frame);
  }
  function count(value) {
    if (!allowed() || !frame) return;
    // An opaque sandbox requires "*". Send only fixed tokens to this frame.
    if (ready) frame.contentWindow.postMessage(value, '*');
    else queue.push(value);
  }

  panel.innerHTML = '<div><strong>Optional inquiry analytics</strong>' +
    '<p>Allow Google Tag Manager to count license inquiry link clicks and accepted inquiries? ' +
    'We exclude form details and calculator values. No ads or session recordings. ' +
    '<a href="' + (product ? '' : '/local-ai') + '#data-use">Data use</a></p>' +
    '<p class="am-choice-status"></p></div><div class="am-options">' +
    '<button type="button" value="decline">Decline</button>' +
    '<button type="button" value="allow">Allow</button></div>';
  const [decline, allow] = panel.querySelectorAll('button');
  let editing = false;
  function render() {
    const blocked = privateSignal();
    panel.hidden = !editing && (!!choice || blocked || (!product && !licenseForm));
    settings.setAttribute('aria-expanded', String(!panel.hidden));
    panel.querySelector('.am-choice-status').textContent = blocked
      ? 'Analytics are off because of your browser’s privacy signal.'
      : choice === 'allow' ? 'Currently on. Choose Decline to turn off.' : 'Currently off.';
    allow.hidden = blocked;
    decline.textContent = blocked ? 'Done' : 'Decline';
    syncFrame();
  }
  function restore() {
    try {
      const saved = localStorage.getItem(preference) ||
        (localStorage.getItem('autominds-pilot-analytics-v1') === 'decline' ? 'decline' : null);
      choice = ['allow','decline'].includes(saved) ? saved : null;
    } catch { /* A browser that blocks storage can still choose for this page. */ }
    render();
  }
  settings.hidden = false;
  settings.addEventListener('click', () => {
    editing = true;
    render();
    decline.focus();
  });
  for (const button of [decline, allow]) button.addEventListener('click', () => {
    choice = privateSignal() ? 'decline' : button.value;
    try { localStorage.setItem(preference, choice); } catch {}
    const returnFocus = editing;
    editing = false;
    render();
    if (returnFocus) settings.focus();
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === preference) restore();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();

  // A same-tab navigation can unload GTM before a click reaches it. Hand off
  // one consented placement for up to one minute without delaying navigation.
  for (const link of document.querySelectorAll('[data-license-link]')) {
    link.addEventListener('click', event => {
      const placement = link.dataset.licenseLink;
      if (!allowed() || !placements.includes(placement) || event.defaultPrevented) return;
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        try {
          sessionStorage.setItem(pending, JSON.stringify([placement, Date.now()]));
          return;
        } catch {}
      }
      count(placement);
    });
  }
  if (licenseForm) {
    if (allowed()) {
      try {
        const saved = sessionStorage.getItem(pending);
        sessionStorage.removeItem(pending);
        const [placement, time] = JSON.parse(saved || '[]');
        const age = Date.now() - time;
        if (placements.includes(placement) && age >= 0 && age < 60000) count(placement);
      } catch {}
    }
    document.addEventListener('am-license-accepted', () => count('accepted'), {once:true});
  }
})();
