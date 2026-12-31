import {openModel} from './model.js';
const $=id=>document.getElementById(id);
let model=null,busy=false,loading=false,version=0;
const input=$('message'),send=$('send'),thread=$('thread'),picker=$('gguf');
function alertUser(message=''){
  $('problem').textContent=message;$('problem').hidden=!message;
}
function controls(){
  $('choose').disabled=loading;
  $('choose').firstChild.textContent=loading?'Loading model…':'Choose GGUF file ';
  $('clear').disabled=!model||busy;
  $('unload').hidden=!model;
  $('start').hidden=!!model;
  $('chat').hidden=!model;
  $('light').className=model?'on':'';
  input.disabled=busy;
  send.disabled=busy||!input.value.trim();
  $('hint').textContent=busy?'Generating on this device…':'Enter to send · Shift + Enter for a new line';
}
function add(role,title,content){
  const a=document.createElement('article'),label=document.createElement('strong'),text=document.createElement('div');
  a.className=role;label.textContent=title;text.textContent=content;
  a.append(label,text);thread.append(a);return text;
}
function bottom(){requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))}
$('choose').onclick=()=>picker.click();
picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file||loading)return;
  loading=true;alertUser();controls();$('model').textContent='Loading on this device…';
  try{
    model=await openModel(file);
    $('model').textContent=file.name+' · Local';
    add('assistant','AutoMinds Local','Model loaded. What would you like to ask?');
  }catch(err){
    $('model').textContent='No model loaded';
    alertUser(/^Select a valid|^Use a single|^Could not load/.test(err?.message)?err.message:'Try another model or a recent desktop browser with WebAssembly support.');
  }finally{loading=false;controls();if(model)input.focus()}
};
$('clear').onclick=()=>{
  version++;model?.clear();thread.replaceChildren();input.value='';alertUser();controls();input.focus();
};
$('unload').onclick=async()=>{
  const current=model;version++;model=null;busy=false;loading=true;alertUser();
  thread.replaceChildren();input.value='';$('model').textContent='Unloading…';controls();
  try{await current?.close()}finally{loading=false;$('model').textContent='No model loaded';controls()}
};
input.oninput=controls;
input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!send.disabled)$('chat').requestSubmit()}
};
$('chat').onsubmit=async e=>{
  e.preventDefault();
  const text=input.value.trim(),token=version;
  if(busy||!model||!text)return;
  input.value='';busy=true;controls();alertUser();
  add('user','You',text);
  const output=add('assistant','AutoMinds Local','Thinking…');bottom();
  try{
    const reply=await model.answer(text,chunk=>{if(token===version){output.textContent=chunk;bottom()}});
    if(token!==version)return;
    output.textContent=reply;
    const actions=document.createElement('small'),copy=document.createElement('button');
    copy.className='textlink';copy.textContent='Copy answer';copy.type='button';
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(reply);copy.textContent='Copied'}catch{copy.textContent='Select text to copy'}};
    actions.append('Generated on this device',copy);output.after(actions);
  }catch{
    if(token!==version)return;
    output.textContent='The model could not finish. Try a shorter prompt, a new chat or a different chat model.';
    input.value=text;
  }finally{
    if(token===version){busy=false;controls();input.focus();bottom()}
  }
};
controls();
