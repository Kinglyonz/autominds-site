// node --test api/_tests/pricing.test.cjs
// Optional browser test with PLAYWRIGHT_PATH set to the local playwright install.
const test = require('node:test');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {readFileSync} = require('node:fs');
const handler = require('../pricing.js');
const root = resolve(__dirname,'../..');
function catalog() {
  const rows = [
    ['starter','Starter',149,10], ['business','Business',249,25],
    ['professional','Professional',449,50], ['enterprise','Enterprise',799,100],
    ['government','Government',null,null]
  ];
  return {version:1,currency:'usd',plans:rows.map(([id,name,price,maxUsers]) => ({id,name,price,maxUsers}))};
}
async function request(method='GET') {
  const response = {
    setHeader(key, value) {this[key] = value;},
    status(status) {this.code = status; return this;},
    json(value) {this.body = value;}
  };
  await handler({method, headers:{cookie:'private'},query:{company:'private'}}, response);
  return response;
}
test('public proxy uses only the portal and strips unrelated properties', async t => {
  const data = catalog();
  data.account = 'private';
  data.plans[0].stripeId = 'private';
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    assert.equal(url,'https://app.autominds.org/api/pricing');
    assert.equal(opts.redirect,'error');
    assert.deepEqual(opts.headers,{Accept:'application/json'});
    return Response.json(data);
  });
  const response = await request();
  assert.equal(response.code,200);
  assert.deepEqual(response.body,catalog());
  assert.match(response['Cache-Control'],/no-store/);
  assert.equal(response['Vercel-CDN-Cache-Control'],'no-store');
  assert.equal((await request('POST')).code,405);
});
test('missing, invalid or unreachable rates never produce a fallback price',async t => {
  let data = catalog();
  const spy = t.mock.method(globalThis,'fetch',async()=>Response.json(data));
  for (const amend of [
    d => {d.version = null;}, d => {d.currency = 'eur';}, d => d.plans.pop(),
    d => {d.plans[1] = d.plans[0];}, d => {d.plans[1].maxUsers = 10;},
    d => {d.plans[0].price = 100.001;}, d => {d.plans[4].price = 3;}
  ]) {
    data = catalog();
    amend(data);
    assert.equal((await request()).code,503);
  }
  spy.mock.mockImplementation(async()=>{throw Error('private')});
  const response = await request();
  assert.equal(response.code,503);
  assert.equal(JSON.stringify(response.body).includes('private'),false);
});
test('plan cards, calculator, quote selection and outage handling across themes', {
  skip: !process.env.PLAYWRIGHT_PATH
},async t => {
  const browser = await require(process.env.PLAYWRIGHT_PATH).chromium.launch({headless:true});
  t.after(()=>browser.close());
  const page = await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  let data = catalog();
  const security = require('../../vercel.json').headers[0].headers[0].value;
  await page.route('**/*',route=>{
    const {origin,pathname} = new URL(route.request().url());
    if (origin !== 'https://autominds.org' || route.request().method() !== 'GET') return route.abort();
    if (pathname === '/api/pricing') return route.fulfill({json:data,status:data ? 200 : 503});
    if (pathname === '/local-ai' || pathname === '/services') return route.fulfill({
      path:resolve(root,pathname.slice(1)+'.html'),
      headers:pathname === '/local-ai'?{'Content-Security-Policy':security}:{}
    });
    if (pathname.startsWith('/assets/')) return route.fulfill({path:resolve(root,pathname.slice(1))});
    return route.abort();
  });
  const by = selector=>page.locator(selector);
  const show = async () => {
    const done = page.waitForResponse('https://autominds.org/api/pricing');
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await done;
  };
  await page.goto('https://autominds.org/local-ai#pricing');
  await page.getByText('From $799',{exact:true}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const checkWidth = async width=>{
    await page.setViewportSize({width,height:900});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow at '+width);
  };
  for (const theme of ['dark','light']) {
    if (theme === 'light') await by('[data-theme-toggle]').click();
    for (const width of [320,390,640,820,1041,1270,1440]) {
      await checkWidth(width);
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.prices article, .prices a, .amount, #cost-app')]
        .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[],theme+' '+width);
    }
  }
  await by('#amc-tier').selectOption('business');
  await by('button[data-example="2"]').click();
  assert.equal(await by('#amc-licenses').innerText(),'$747');
  data.version++;
  data.plans[1].price = 217.50;
  await show();
  await page.getByText('$217.50',{exact:true}).waitFor();
  assert.equal(await by('#amc-licenses').innerText(),'$652.50');
  await by('#amc-rate').fill('110');
  assert.equal(await by('#amc-tier').inputValue(),'custom');
  data = null;
  await show();
  await by('#price-status').filter({hasText:'unavailable'}).waitFor();
  assert.equal(await by('#amc-licenses').innerText(),'$330');
  assert.deepEqual(await by('[data-rate]').allTextContents(), Array(4).fill('By quote'));
  data = catalog();
  await show();
  await page.getByText('From $799',{exact:true}).waitFor();
  await page.getByRole('link',{name:'Request a Business quote'}).click();
  await page.getByText('$249 / month',{exact:true}).waitFor();
  assert.equal(await by('#inquiry-tier').inputValue(),'business');
  for (const width of [320,390,820,1440]) await checkWidth(width);
  await by('#inquiry-tier').selectOption('government');
  assert.equal(await by('#inquiry-rate').innerText(),'Custom quote');
  await by('#inquiry-tier').selectOption('enterprise');
  assert.equal(await by('#inquiry-rate').innerText(),'From $799 / month');
  assert.deepEqual(errors,[]);
});
