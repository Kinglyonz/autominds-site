(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const count = $('company-count'), select = $('license-tier');
  const money = n => n.toLocaleString('en-US', {style:'currency',currency:'USD',minimumFractionDigits:n%1?2:0});
  let rates=[], selection='starter';
  function update() {
    const n=count.valueAsNumber;
    const plan=rates.find(item=>item.id===selection);
    const valid=count.validity.valid && Number.isSafeInteger(n);
    $('less').disabled=!plan || n<=1;
    $('more').disabled=!plan || n>=Number(count.max);
    $('license-total').textContent=plan && valid
      ? (plan.id==='enterprise'?'From ':'')+money(Math.round(plan.price*100)*n/100)+' / mo'
      : plan?'Check company count':'By quote';
    $('license-math').textContent=!plan?'Live rates are unavailable. Request the current price.':valid
      ? n.toLocaleString('en-US')+(n===1?' license':' licenses')+' × '+money(plan.price)+' on one server'
      : 'Enter a whole number between 1 and 1,000.';
    $('quote').href='/services?interest=local-ai'+(plan?'&plan='+plan.id:'')+(valid?'&companies='+n:'')+'#contact';
  }
  $('less').onclick=()=>{count.stepDown();update()};
  $('more').onclick=()=>{count.stepUp();update()};
  count.addEventListener('input',update);
  select.addEventListener('change',()=>{selection=select.value;update()});
  document.addEventListener('am-catalog',event=>{
    rates=event.detail.filter(p=>p.price!==null);
    count.disabled=select.disabled=!rates.length;
    select.replaceChildren(...(rates.length?rates.map(p=>new Option(p.name+(p.id==='enterprise'?' · from ':' · ')+money(p.price),p.id)):[new Option('Pricing unavailable','')]));
    if(rates.length)select.value=selection;
    update();
  });
})();
