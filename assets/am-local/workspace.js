import {processNotes} from './notes-tools.js';
const $=id=>document.getElementById(id);
const mode=$('mode'),input=$('message'),send=$('send'),thread=$('thread'),problem=$('problem');
const sample={
  call:'The permit was approved.\nThe electrician will confirm the panel rating by Wednesday.\nThe site lead will test the backup circuit.\nBook the final inspection by Friday.\nWho will call the inspector?',
  brief:'In June, the dispatch desk answered 1,240 tickets, up from 1,100 in May. Median response time fell from 40 to 26 minutes. Weekend coverage is still limited. A two-week trial of Saturday shifts starts July 8. The budget for a permanent change is pending.',
  reply:'The export issue is resolved.\nThe analytics view is still under review.\nWe will send another update by Thursday.',
  actions:'The print shop will send the revised proof by Wednesday.\nThe installer will check the wall measurements.\nConfirm the delivery window by Friday.\nWho can meet the driver?',
  chat:'What are two ways to shorten a weekly planning meeting?'
};
let running=false,session,cycle=0,fileLoading=false;
function notice(s=''){problem.hidden=!s;problem.textContent=s}
function update(){
  send.disabled=running||fileLoading||!input.value.trim();
  mode.disabled=input.disabled=$('import-notes').disabled=$('sample').disabled=running||fileLoading;
  for(const button of document.querySelectorAll('[data-example]'))button.disabled=running||fileLoading;
  $('hint').textContent=running?'Working on this device…':input.value.length?input.value.length.toLocaleString()+' / 6,000':'Enter to run';
  $('sample').textContent=input.value&&input.value!==sample[mode.value]?'Use example':'Load example';
  input.placeholder=mode.value==='chat'?'Ask your on-device model…':'Paste your notes here…';
  send.setAttribute('aria-label',mode.value==='chat'?'Send message':'Run task');
}
function choose(task){
  mode.value=task;
  if(!input.value.trim()||Object.values(sample).includes(input.value))input.value=sample[task];
  notice();update();input.focus();
}
function add(role,label,content,meta=''){
  const item=document.createElement('article'),head=document.createElement('strong'),body=document.createElement('div');
  item.className=role;head.textContent=label;body.textContent=content;item.append(head,body);
  if(meta){
    const tools=document.createElement('small');tools.append(meta);
    const option=(text,action)=>{const btn=document.createElement('button');btn.className='textlink';btn.type='button';btn.textContent=text;btn.onclick=()=>action(btn);tools.append(btn)};
    option('Copy answer',async b=>{try{await navigator.clipboard.writeText(content);b.textContent='Copied'}catch{b.textContent='Select text to copy'}setTimeout(()=>b.textContent='Copy answer',1800)});
    option('Save answer',()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));link.download='AutoMinds-answer.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)});
    item.append(tools);
  }
  thread.append(item);return item;
}
async function run(e){
  e.preventDefault();
  const text=input.value.trim(),task=mode.value,token=cycle;
  if(!text||running||fileLoading)return;
  running=true;notice();update();
  try{
    let answer;
    if(task==='chat'){
      let model=session;
      if(!model){
        model=await LanguageModel.create();
        if(token!==cycle){model.destroy();return}
        session=model;
      }
      answer=await model.prompt(text);
    }else answer=processNotes(task,text);
    if(token!==cycle)return;
    if(!answer?.trim())throw Error();
    $('start').hidden=true;
    add('user',mode.selectedOptions[0].textContent,text);
    const result=add('assistant','AutoMinds Local',answer,task==='chat'?'On-device AI · Check the facts':'Local text tools · Review before use');
    input.value='';
    requestAnimationFrame(()=>result.scrollIntoView({block:'start'}));
  }catch{
    if(token===cycle)notice(task==='chat'?'On-device chat is unavailable. Choose a text task or start a new chat.':'Could not process these notes. Try a shorter passage.');
  }finally{if(token===cycle){running=false;update()}}
}
$('chat').onsubmit=run;
input.oninput=update;
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!send.disabled)$('chat').requestSubmit()}};
mode.onchange=()=>{if(Object.values(sample).includes(input.value))input.value=sample[mode.value];notice();update()};
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>choose(b.dataset.example));
$('sample').onclick=()=>{
  if(input.value.trim()&&!Object.values(sample).includes(input.value)&&!confirm('Replace your draft with an example?'))return;
  input.value='';choose(mode.value);
};
$('clear').onclick=()=>{
  cycle++;session?.destroy();session=null;running=fileLoading=false;
  thread.replaceChildren();$('start').hidden=false;input.value='';notice();update();window.scrollTo(0,0);
};
$('details').onclick=()=>$('modal').showModal();
$('close').onclick=()=>$('modal').close();
$('import-notes').onclick=()=>$('note-file').click();
$('note-file').onchange=async e=>{
  const file=e.target.files[0],token=cycle;e.target.value='';if(!file)return;
  if(file.size>24000||!/\.(md|txt)$/i.test(file.name))return notice('Choose a TXT or Markdown file up to 24 KB.');
  fileLoading=true;update();
  try{
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if(token!==cycle)return;
    const combined=[input.value,text].filter(Boolean).join('\n');
    if(combined.length>6000||text.includes('\0'))return notice('Choose a text file that fits within 6,000 characters including your draft.');
    input.value=combined;notice();
  }catch{if(token===cycle)notice('Choose a UTF-8 text file.')}
  finally{if(token===cycle){fileLoading=false;update()}}
};
$('model').textContent='Local tools · This browser';
$('light').classList.add('on');
$('clear').disabled=$('details').disabled=false;
update();
// Only the built-in examples can be opened by a share link.
const demo=location.hash.slice(1);
if(['call','actions','brief','reply'].includes(demo)&&!input.value){
  mode.value=demo;input.value=sample[demo];update();
  $('chat').requestSubmit();
}
async function detect(){
  try{
    if(!globalThis.LanguageModel||await LanguageModel.availability()!=='available')return;
    mode.add(new Option('Chat with local AI','chat'));
    $('ai-info').textContent='Choose Chat with local AI to use your browser’s installed model. Text tasks use rules. The company workspace runs a separate model on your approved server.';
    $('model').textContent='On-device AI available';
    if(!input.value&&!thread.children.length&&mode.value==='call'){mode.value='chat';update()}
  }catch{}
}
detect();
