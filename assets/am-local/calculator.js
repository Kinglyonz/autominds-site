(() => {
  'use strict';
  const app = document.getElementById('cost-app');
  if (!app) return;

  // Each company on this server needs its own license. All currency is in cents.
  function estimate({bill, retained, hardware, power, labor, rate, companies, setup}) {
    const licenses = companies * rate;
    const ongoing = hardware + power + labor + retained + licenses;
    const firstYear = 12 * ongoing + setup;
    return { ongoing, licenses, firstYear, monthlyDelta:bill - ongoing, annualDelta:12 * bill - firstYear };
  }

  const fields = [
    ['companies','Companies on this server'],
    ['rate','Monthly fee per company'],
    ['bill','Current monthly AI bill'],
    ['retained','Cloud services you keep'],
    ['hardware','Monthly server or hosting cost'],
    ['power','Electricity and cooling'],
    ['labor','Extra labor and review'],
    ['setup','One-time setup estimate']
  ];
  const presets = [
    ['Existing server', [1,null,900,150,0,55,100,0]],
    ['New server', [1,null,900,150,350,55,100,0]],
    ['Shared server', [3,null,2700,450,350,65,300,0]]
  ];
  const example = presets[0][1];

  app.innerHTML = `
    <div class="amc-grid">
      <div class="amc-inputs" role="group" aria-label="Server costs in US dollars">
        <div class="amc-row"><strong>Cost inputs · USD</strong><button type="button" id="amc-reset">Reset</button></div>
        <div class="amc-presets" role="group" aria-label="Load example costs">
          ${presets.map(([name],i) => `<button type="button" data-example="${i}" aria-pressed="false">${name}</button>`).join('')}
        </div>
        <label for="amc-tier"><span>License plan</span>
          <select id="amc-tier"><option value="custom">Quoted price</option></select>
        </label>
        ${fields.map(([key,label]) => `<label for="amc-${key}"><span>${label}</span>
          <span class="amc-money"><span aria-hidden="true">${key === 'companies' ? '#' : '$'}</span>
          <input id="amc-${key}" type="number" autocomplete="off" required aria-describedby="amc-error"
          ${key === 'companies' ? 'inputmode="numeric" min="1" max="256" step="1"' : 'inputmode="decimal" min="' + (key === 'rate' ? 0.01 : 0) + '" max="9999999.99" step="0.01"'}></span></label>`).join('')}
        <p id="amc-error" role="alert" hidden></p>
        <p class="amc-note">Use one plan for all companies. The calculator uses the connected licensing limit of 256 companies per server. Test capacity separately. The new server example spreads $12,600 over 36 months. Set costs included in hosting to $0.</p>
      </div>
      <div class="amc-results" role="group" aria-label="Estimated comparison">
        <div id="amc-summary" role="status" aria-atomic="true">
          <span id="amc-label"></span><strong id="amc-year"></strong><span id="amc-month"></span>
        </div>
        <div id="amc-breakdown">
          <div class="amc-row"><span>Today per month</span><strong id="amc-before"></strong></div>
          <div class="amc-bar" aria-hidden="true"><i id="amc-today"></i></div>
          <div class="amc-row"><span>With AutoMinds per month</span><strong id="amc-after"></strong></div>
          <div class="amc-bar" aria-hidden="true"><i id="amc-local"></i></div>
          <div class="amc-line"></div>
          <div class="amc-row"><span id="amc-license-label">Monthly licenses</span><strong id="amc-licenses"></strong></div>
          <div class="amc-row"><span>One-time setup</span><strong id="amc-fees"></strong></div>
          <div class="amc-row"><span>First year with AutoMinds</span><strong id="amc-total"></strong></div>
          <div class="amc-row"><span>First year at today’s rate</span><strong id="amc-baseline"></strong></div>
          <p class="amc-note">Your break-even point is a current AI bill of <strong id="amc-threshold"></strong> per month at these costs.</p>
        </div>
      </div>
    </div>
    <div class="amc-foot"><strong>How this works</strong> · Year one includes 12 months of licenses and operating costs plus setup. Enterprise uses the starting rate. Enter a quote for government or custom deployments. Setup defaults to $0. Include any overlap with existing services in setup. Your figures stay in this tab.</div>`;

  const get = id => app.querySelector('#amc-' + id);
  const put = (id, value) => { get(id).textContent = value; };
  const buttons = [...app.querySelectorAll('[data-example]')];
  const tier = get('tier');
  let plans = [], selection = 'starter';
  const current = () => plans.find(p => p.id === selection);
  const fee = () => current()?.price ?? get('rate').value;
  const money = cents => (Math.abs(cents) / 100).toLocaleString('en-US',
    { style:'currency', currency:'USD', minimumFractionDigits:cents % 100 ? 2 : 0 });
  function calculate() {
    const costs = {};
    let valid = true, issue = '';
    fields.forEach(([key]) => {
      const field = get(key);
      const ok = field.validity.valid && Number.isFinite(field.valueAsNumber);
      field.setAttribute('aria-invalid',String(!ok));
      if (!ok) {
        valid = false;
        issue ||= key === 'companies' ? 'Enter a whole number of companies from 1 to '+field.max+' for one connected server.'
          : key === 'rate' ? 'Choose a plan or enter your quoted monthly price above $0, with up to two decimal places.'
          : 'Use $0 to $9,999,999.99 for each cost, with up to two decimal places.';
      }
      costs[key] = key === 'companies' ? field.valueAsNumber : Math.round(field.valueAsNumber * 100);
    });
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(valid &&
      fields.every(([key],j) => key === 'rate' || get(key).valueAsNumber === presets[i][1][j]))));
    put('error',issue);
    get('error').hidden = valid;
    get('breakdown').hidden = !valid;
    if (!valid) {
      put('label','Complete each cost to see the estimate.');
      put('year','');
      put('month','');
      return;
    }
    const { ongoing, licenses, firstYear, monthlyDelta, annualDelta } = estimate(costs);
    put('label',annualDelta < 0 ? 'Additional first-year cost' : annualDelta ? 'Estimated first-year savings' : 'Break-even in year one');
    put('year', money(annualDelta));
    get('year').classList.toggle('amc-loss',annualDelta < 0);
    put('month',monthlyDelta ? money(monthlyDelta) + (monthlyDelta > 0 ? ' less' : ' more') + ' per month before setup' : 'No monthly change before setup');
    put('before',money(costs.bill));
    put('after',money(ongoing));
    const max = Math.max(costs.bill,ongoing);
    get('today').style.width = (100 * costs.bill / max) + '%';
    get('local').style.width = (100 * ongoing / max) + '%';
    put('license-label',costs.companies + ' × ' + (current()?.name ?? 'Quoted') + ' · ' + money(costs.rate));
    put('licenses',money(licenses));
    put('fees',money(costs.setup));
    put('total',money(firstYear));
    put('baseline',money(costs.bill * 12));
    put('threshold',money(Math.ceil(firstYear / 12)));
  }
  function fill(values) {
    fields.forEach(([key],i) => { get(key).value = key === 'rate' ? fee() : values[i]; });
    calculate();
  }
  function applyPlan() {
    tier.value = current() ? selection : 'custom';
    get('rate').value = current()?.price ?? '';
    calculate();
  }
  document.addEventListener('am-catalog', event => {
    plans = event.detail.filter(p => p.price !== null);
    tier.replaceChildren(...plans.map(p => new Option(p.name + (p.id === 'enterprise' ? ' · from' : ''), p.id)),
      new Option('Quoted price', 'custom'));
    // Preserve any custom rate in progress across catalog updates and outages.
    if (selection === 'custom') tier.value = 'custom';
    else applyPlan();
  });
  tier.addEventListener('change', () => {
    selection = tier.value;
    applyPlan();
    if (selection === 'custom') get('rate').focus();
  });
  get('rate').addEventListener('input', () => { tier.value = selection = 'custom'; });
  buttons.forEach((button,i) => button.addEventListener('click',() => fill(presets[i][1])));
  get('reset').addEventListener('click',() => {
    selection = 'starter'; applyPlan(); fill(example);
  });
  app.addEventListener('input',event => { if (event.target !== tier) calculate(); });
  fields.forEach(([key],i) => { get(key).value = example[i] ?? ''; });
  put('label','Choose a plan or enter your quoted monthly price.');
  get('breakdown').hidden = true;
})();
