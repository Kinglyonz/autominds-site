(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const count = $('company-count'), select = $('license-tier'), quote = $('quote');
  const money = n => n.toLocaleString('en-US', {style:'currency',currency:'USD',minimumFractionDigits:n%1?2:0});
  let rates=[], selection='starter';
  function update() {
    const n=count.valueAsNumber;
    const plan=rates.find(item=>item.id===selection);
    const valid=Number.isSafeInteger(n) && n>=Number(count.min) && n<=Number(count.max);
    count.setAttribute('aria-invalid',String(!valid));
    $('less').disabled=n<=1;
    $('more').disabled=n>=Number(count.max);
    if(!valid){
      $('license-total').textContent='Check company count';
      $('license-math').textContent='Enter a whole number between 1 and '+count.max+' for one connected server.';
      quote.removeAttribute('href');
      quote.setAttribute('aria-disabled','true');
      return;
    }
    $('license-total').textContent=plan
      ? (plan.id==='enterprise'?'From ':'')+money(Math.round(plan.price*100)*n/100)+' / mo'
      : 'By quote';
    $('license-math').textContent=plan
      ? n.toLocaleString('en-US')+(n===1?' license':' licenses')+' × '+money(plan.price)+' on one server'
      : 'Live rates are unavailable. Request the current price.';
    quote.removeAttribute('aria-disabled');
    quote.href='/services?interest=local-ai'+(plan?'&plan='+plan.id:'')+'&companies='+n+'#contact';
  }
  $('less').onclick=()=>{count.stepDown();update()};
  $('more').onclick=()=>{count.stepUp();update()};
  count.addEventListener('input',update);
  select.addEventListener('change',()=>{selection=select.value;update()});
  document.addEventListener('am-catalog',event=>{
    rates=event.detail.filter(p=>p.price!==null);
    count.disabled=false;
    select.disabled=!rates.length;
    select.replaceChildren(...(rates.length?rates.map(p=>new Option(p.name+(p.id==='enterprise'?' · from ':' · ')+money(p.price),p.id)):[new Option('Pricing unavailable','')]));
    if(rates.length)select.value=selection;
    update();
  });
})();
