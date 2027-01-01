(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const status = byId('price-status');
  const inquiry = !document.documentElement.classList.contains('consulting-inquiry') && document.documentElement.classList.contains('local-inquiry') && byId('inquiry-tier');
  if (!status && !inquiry) return;

  const money = amount => amount.toLocaleString('en-US', {
    style:'currency', currency:'USD', minimumFractionDigits:Number.isInteger(amount) ? 0 : 2
  });
  const tierIds = ['starter','business','professional','enterprise','government'];
  let plans = [], version = null, pending = false;
  function showInquiry() {
    const plan = plans.find(p => p.id === (inquiry.value || 'starter'));
    const priced = plan && plan.price !== null;
    const starting = !inquiry.value || inquiry.value === 'enterprise';
    byId('inquiry-rate').textContent = priced
      ? (starting ? 'From ' : '') + money(plan.price) + ' / month'
      : inquiry.value === 'deployment' ? 'Deployment review' : 'Custom quote';
    byId('inquiry-plan').textContent = priced
      ? plan.name + ' · USD per company on one server'
      : 'One license per company on each server';
  }
  function showCatalog() {
    if (inquiry) return showInquiry();
    status.textContent = plans.length
      ? 'Monthly license · USD per company on one server'
      : 'Live rates are unavailable. Request a quote or use a quoted price in the calculator.';
    for (const node of document.querySelectorAll('[data-rate]')) {
      const plan = plans.find(p => p.id === node.dataset.rate);
      const text = plan ? money(plan.price) : 'By quote';
      node.textContent = text;
      node.classList.toggle('long', text.length > 7);
      if (plan?.id === 'enterprise') {
        const prefix = document.createElement('small');
        prefix.textContent = 'From ';
        node.prepend(prefix);
      }
    }
    document.dispatchEvent(new CustomEvent('am-catalog', {detail: plans}));
  }
  if (inquiry) {
    const planId = new URLSearchParams(location.search).get('plan');
    // Older links offered a separate capacity review for 51–99 users.
    if (planId === 'capacity') inquiry.value = 'enterprise';
    else if (tierIds.includes(planId) || planId === 'deployment') inquiry.value = planId;
    const {companies,servers} = inquiry.form.elements;
    const note = byId('inquiry-capacity'), defaultNote = note.textContent;
    function showCapacity() {
      const minimum = Math.ceil(companies.valueAsNumber / 256);
      note.textContent = companies.validity.valid && servers.validity.valid && servers.valueAsNumber < minimum
        ? 'This request needs a deployment review. Automatic updates allow 256 companies per server, so you would need at least '+minimum+' servers. Actual capacity depends on peak demand.'
        : defaultNote;
    }
    companies.addEventListener('input',showCapacity);
    servers.addEventListener('input',showCapacity);
    showCapacity();
    inquiry.addEventListener('change', showInquiry);
    showInquiry();
  } else {
    status.textContent = 'Checking current rates…';
  }
  async function refresh() {
    if (pending || document.hidden) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);
    try {
      const response = await fetch('/api/pricing', {
        cache:'no-store', credentials:'omit', redirect:'error', signal: controller.signal
      });
      if (!response.ok) throw Error('Rates unavailable');
      const data = await response.json();
      if (data?.currency !== 'usd' || !Number.isSafeInteger(data.version) ||
          !Array.isArray(data.plans) || data.plans.length !== tierIds.length ||
          !tierIds.every(id => data.plans.some(p => p.id === id &&
            (id === 'government' ? p.price === null : Number.isFinite(p.price) && p.price > 0)))) {
        throw Error('Invalid rates');
      }
      if (version === data.version) return;
      version = data.version;
      plans = data.plans;
    } catch {
      version = null;
      plans = [];
    } finally {
      clearTimeout(timeout);
      pending = false;
    }
    showCatalog();
  }
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  // For an open pricing or quote page, pick up new rates without interrupting edits.
  setInterval(refresh, 60000);
})();
