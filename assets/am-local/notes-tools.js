// Extractive browser tools. All names, dates, amounts and claims stay in source wording.
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', {granularity:'sentence'}) : null;

function sentences(text) {
  return text.split(/\r?\n/).flatMap(raw => {
    const line = raw.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '');
    if (!line) return [];
    return segmenter
      ? Array.from(segmenter.segment(line), item => item.segment.trim())
      : line.split(/(?<=[.!?])\s+(?=[A-Z])/);
  }).filter(Boolean);
}

const correction = /\b(?:cancel(?:l)?ed|withdrawn|rescinded|no longer required|called off|correction|on hold)\b/i;
const open = /\?|\b(?:might|could|may need|pending|proposed|suggested|unless|if|unassigned|unresolved|nobody|no one|tentative|unclear|limited|blocked|delayed|risk|waiting|awaiting|under review|no budget|no approval|without approval|not yet|has not|have not|will not|should not|do not|won['’]t|don['’]t|can['’]t|isn['’]t|hasn['’]t|TBD)\b/i;
const commitment = /\b(?:will|agreed to|committed to|assigned to|responsible for|shall|owns|needs? to|must)\b|['’]ll\b/i;
const task = /^(?:\[\s*\]\s*|(?:action(?: item)?|task|todo|to-do|next steps?)\s*[:–-]|(?:please\s+)?(?:book|send|check|confirm|prepare|schedule|review|draft|update|follow up|call|contact|compare|build|test|share|find|create|research|finish|ask|email|submit|arrange|verify|set up|look at|add|design|publish|rebrand)\b)/i;
const status = /\b(?:approved|denied|rejected|agreed|decided|authorized|authorised|signed|resolved|completed|confirmed|selected|chose|delivered|finished|closed|accepted|declined|decision)\b/i;

function classify(line, index, all) {
  if (open.test(line) || correction.test(line) || correction.test(all[index+1] || '') ||
      /\b(?:not approved|not authorized|not assigned|no longer|never agreed|not to|not going to|no commitment)\b/i.test(line)) return 'review';
  if (/^\s*(?:☑|✓|✔|\[x\])|\b(?:already done|completed)\b/i.test(line)) return 'status';
  if (/\b(?:traffic|prices?|costs?|sales|volume|revenue|demand|usage|spending) will\b/i.test(line)) return 'context';
  if (commitment.test(line) || task.test(line)) return 'action';
  if (status.test(line)) return 'status';
  if (/\b(?:starts?|begins?|scheduled for|due on)\b/i.test(line)) return 'next';
  return 'context';
}

function list(lines, prefix = '• ') {
  return lines.map(line => prefix + line).join('\n');
}

// Replace a prior deadline only when the author explicitly corrects the
// same assignment. Keep the original notes visible in the user's message.
const due = /^(.{3,}?\s(?:by|on|before|until|due)\s+)((?:(?:next|this)\s+)?(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|today|tomorrow|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?))\s*[.!]?$/i;
const changed = /^(?:correction|corrected deadline|update)\s*[:–—-]\s*/i;
function reconcile(source) {
  const rows=[],prior=new Map();
  let ambiguous=false;
  for(const original of source) {
    const standalone=/^(?:correction|corrected deadline)\s*$/i.test(original.replace(/[:.]\s*$/,''));
    const explicit=changed.test(original)||/\s+instead[.!]?$/i.test(original);
    const line=original.replace(changed,'').replace(/\s+instead([.!]?)$/i,'$1');
    const match=line.match(due);
    const key=match?.[1].trim().replace(/\s+/g,' ').toLowerCase();
    const prev=prior.get(key);
    if(explicit && match && prev && !prev.conflict && !open.test(line) && !open.test(rows[prev.index])){
      rows[prev.index]=null;
      rows.push(line);
    }else{
      if(standalone||explicit||correction.test(original))ambiguous=true;
      if(prev&&prev.date!==match[2].toLowerCase())ambiguous=true;
      rows.push(original);
    }
    if(key)prior.set(key,{index:rows.length-1,date:match[2].toLowerCase(),
      conflict:!!prev&&(prev.conflict||(!explicit&&prev.date!==match[2].toLowerCase()))});
  }
  return {lines:rows.filter(Boolean),ambiguous};
}

export function processNotes(mode, text) {
  if (typeof text !== 'string' || !text.trim()) return '';
  const {lines:source,ambiguous}=reconcile(sentences(text));
  const groups = {action:[], status:[], review:[], next:[], context:[]};
  source.forEach((line, i) => groups[classify(line, i, source)].push(line));
  const {action, status, review, next, context} = groups;
  if (mode === 'actions') {
    const tasks = action.map(line => line.replace(/^\[\s*\]\s*/, ''));
    const result = tasks.length ? list(tasks, '☐ ') : 'No clear tasks found. Check the source notes.';
    return review.length ? result + '\n\nCheck before assigning\n' + list(review) : result;
  }
  if (mode === 'brief') {
    const available = new Set([...status,...context]);
    const facts = source.filter(line => available.has(line));
    const selected = [...new Set([...facts.filter(line => /\d/.test(line)), ...status, ...facts])];
    return [
      ['Key points', selected.slice(0, 3)],
      ['Open items', review.slice(0, 2)],
      ['Next steps', [...action, ...next].slice(0, 2)]
    ].filter(([,lines]) => lines.length).map(([title,lines]) => title + '\n' + list(lines)).join('\n\n');
  }
  if (mode === 'reply') {
    if(ambiguous)return 'Review the original notes before drafting. A change, cancellation or conflicting deadline needs confirmation. Keep only the current instructions and run the draft again.';
    const recipient = source[0]?.match(/^To:\s*([A-Za-z][A-Za-z'’-]{0,39})$/i);
    const lines = source.slice(recipient ? 1 : 0);
    if (!lines.length) return 'Add a few details to draft a reply.';
    const greeting = recipient ? 'Hi ' + recipient[1] + ',' : 'Hello,';
    const points = [...new Set(lines)];
    const body = points.length > 2 ? list(points) : points.join(' ');
    return ['Subject: Follow-up', greeting, 'Here are the points I have for review.', body,
      'Please let me know if anything needs correcting.', 'Best,\n[Your name]'].join('\n\n');
  }
  return [
    ['Possible commitments and tasks', action],
    ['Decisions and status', status],
    ['Upcoming dates', next],
    ['Open items and caveats', review],
    ['Other notes', context]
  ].filter(([,lines]) => lines.length).map(([title,lines]) => title + '\n' + list(lines)).join('\n\n');
}
