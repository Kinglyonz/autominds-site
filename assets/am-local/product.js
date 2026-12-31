(() => {
  const el=id=>document.getElementById(id);
  const call=[el('input-text').textContent,el('instruction').textContent,Array.from(el('output-text').children,p=>p.textContent),el('review-text').textContent];
  const cases={call,
    report:[
      'In June, Northline answered 1,240 tickets versus 1,100 in May. Median response time fell from 40 to 26 minutes. Weekend coverage is still limited. A two-week trial of Saturday shifts starts July 8. No budget has been approved for a permanent change.',
      'Write a three-line summary for a director covering results, risks and the next step.',
      ['Results: May to June saw 1,100 and 1,240 tickets answered respectively, with response times dropping from 40 to 26 minutes.','Risks: Weekend coverage remains limited, and no budget has been approved for permanent Saturday shifts.','Next step: A two-week trial of Saturday shifts begins July 8.'],
      'Check the numbers against the report. The trial has a start date, but permanent funding is still unapproved.'
    ],
    reply:[
      'Alex tested the new dashboard. The export issue is resolved. The analytics view is still under review. We will send another update by Thursday.',
      'Draft a short thank-you email. Avoid promising a release date.',
      ['Subject: Update on New Dashboard Testing','Hi Alex,','Thank you for testing the new dashboard. We’re glad to hear that the export issue has been resolved. The analytics view is still under review, and we will send you another update by Thursday.','Best,\n[Your Name]'],
      'Check the commitment. Thursday is an update deadline. Review and sign the draft before sending it yourself.'
    ]};
  const buttons=[...document.querySelectorAll('[data-case]')];
  for(const button of buttons)button.addEventListener('click',()=>{
    const [source,prompt,lines,review]=cases[button.dataset.case];
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    el('input-text').textContent=source;
    el('instruction').textContent=prompt;
    el('review-text').textContent=review;
    el('output-text').replaceChildren(...lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
  });
  el('print').onclick=()=>{
    const invalid=document.querySelector('#cost-app input:invalid');
    if(invalid){invalid.focus();invalid.reportValidity();return;}
    window.print();
  };
  const reveal=()=>{
    const target=el(location.hash.slice(1));
    if(target?.tagName==='DETAILS')target.open=true;
  };
  window.addEventListener('hashchange',reveal);
  document.querySelectorAll('a[href="#license"],a[href="#data-use"]').forEach(link=>{
    link.addEventListener('click',()=>{el(link.hash.slice(1)).open=true;});
  });
  reveal();
})();
