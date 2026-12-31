(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const examplesInPractice={
    calls:'Example · A repair shop writes up each call twice. Try turning the dispatcher’s notes into a draft the service lead can approve.',
    quotes:'Example · A print shop retypes order details into a quote. Test a reusable form that flags missing measurements before pricing.',
    invoices:'Example · A contractor checks deliveries by hand. Match order numbers first and send only mismatches to the project lead.',
    reports:'Example · A branch manager copies weekly totals into a slide deck. Try linking the figures and drafting just the explanation.'
  };
  const examples = {
    calls: [24,15,8,'Client follow-ups',
      'Pick five fictional call summaries. Write down each promise, deadline and open question before drafting a reply.',
      'Try a draft from the notes. Have the account owner check every name, date and commitment before sending. Count every correction.'],
    quotes: [12,35,20,'Customer quotes',
      'Take five sample requests with a price list. Include a change in quantity and a missing measurement.',
      'Use a template to pull the scope into a draft. Recalculate totals separately. A person checks margins, exclusions and delivery dates before a quote goes out.'],
    invoices: [60,7,4,'Invoice checks',
      'Use five sample invoices with purchase orders. Include a duplicate and a price difference.',
      'Match order numbers and totals with a spreadsheet rule first. Use AI only to summarize exceptions. A person must approve payments. Stop if either exception slips through.'],
    reports: [2,90,45,'Weekly reports',
      'Take five prior reporting periods with identifying details removed. Save the source totals and list the changes that mattered.',
      'Calculate the totals in a spreadsheet. Draft the narrative from the results and check each number, comparison and caveat against the original.']
  };
  const inputs=[$('runs'),$('current'),$('target')];
  let edited=false;
  const duration=m=>[Math.floor(m/60) ? Math.floor(m/60).toLocaleString('en-US')+' hr':'', m%60 ? m%60+' min':''].filter(Boolean).join(' ')||'0 min';
  function render(){
    const [runs,current,target]=inputs.map(n=>n.valueAsNumber);
    const invalid=inputs.find(n=>!n.validity.valid || !Number.isSafeInteger(n.valueAsNumber));
    $('problem').hidden=!invalid;
    $('result').hidden=$('plan').hidden=!!invalid;
    inputs.forEach(el=>el.setAttribute('aria-invalid',String(!el.validity.valid)));
    if(invalid){
      const field=invalid.labels[0].textContent;
      $('problem').textContent=field+' — enter a whole number between 1 and '+invalid.max+'.';
      return;
    }
    const [, , , title,prepare,check]=examples[$('workflow').value];
    const a=runs*current, b=runs*target, diff=a-b;
    $('example').textContent=edited?'Your estimate':'Example';
    $('delta').textContent=diff===0?'No time change':duration(Math.abs(diff))+(diff>0?' less':' more');
    $('interpret').textContent=diff>0?'per week if your team meets the target.':diff<0?'per week. The proposed process takes longer.':'Both approaches take the same amount of time.';
    $('now-time').textContent=duration(a);
    $('goal-time').textContent=duration(b);
    $('before').value=100*a/Math.max(a,b);
    $('after').value=100*b/Math.max(a,b);
    $('math').textContent=runs.toLocaleString('en-US')+(runs===1?' task':' tasks')+' × '+Math.abs(current-target)+' min difference each';
    $('test-name').textContent=title;
    $('case-example').textContent=examplesInPractice[$('workflow').value];
    $('prepare').textContent=prepare;
    $('check').textContent=check;
    $('judge').textContent='Time each task through final review. '+(diff>0?'Aim for '+target+' min or less on average, with no new errors.':'Keep the current process unless the change improves quality enough to justify the time.')+' Compare results before giving the team access.';
  }
  function reset(){
    const preset=examples[$('workflow').value];
    inputs.forEach((n,i)=>n.value=preset[i]);
    edited=false;
    render();
  }
  inputs.forEach(n=>n.addEventListener('input',()=>{edited=true;render()}));
  $('workflow').addEventListener('change',()=>edited?render():reset());
  $('reset').addEventListener('click',reset);
  $('save').addEventListener('click',()=>window.print());
  window.addEventListener('pageshow',()=>{const preset=examples[$('workflow').value];edited=inputs.some((e,i)=>e.valueAsNumber!==preset[i]);render()});
  render();
})();
