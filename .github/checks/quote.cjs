// This check runs entirely offline. Even the form destination is a local test response.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const origin='https://preview.invalid';
const plans=['starter','business','professional','enterprise','government'].map((id,i)=>({
  name:id,id,price:[149,249,449,799,null][i]
}));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try{
    const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:390,height:850}});
    page.setDefaultTimeout(5000);
    let attempts=0;const unexpected=[],errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const req=route.request(),u=new URL(req.url());
      if(req.method()==='POST'){
        if(u.origin!=='https://formsubmit.co'){unexpected.push('unexpected form host');return route.abort()}
        const body=req.postDataJSON();
        if(body.Plan!=='enterprise'||body.Companies!=='3'||body.Servers!=='1'||body.Organization!=='Sample team'||body.Local_updates)unexpected.push('incorrect quote details');
        attempts++;
        return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{success:attempts>1}});
      }
      if(u.origin!==origin||req.method()!=='GET')return route.abort();
      if(u.pathname==='/api/pricing')return route.fulfill({json:{plans,version:1,currency:'usd'}});
      const file=u.pathname==='/services'?'services.html':u.pathname.slice(1);
      if(!/^[\w./-]+$/.test(file)||file.includes('..')||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin+'/services?interest=local-ai&plan=enterprise&companies=3#contact');
    for(const [name,text] of Object.entries({name:'Sample',email:'team@example.invalid',company:'Sample team',message:'Sample quote only'}))
      await page.fill('#contact-form [name="'+name+'"]',text);
    const submit=()=>page.locator('#contact-btn').click();
    await page.evaluate(()=>document.getElementById('form-ts').value=String(Date.now()));
    await submit();
    assert.match(await page.innerText('#contact-error'),/two seconds/);
    assert.equal(attempts,0);
    await page.evaluate(()=>document.getElementById('form-ts').value=String(Date.now()-5000));
    await submit();await page.getByText(/could not confirm delivery/).waitFor();
    assert.equal(attempts,1);
    assert.equal(await page.inputValue('[name=message]'),'Sample quote only');
    assert.equal(await page.isEnabled('#contact-btn'),true);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await submit();await page.waitForSelector('#contact-success');
    assert.equal(attempts,2);
    assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
    console.log('Offline quote checks passed. Fast submit, recovery, terms, privacy choice and success.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
