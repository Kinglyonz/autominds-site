(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const channels = $('channels');
  const example = [
    {name:'Search ads',cost:600,leads:40,customers:3,revenue:1800},
    {name:'Partner referrals',cost:600,leads:20,customers:5,revenue:3000}
  ];
  const asUsd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
  const dollars = value => value > 0 && value < .01 ? '<$0.01' : asUsd.format(value);
  const percent = value => value > 0 && value < .001 ? '<0.1%' :
    value < 1 && value > .999 ? '>99.9%' : value.toLocaleString('en-US',{style:'percent',maximumFractionDigits:1});
  const rows = () => [...channels.children];
  const names = {cost:'Cost',leads:'Leads',customers:'New customers',revenue:'Revenue'};
  let edited = false;

  function append(values = {}) {
    const row = $('channel').content.firstElementChild.cloneNode(true);
    for (const input of row.querySelectorAll('input')) input.value = values[input.dataset.field] ?? '';
    row.querySelector('button').addEventListener('click',() => {
      if (rows().length <= 2) return;
      const focus = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      edited = true;
      render();
      focus.querySelector('input').focus();
    });
    channels.append(row);
    return row;
  }

  function read(row,index,all) {
    const fields = Object.fromEntries([...row.querySelectorAll('input')].map(input => [input.dataset.field,input]));
    const values = {};
    const label = 'Channel '+(index+1);
    fields.name.placeholder = label;
    const name = fields.name.value.trim() || label;
    row.querySelector('legend').textContent = label;
    const remove = row.querySelector('button');
    remove.disabled = all.length <= 2;
    remove.setAttribute('aria-label','Remove '+name);
    const error = row.querySelector('.error');
    error.id = 'error-'+index;
    let message = '';
    function flag(input,description) {
      input.setAttribute('aria-invalid','true');
      input.setAttribute('aria-describedby',error.id);
      message ||= description;
    }
    for (const input of Object.values(fields)) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
    for (const key of Object.keys(names)) {
      const input = fields[key];
      const value = input.valueAsNumber;
      if (!input.validity.valid || (input.value && !Number.isFinite(value))) {
        const kind = input.step === '1' ? 'whole numbers' : 'amounts with up to two decimal places';
        flag(input,names[key]+' must use '+kind+' from 0 to 999,999,999.');
      }
      values[key] = input.value ? value : null;
    }
    const {cost,leads,customers,revenue} = values;
    if (customers !== null && leads !== null && customers > leads) {
      flag(fields.customers,'New customers cannot exceed leads for the same group.');
    }
    if ((customers === 0 || leads === 0) && revenue > 0) {
      flag(fields.revenue,'Include only revenue from new customers in this group.');
    }
    if (all.some((other,i) => i!==index &&
        (other.querySelector('input').value.trim() || 'Channel '+(i+1)).toLowerCase()===name.toLowerCase())) {
      flag(fields.name,'Give each channel a different name.');
    }
    error.textContent = message;
    error.hidden = !message;
    return {
      name,leads,customers,error:!!message,
      acquisition: !message && customers>0 && cost!==null ? cost/customers : null,
      close: !message && leads>0 && customers!==null ? customers/leads : null,
      multiple: !message && cost>0 && revenue!==null ? revenue/cost : null
    };
  }

  function summary(results,ranked) {
    if (results.some(r=>r.error)) return ['Check the highlighted entries.','Correct the figures above to compare every channel.'];
    const missing = results.filter(r=>r.acquisition===null && r.customers!==0).length;
    if (missing) return ['Some figures are missing.','Enter cost and new paying customers for each channel to compare them.'];
    if (!ranked.length) return ['No new customers yet.','There’s no acquisition cost to compare until a lead becomes a paying customer.'];
    const [first,next] = ranked;
    const zero = results.length-ranked.length;
    const note = zero ? ' '+zero+(zero===1?' channel had':' channels had')+' no new customers.' : '';
    if (!next) return [first.name+' was the only channel with sales.',dollars(first.acquisition)+' per new customer.'+note];
    const diff = next.acquisition-first.acquisition;
    if (diff===0) {
      return ['The lowest cost is a tie.',first.name+' and '+next.name+' each cost '+dollars(first.acquisition)+' per new customer.'+note];
    }
    if (diff<.005 || dollars(first.acquisition)===dollars(next.acquisition)) {
      return ['The two lowest costs are nearly equal.',first.name+' and '+next.name+' differ by less than one cent per new customer.'+note];
    }
    const fewer = first.leads!==null && next.leads!==null && first.leads<next.leads && first.customers>next.customers;
    return [first.name+' cost '+dollars(diff)+' less per customer.',
      'Compared with '+next.name+', '+first.name+(fewer?' brought in more buyers from fewer leads.':' had a lower acquisition cost.')+note];
  }

  function render() {
    const results = rows().map(read);
    const ranked = results.filter(r=>r.acquisition!==null).sort((a,b)=>a.acquisition-b.acquisition);
    const topCost = ranked.at(-1)?.acquisition || 1;
    const [headline,explanation] = summary(results,ranked);
    $('summary').textContent = headline;
    $('insight').textContent = explanation;
    $('add').disabled = results.length >= 8;
    $('mode').textContent = edited ? 'Your comparison' : 'Fictional example';
    $('basis').textContent = (edited?'Comparison':'Fictional example')+' · '+($('period').value.trim() || 'Period unspecified');
    $('print').disabled = results.some(r=>r.error);
    const cards = [...ranked,...results.filter(r=>r.acquisition===null)].map(r => {
      const card = $('result').content.firstElementChild.cloneNode(true);
      card.querySelector('h3').textContent = r.name;
      card.querySelector('.amount strong').textContent = r.error ? 'Check entry' :
        r.customers===0 ? 'No buyers' : r.acquisition===null ? '—' : dollars(r.acquisition);
      card.querySelector('.close strong').textContent = r.close===null ? '—' : percent(r.close);
      card.querySelector('.return strong').textContent = r.multiple===null ? '—' : dollars(r.multiple);
      const meter = card.querySelector('meter');
      meter.value = 100*(r.acquisition||0)/topCost;
      meter.hidden = r.acquisition===null;
      return card;
    });
    $('ranking').replaceChildren(...cards);
  }
  function reset(blank) {
    edited = blank;
    $('period').value = blank ? '' : 'Last full month';
    channels.replaceChildren();
    (blank ? [{},{}] : example).forEach(append);
    render();
  }
  $('add').addEventListener('click',() => {
    if (channels.children.length>=8) return;
    edited=true;
    const row=append();
    render();
    row.querySelector('input').focus();
  });
  $('tool').addEventListener('input',()=>{edited=true;render()});
  $('reset').addEventListener('click',()=>reset(false));
  $('clear').addEventListener('click',()=>{reset(true);$('period').focus()});
  $('print').addEventListener('click',()=>window.print());
  reset(false);
  $('tool').hidden = false;
})();
