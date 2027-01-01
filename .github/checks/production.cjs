// Run against the public production domain only. No authentication or form posts.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const base = 'https://autominds.org';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const sitemap = fs.readFileSync('sitemap.xml','utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/autominds\.org(\/[^<]*)<\/loc>/g)].map(m=>m[1]);
for (const required of ['/','/local-ai','/workspace','/model','/local-ai/features','/consulting','/scorecard','/services']) {
  assert(paths.includes(required),required+' is missing from the sitemap');
}
async function match(route, file) {
  const r=await fetch(base+route, {redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
  if(r.status!==200)throw Error(route+' returned HTTP '+r.status);
  const expected=fs.readFileSync(file);
  const served=Buffer.from(await r.arrayBuffer());
  const same=expected.equals(served) || (/\.(html|css|js|txt|xml|svg)$/.test(file) &&
    expected.toString().replaceAll('\r\n','\n')===served.toString().replaceAll('\r\n','\n'));
  if(!same)throw Error('Production file differs from this revision: '+route);
  if(route==='/workspace'||route==='/scorecard')assert.match(r.headers.get('content-security-policy')||'',/connect-src 'none'/);
}
async function release() {
  const assets=new Set(['robots.txt','llms.txt','assets/am-local/notes-tools.js','assets/am-local/model.js',
    'assets/am-local/runtime/wllama-4.1.0.js','assets/am-local/runtime/wllama-4.1.0.wasm']);
  const files=paths.map(path=>[path,path==='/'?'index.html':path.slice(1)+'.html']);
  for(const [,file] of files){
    for(const m of fs.readFileSync(file,'utf8').matchAll(/(?:src|href)="\/(assets\/(?:company|am-local)\/[\w.-]+)(?:[?#][^"]*)?"/g)) assets.add(m[1]);
  }
  for(const name of assets)files.push(['/'+name,name]);
  for(let attempt=0;;attempt++){
    try{
      await match('/sitemap.xml','sitemap.xml');
      for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(([url,file])=>match(url,file)));
      console.log('Production matches',paths.length,'pages and',assets.size+1,'supporting files.');
      return;
    }catch(e){
      if(attempt>=18) throw e;
      console.log('Waiting for deployment:',e.message);
      await pause(10000);
    }
  }
}
async function visit(browser,width) {
  const c=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
    const issues=[];
    c.on('page',p=>p.on('pageerror',e=>issues.push(e.message)));
    let resume;
    const gate=new Promise(resolve=>{resume=resolve});
    await c.route('**/*',async r=>{
      const req=r.request();
      if(req.method()!=='GET'||!req.url().startsWith(base+'/')){
        issues.push('Unexpected request to '+new URL(req.url()).origin);
        return r.abort();
      }
      if(req.url()===base+'/assets/am-local/notes-tools.js')await gate;
      return r.continue();
    });
    const p=await c.newPage();
    p.setDefaultTimeout(18000);
    const load=async path=>{
      const r=await p.goto(base+path);
      assert.equal(r.status(),200,path);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Overflow on '+path);
    };
    const run=async selector=>{
      await p.locator(selector).click();
      await p.waitForURL(base+'/workspace');
      await p.locator('[data-example="actions"]').click();
      await p.locator('#send').click();
      await p.locator('#thread .assistant').waitFor();
      assert.match(await p.innerText('#thread .assistant'),/☐/);
    };
    // A low-bandwidth visitor must never hit a sample button with no handler yet.
    try{
      await p.goto(base+'/workspace',{waitUntil:'commit'});
      await p.locator('#sample').waitFor();
      assert.equal(await p.locator('[data-example="call"]').isEnabled(),false);
    }finally{resume()}
    await p.locator('[data-example="call"]').click();
    await p.locator('#send').click();
    await p.locator('#thread .assistant').waitFor();
    await load('/');
    assert(await p.locator('header a[href="/workspace"]').isVisible());
    await run('.flagship.local');
    const pop = p.waitForEvent('popup');
    await p.locator('#local-model').click();
    const model=await pop;
    await model.locator('#choose').waitFor();
    assert.equal(model.url(),base+'/model');
    await model.close();
    await load('/local-ai');
    await run('header a[href="/workspace"]');
    await load('/local-ai');
    await p.waitForFunction(()=>document.querySelector('[data-rate="business"]')?.textContent.includes('$'));
    const pricing=await p.innerText('#pricing');
    assert.match(pricing,/51–100 users/);
    assert(!pricing.includes('100+ users'));
    assert.equal(await p.getAttribute('#amc-companies','max'),'256');
    assert.equal(await p.locator('#hosting,#renewals').count(),2);
    await p.locator('header a[href="/local-ai/features"]').click();
    await p.locator('#company-count:enabled').waitFor();
    await p.fill('#company-count','256');
    assert.match(await p.innerText('#license-math'),/256 licenses/);
    for(const invalid of ['257','1001','1.5','0','']){
      await p.fill('#company-count',invalid);
      assert.equal(await p.getAttribute('#quote','href'),null);
      assert.equal(await p.getAttribute('#company-count','aria-invalid'),'true');
    }
    await p.fill('#company-count','3');
    await p.locator('#more').click();
    await p.locator('#license-tier').selectOption('business');
    assert.match(await p.innerText('#license-math'),/4 licenses/);
    await p.locator('#quote').click();
    await p.waitForURL(url=>url.pathname==='/services'&&url.searchParams.get('interest')==='local-ai',{waitUntil:'domcontentloaded'});
    await p.waitForLoadState('domcontentloaded');
    await p.locator('#inquiry-tier').waitFor();
    assert.equal(await p.inputValue('[name=companies]'),'4');
    assert.equal(await p.inputValue('#inquiry-tier'),'business');
    await p.fill('[name=companies]','257');
    assert.match(await p.innerText('#inquiry-capacity'),/at least 2 servers/);
    await load('/services?interest=local-ai&plan=capacity#contact');
    await p.waitForFunction(()=>document.querySelector('#inquiry-tier')?.value==='enterprise');
    await load('/services?interest=local-ai&plan=deployment#contact');
    await p.waitForFunction(()=>document.querySelector('#inquiry-tier')?.value==='deployment');
    for(const path of ['/privacy','/terms']){
      await load(path);
      assert(await p.isVisible('#local'));
      assert(!(await p.locator('#email').evaluate(e=>e.open)));
      await p.locator('#email summary').click();
      assert(await p.locator('#email h3').first().isVisible());
      await p.locator('[data-theme-toggle]').click();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await load('/workspace');
    await p.waitForSelector('#message:enabled');
    await p.selectOption('#mode','reply');
    await p.fill('#message','Maya will send the estimate by Tuesday. Correction: Maya will send the estimate by Thursday instead. Do not dispatch a crew.');
    await p.click('#send');
    const corrected=await p.innerText('#thread .assistant>div');
    assert.match(corrected,/Thursday/);
    assert.match(corrected,/Do not dispatch/);
    assert.doesNotMatch(corrected,/Tuesday/);
    for(const task of ['actions','call','brief','reply']){
      await load('/local-ai/features');
      await p.locator('.samples a[href="/workspace#'+task+'"]').click();
      await p.waitForURL(base+'/workspace#'+task);
      await p.locator('#thread .assistant').waitFor();
      assert.equal(await p.inputValue('#mode'),task);
      assert((await p.innerText('#thread .assistant')).trim().length>20);
    }
    await load('/local-ai/features');
    await p.locator('#models summary').click();
    await p.locator('#models a[href="/local-ai#gemma"]').click();
    await p.locator('#gemma[open] .model-checks').waitFor();
    assert.equal(await p.locator('.model-checks dt').count(),5);
    await load('/consulting');
    await p.selectOption('#workflow','invoices');
    assert.equal(await p.innerText('#delta'),'3 hr less');
    await p.locator('#marketing a[href="/scorecard"]').click();
    await p.waitForFunction(()=>document.getElementById('summary')?.innerText.trim().length>4);
    assert.match(await p.innerText('#summary'),/\$80 less/);
    const entries=p.locator('#channels .entry');
    const edit=(row,key,value)=>entries.nth(row).locator('[data-field="'+key+'"]').fill(value);
    await edit(0,'customers','10');
    await edit(0,'cost','200.45');
    await edit(1,'customers','2');
    await edit(1,'cost','40.09');
    assert.match(await p.innerText('#summary'),/tie/);
    assert.deepEqual(await p.locator('.amount strong').allInnerTexts(),['$20.05','$20.05']);
    await p.click('#add');
    await edit(2,'name','Print ads');
    await edit(2,'customers','4');
    await edit(2,'cost','80.18');
    assert.match(await p.innerText('#insight'),/Search ads.*Partner referrals.*Print ads/);
    await edit(2,'leads','3');
    assert(await p.isDisabled('#print'));
    await p.click('#reset');
    assert.equal(await entries.count(),2);
    assert(await p.isEnabled('#print'));
    await p.locator('a[href*="focus=marketing"]').first().click();
    await p.waitForURL(url=>url.pathname==='/services'&&url.searchParams.get('focus')==='marketing',{waitUntil:'domcontentloaded'});
    await p.waitForLoadState('domcontentloaded');
    await p.locator('#contact-form').waitFor();
    assert.match(await p.inputValue('[name=subject]'),/campaign/);
    assert.deepEqual(issues,[]);
    console.log(width+'px passed. Workspace, example, model picker, licenses, audit, scorecard and inquiry pages.');
  }finally{await c.close()}
}
(async()=>{
  await release();
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
  try{for(const width of [390,1366])await visit(b,width)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
