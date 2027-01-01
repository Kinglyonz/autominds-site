import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../../assets/am-local/notes-tools.js',import.meta.url));
const {processNotes}=await import('data:text/javascript;base64,'+code.toString('base64'));
test('a dated correction supersedes one matching assignment, including in an email',()=>{
  const source='Maya will send the estimate by Tuesday. Luis will call by Tuesday. Correction: Maya will send the estimate by Thursday instead. Do not dispatch a crew. The building manager has not approved access.';
  for(const mode of ['reply','actions','call','brief']){
    const out=processNotes(mode,source);
    assert.doesNotMatch(out,/estimate by Tuesday/);
    assert.match(out,/Maya will send the estimate by Thursday\./);
    assert.match(out,/Luis will call by Tuesday/);
    assert.match(out,/Do not dispatch a crew/);
    assert.match(out,/has not approved access/);
  }
});
test('uncertain corrections, a cancellation or competing dates pause the email',()=>{
  for(const text of ['Send by Tuesday. Correction: Thursday.','Send by Tuesday. Send by Friday.',
    'Deliver by Tuesday. Correction: Do not deliver by Friday.', 'Order placed. Order cancelled.',
    'Deliver by Tuesday. Correction: Deliver by Thursday. Correction: Deliver by Friday or Saturday.']){
    const out=processNotes('reply',text);
    assert.match(out,/Review the original/);
    assert.doesNotMatch(out,/Subject:|Tuesday/);
  }
});
test('preserves a late safety instruction and the recipient after multiple changes',()=>{
  const out=processNotes('reply','To: Ana\nFile on Monday.\nCorrection: File on Tuesday.\nUpdate: File on Friday.\nFirst item.\nSecond item.\nThird item.\nFourth item.\nDo not dispatch.');
  assert.match(out,/Hi Ana,/);assert.match(out,/File on Friday/);
  assert.doesNotMatch(out,/Monday|Tuesday/);assert.match(out,/Do not dispatch/);
});
