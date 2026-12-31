(() => {
  'use strict';
  const app = document.getElementById('cost-app');
  if (!app) return;

  // Keep the same integer-cent calculation as the private AutoMinds estimator.
  function estimate({bill, retained, hardware, power, labor}) {
    const overhead = hardware + power + labor;
    const ongoing = overhead + retained + 19900;
    const pilot = bill + overhead + 75000;
    const firstYear = pilot + 11 * ongoing;
    return { ongoing, pilot, firstYear, monthlyDelta:bill - ongoing, annualDelta:12 * bill - firstYear };
  }

  const fields = [
    ['bill','Current AI bill'],
    ['retained','Cloud services you keep'],
    ['hardware','Server cost per month'],
    ['power','Electricity and cooling'],
    ['labor','Extra labor and review']
  ];
  const presets = [
    ['Existing server', [900,150,0,55,100]],
    ['New server', [900,150,350,55,100]]
  ];
  const example = [900,150,175,55,100];

  app.innerHTML = `
    <div class="amc-grid">
      <div class="amc-inputs" role="group" aria-label="Monthly costs in US dollars">
        <div class="amc-row"><strong>Monthly costs · USD</strong><button type="button" id="amc-reset">Reset</button></div>
        <div class="amc-presets" role="group" aria-label="Load example costs">
          ${presets.map(([name],i) => `<button type="button" data-example="${i}" aria-pressed="false">${name}</button>`).join('')}
        </div>
        ${fields.map(([key,label]) => `<label for="amc-${key}"><span>${label}</span>
          <span class="amc-money"><span aria-hidden="true">$</span><input id="amc-${key}" type="number" inputmode="decimal"
          autocomplete="off" min="0" max="9999999.99" step="0.01" required aria-describedby="amc-error"></span></label>`).join('')}
        <p id="amc-error" role="alert" hidden>Use $0 to $9,999,999.99 for each cost, with up to two decimal places.</p>
        <p class="amc-note">Examples use $0 for an existing server or $12,600 spread over 36 months for a new one. Adjust each cost to fit your setup.</p>
      </div>
      <div class="amc-results" role="group" aria-label="Estimated comparison">
        <div id="amc-summary" role="status" aria-atomic="true">
          <span id="amc-label"></span><strong id="amc-year"></strong><span id="amc-month"></span>
        </div>
        <div id="amc-breakdown">
          <div class="amc-row"><span>Today per month</span><strong id="amc-before"></strong></div>
          <div class="amc-bar" aria-hidden="true"><i id="amc-today"></i></div>
          <div class="amc-row"><span>After the pilot per month</span><strong id="amc-after"></strong></div>
          <div class="amc-bar" aria-hidden="true"><i id="amc-local"></i></div>
          <div class="amc-line"></div>
          <div class="amc-row"><span>Pilot month total</span><strong id="amc-pilot"></strong></div>
          <div class="amc-row"><span>First year with AutoMinds</span><strong id="amc-total"></strong></div>
          <div class="amc-row"><span>First year at today’s rate</span><strong id="amc-baseline"></strong></div>
          <p class="amc-note">To break even in year one, your current AI bill needs to be at least <strong id="amc-threshold"></strong> per month at these costs.</p>
        </div>
      </div>
    </div>
    <div class="amc-foot"><strong>How this works</strong> · Month one includes your full cloud bill and a $750 pilot. Months 2–12 include $199 per month for one server plus retained cloud services. Server, power and extra labor count every month. These estimates stay in this tab.</div>`;

  const get = id => app.querySelector('#amc-' + id);
  const put = (id, value) => { get(id).textContent = value; };
  const buttons = [...app.querySelectorAll('[data-example]')];
  const money = cents => (Math.abs(cents) / 100).toLocaleString('en-US',
    { style:'currency', currency:'USD', minimumFractionDigits:cents % 100 ? 2 : 0 });
  function calculate() {
    const costs = {};
    let valid = true;
    fields.forEach(([key]) => {
      const field = get(key);
      const ok = field.validity.valid && Number.isFinite(field.valueAsNumber);
      field.setAttribute('aria-invalid',String(!ok));
      if (!ok) valid = false;
      costs[key] = Math.round(field.valueAsNumber * 100);
    });
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(valid &&
      fields.every(([key],j) => costs[key] === presets[i][1][j] * 100))));
    get('error').hidden = valid;
    get('breakdown').hidden = !valid;
    if (!valid) {
      put('label','Complete each cost to see the estimate.');
      put('year','');
      put('month','');
      return;
    }
    const { ongoing, pilot, firstYear, monthlyDelta, annualDelta } = estimate(costs);
    put('label',annualDelta < 0 ? 'Additional first-year cost' : annualDelta ? 'Estimated first-year savings' : 'Break-even in year one');
    put('year', money(annualDelta));
    get('year').classList.toggle('amc-loss',annualDelta < 0);
    put('month',monthlyDelta ? money(monthlyDelta) + (monthlyDelta > 0 ? ' less' : ' more') + ' per month after the pilot' : 'No monthly change after the pilot');
    put('before',money(costs.bill));
    put('after',money(ongoing));
    const max = Math.max(costs.bill,ongoing);
    get('today').style.width = (100 * costs.bill / max) + '%';
    get('local').style.width = (100 * ongoing / max) + '%';
    put('pilot',money(pilot));
    put('total',money(firstYear));
    put('baseline',money(costs.bill * 12));
    // The current cloud bill is paid in parallel during the first month.
    put('threshold',money(Math.ceil((firstYear - costs.bill) / 11)));
  }
  function fill(values) {
    fields.forEach(([key],i) => { get(key).value = values[i]; });
    calculate();
  }
  buttons.forEach((button,i) => button.addEventListener('click',() => fill(presets[i][1])));
  get('reset').addEventListener('click',() => fill(example));
  app.addEventListener('input',calculate);
  fill(example);
})();
