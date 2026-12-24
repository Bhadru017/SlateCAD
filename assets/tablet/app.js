'use strict';
const $ = s => document.querySelector(s);
const editor=$('#editor'), cover=$('#startup'), pick=$('#pick'), entry=$('#entry');
const pkg='../cadcraft-web-0.22.1/', bridge=window.SlateFiles;
const icons={
 brandHome:'M3 11L12 3L21 11M5 10V21H10V14H14V21H19V10',
 architecture:'M8 3h8v6H8zM2 15h7v6H2zM15 15h7v6h-7zM5.5 15v-3h13v3M12 9v3',
 cabinet:'M4 2h16v20H4zM7 6h10v4H7zM7 14h10M7 17h10M11 6v4M14 6v4',
 pen:'M4 15 16 3l5 5L9 20l-6 1ZM13 6l5 5M4 15l5 5',
 next:'M4 12h16m-6-6 6 6-6 6',credits:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v6M12 7h.01',
 down:'m5 9 7 7 7-7',folder:'M2 19V5h7l3 3h9v3M2 19l3-8h17l-3 8H2Z',
 save:'M4 3h13l4 4v14H3V3h1Zm3 0v6h9V3M7 21v-8h10v8',
 undo:'M9 5 3 11l6 6M3 11h10q8 0 8 8',redo:'m15 5 6 6-6 6m6-6H11q-8 0-8 8',
 hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v9q0 6-6 6h-1q-3 0-5-3l-5-7q0-3 3-1l2 2',
 minus:'M4 12h16',plus:'M4 12h16M12 4v16',fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 8h8v8H8Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
 new:'M5 2h9l5 5v15H5ZM14 2v6h5M9 14h6M12 11v6',sample:'M3 3h18v18H3ZM3 11h4m3 0h4V3m0 18v-6h7',
 keyboard:'M2 5h20v14H2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 line:'M3 17h4v4H3ZM17 3h4v4h-4ZM7 17 17 7',pline:'M2 18h3v3H2ZM9 3h3v3H9ZM19 13h3v3h-3ZM4 18 10 6m2 0 7 8',
 circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 12l6-6',rect:'M3 5h18v14H3ZM3 8V5h3M18 19h3v-3',
 dim:'M3 6v12M21 6v12M3 12h18M7 9l-4 3 4 3m10-6 4 3-4 3',
 move:'M3 12h18M12 3v18M6 9l-3 3 3 3m12-6 3 3-3 3M9 6l3-3 3 3m-6 12 3 3 3-3',
 trim:'M6 3v18M18 3v18M2 16 6 14M18 8l4-2M10 12l4-2',
 offset:'M3 16 10 5h10M6 20 13 9h9',erase:'m3 15 11-12 7 6-11 12H8ZM8 10l7 6m-5 5h11',
 more:'M4 12h.2M12 12h.2M20 12h.2',enter:'M20 5v10H4l5-5m-5 5 5 5',
 pdf:'M5 2h9l5 5v15H5ZM14 2v6h5M8 13h8M8 17h5',export:'M4 11v10h16V11M12 16V3M7 8l5-5 5 5'
};
document.querySelectorAll('[data-icon]').forEach(el=>{
 const key=el.dataset.icon;
 el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';
 if(key==='more') el.firstChild.style.strokeWidth='4';
});
document.querySelectorAll('button[title]').forEach(b=>b.setAttribute('aria-label',b.title));
Object.entries({Arc:'ARC',Ellipse:'ELLIPSE',Polygon:'POLYGON',Copy:'COPY',Rotate:'ROTATE',Mirror:'MIRROR',Scale:'SCALE',Extend:'EXTEND',Fillet:'FILLET',Chamfer:'CHAMFER',Join:'JOIN',Stretch:'STRETCH',Text:'TEXT',Hatch:'HATCH',Distance:'DIST',Area:'AREA',Aligned:'DIMALIGNED',Radius:'DIMRADIUS'}).forEach(([name,cmd])=>{
 const b=document.createElement('button');b.dataset.cmd=cmd;b.textContent=name;$('#extra').append(b);
});
let ready=false, pan=false, timer, startupTimer, observing, currentName='Drawing';
let openPanel=null, busy=false, dirty=false, transfer=false;
let penOnly=localStorage.getItem('slate.pen')==='pen';
let graphicsLimit=8192, retried=false, compactPreference=null, savedPanels=null, tightSpace=false;
const stage=$('main');
function fitSurface(){
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!w||!h)return;
 const maxSize=Math.floor(graphicsLimit/window.devicePixelRatio);
 const scale=Math.min(1,maxSize/Math.max(w,h));
 editor.style.width=scale===1?'100%':w*scale+'px';
 editor.style.height=scale===1?'100%':h*scale+'px';
 editor.style.transform=scale===1?'none':'scale('+(1/scale)+')';
 const compact=w*scale<=1000||h*scale<=410;
 if(compact!==tightSpace){tightSpace=compact;updateWorkspace();}
}
window.slateGraphics=limit=>{graphicsLimit=limit;fitSurface();};
function displayDetails(){
 const cv=editor.contentDocument?.getElementById('cadcraft_canvas');
 const info=bridge?.displayInfo?.();
 $('#display').textContent=[info,cv&&ready?'Drawing surface '+cv.width+' × '+cv.height+' pixels':''].filter(Boolean).join(' · ');
}
const compactPanels={showPalettes:false,showToolsets:false,showToolbar:false,showViewcube:false,
 showLayerList:false,showStatusBar:false};
let layoutQueue=Promise.resolve();
function updateWorkspace(){
 layoutQueue=layoutQueue.then(async()=>{
  if(!ready)return;
  const compact=compactPreference??tightSpace;
  if(compact===!!savedPanels)return;
  let restore=savedPanels;
  if(compact){
   const {ui}=await api().request('ui.inspect',{});
   if(!ui)return;
   restore={};
   for(const k of Object.keys(compactPanels))restore[k]=ui[k];
  }
  const result=await api().request('ui.set',compact?compactPanels:restore);
  if(result?.error){message(result.error);return;}
  savedPanels=compact?restore:null;
  $('#panels').textContent=compact?'Show editor panels':'Hide editor panels';
 }).catch(()=>message('Could not change the editor panels.'));
 return layoutQueue;
}
new ResizeObserver(fitSurface).observe(stage);
window.addEventListener('resize',fitSurface);
$('#pen').setAttribute('aria-pressed',String(penOnly));
function message(text){
 clearTimeout(timer);$('#message').textContent=String(text).slice(0,350);$('#message').hidden=false;
 timer=setTimeout(()=>$('#message').hidden=true,4200);
}
window.slateStatus=message;
window.slatePending=n=>{
 for(const el of [$('#pending'),$('#pendingStart')]){
  el.hidden=!n;el.textContent='Pending ('+n+')';
 }
};
function dismiss(){
 if(openPanel) openPanel.hidden=true;
 openPanel=null;$('#shade').hidden=true;
 if(!entry.hidden){$('#command').blur();entry.hidden=true;$('#digits').hidden=true;}
}
function panel(name){
 dismiss();openPanel=$('#'+name);openPanel.hidden=false;$('#shade').hidden=false;
 if(name==='help')displayDetails();
}
$('#shade').onclick=dismiss;
window.slateBack=()=>{
 if(drawingFiles.back())return true;
 if(openPanel||!entry.hidden){dismiss();return true;}
 if(!cover.hidden&&!$('#resume').hidden){resumeDrawing().catch(e=>message(e.message));return true;}
 if(pan){setPan(false);return true;}
 return false;
};
function setPan(value){
 pan=value;$('#pan').setAttribute('aria-pressed',String(pan));
 if(pan)message('Drag to pan. Tap Pan again to draw.');
}
function startError(error){
 if(ready)return;
 clearTimeout(startupTimer);
 const reported=Number(/max_texture_dimension_2d.*?allowed\s+(\d+)/i.exec(String(error))?.[1]);
 if(!retried&&reported>=2048&&reported<graphicsLimit){
  retried=true;
  $('#progress').textContent='Adjusting to this display…';
  boot(reported);return;
 }
 cover.hidden=false;$('#progress').hidden=false;
 $('.startbuttons').hidden=true;$('#progress').textContent='Editor could not start. '+String(error).slice(0,230);
 $('#retry').hidden=false;
}
function boot(limit=8192){
 const mode=location.search.includes('cpu')?'cpu&webgl':location.search.includes('auto')?'':'webgl';
 startupTimer=setTimeout(()=>{if(!ready)startError('Update Android System WebView and check that WebGL 2 is available.');},60000);
 editor.onload=()=>{
   const w=editor.contentWindow;
   if(!w.document.getElementById('cadcraft_canvas'))return;
   w.addEventListener('unhandledrejection',e=>{if(!ready)startError(e.reason);});
   w.addEventListener('error',e=>{if(!ready&&e.message)startError(e.message);});
 };
 editor.src='editor.html?host=parent&limit='+limit+'&'+mode;
}
const api=()=>editor.contentWindow.cadcraft;
const execute=(command,params={})=>api().execute(command,params);
const cmdKey=key=>api().request('cmdline.key',{key});
const typeLine=text=>api().request('cmdline.input',{text});
function updateTitle(){
 const doc=editor.contentDocument;
 const caption=doc.title.replace(/(^| — )CADCraft$/,'$1CAD Lite');
 if(doc.title!==caption)doc.title=caption;
 const title=caption.replace(/\s*— CAD Lite$/,'').trim();
 const empty=caption==='CAD Lite';
 currentName=(empty?'':title.replace(/\s*•$/,'').trim())||'Drawing';
 $('#title').textContent=empty?'Workspace':title;
}
function focusDrawing(){
 const cv=editor.contentDocument.getElementById('cadcraft_canvas');
 if(cv)cv.focus({preventScroll:true});
}
function showEditor(){
 if(cover.hidden)return;
 cover.hidden=true;
 document.body.classList.remove('launch');
 editor.removeAttribute('tabindex');
 editor.removeAttribute('aria-hidden');
 fitSurface();
}
function showHome(hasDocument){
 $('#resume').hidden=!hasDocument;
 if(!cover.hidden)return;
 dismiss();
 setPan(false);
 editor.contentDocument.activeElement?.blur();
 editor.setAttribute('tabindex','-1');
 editor.setAttribute('aria-hidden','true');
 document.body.classList.add('launch');
 cover.hidden=false;
 cover.scrollTop=0;
}
// The engine keeps the current document and title when its Start tab is
// selected. Ask for tab state after a UI action, never on every rendered frame.
let syncTimer, syncAgain=false, syncing=false, navigation=0;
function scheduleSync(){
 clearTimeout(syncTimer);
 syncTimer=setTimeout(syncEditor,65);
}
async function syncEditor(){
 if(!ready)return;
 if(syncing){syncAgain=true;return;}
 syncing=true;
 const token=navigation;
 try{
  const state=await api().request('ui.inspect',{});
  if(token!==navigation||!state?.session?.documents||!state.ui)return;
  const hasDocument=state.session.documents.length>0;
  if(state.ui.dialog==='about'){
   await api().request('ui.set',{dialog:null});
   panel('credits');return;
  }
  // Keep native editor prompts accessible until dismissed.
  if(state.closePrompt||state.ui.dialog){
   showEditor();return;
  }
  if(!hasDocument||state.ui.startTab)showHome(hasDocument);
  else if(!cover.hidden){showEditor();focusDrawing();}
 }catch(error){console.warn('Could not read the drawing tabs.',error);}
 finally{
  syncing=false;
  if(syncAgain){syncAgain=false;scheduleSync();}
 }
}
async function resumeDrawing(){
 ++navigation;
 const result=await api().request('ui.set',{startTab:false});
 if(result?.error)throw Error(result.error);
 showEditor();focusDrawing();scheduleSync();
}
function watchEditor(w){
 const afterAction=()=>{
  if(cover.hidden)scheduleSync();
 };
 w.addEventListener('pointerup',afterAction,true);
 w.addEventListener('keyup',afterAction,true);
 w.addEventListener('change',afterAction,true);
 w.addEventListener('focus',afterAction);
 observing=new MutationObserver(()=>{updateTitle();scheduleSync();});
 observing.observe(w.document.querySelector('title'),{childList:true,characterData:true,subtree:true});
 updateTitle();
}
function openBytes(name,bytes) {
 if(!ready)throw Error('Wait for the editor to start.');
 if(!/\.(dxf|pdf|svg|shx)$/i.test(name)) throw Error('Choose a DXF, PDF, SVG or SHX file.');
 ++navigation;
 editor.contentWindow.postMessage({type:'cadcraft:open',name,bytes},location.origin,[bytes]);
 scheduleSync();
 if(cover.hidden)focusDrawing();
}
pick.onchange=async()=>{
 const files=Array.from(pick.files);pick.value='';
 await drawingFiles.openFiles(files);
};
function receiveSave({bytes,name}){
 if(!bridge || transfer) {message('Save unavailable. Please retry.');return;}
 transfer=true;
 try{
  const data=new Uint8Array(bytes);
  if(!bridge.begin(name,data.length))throw Error('Unable to stage this file. Check device storage.');
  for(let i=0;i<data.length;i+=196608){
   let end=Math.min(i+196608,data.length),part='';
   for(let j=i;j<end;j+=16384)part+=String.fromCharCode.apply(null,data.subarray(j,Math.min(j+16384,end)));
   if(!bridge.append(btoa(part)))throw Error('File copy interrupted. Please try again.');
  }
  if(!bridge.finishCopy())throw Error('Could not finish the copy. Check device storage.');
 }catch(e){
  bridge.abort();bridge.warn();message('File not saved. '+e.message);
 }finally{transfer=false;}
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==editor.contentWindow||!e.data)return;
 const m=e.data;
 switch(m.type){
  case 'cadcraft:ready':{
   clearTimeout(startupTimer);ready=true;
   $('#retry').hidden=true;$('.startbuttons').hidden=false;
   $('#progress').hidden=true;
   bridge?.editorReady();
   const d=editor.contentDocument;
   watchEditor(editor.contentWindow);
   installGestures(editor.contentWindow,d.getElementById('cadcraft_canvas'));
   drawingFiles.connect(editor.contentWindow);
   updateWorkspace();
   break;
  }
  case 'cadcraft:dirty':dirty=!!m.dirty;bridge?.changed(dirty);break;
  case 'cadcraft:save':receiveSave(m);break;
  case 'cadcraft:failed':if(!ready)startError(m.error);else message(m.error);break;
 }
});

function checkResult(r) {
 if(r?.error)message(r.error);
 else if(r?.refused)message(r.refused);
 else if(r?.warnings?.length)message(r.warnings.join(' '));
}
async function perform(b) {
 const {act,cmd,key,run}=b.dataset;
 if(b.dataset.panel){panel(b.dataset.panel);return;}
 dismiss();
 if(act==='close')return;
 if(act==='notices'){
  const sources=['LICENSE-MIT','LICENSE-APACHE','NOTICE','ATTRIBUTION.md'].map(f=>pkg+f);
  sources.push('dwg/NOTICES.txt');
  const parts=await Promise.all(sources.map(async path=>{
   const response=await fetch(path);
   if(!response.ok)throw Error('Could not load the legal notices.');
   return response.text();
  }));
  const bytes=new TextEncoder().encode(['CAD Lite 0.4.1 — Legal notices',
   'The bundled editor has been adapted for Android display sizing, app branding and navigation.',
   ...parts].join('\n\n'));
  receiveSave({name:'CAD-Lite-notices.txt',bytes});return;
 }
 if(act==='pending'){bridge?.pending();return;}
 if(act==='pen'){
  penOnly=!penOnly;
  localStorage.setItem('slate.pen',penOnly?'pen':'touch');
  $('#pen').setAttribute('aria-pressed',String(penOnly));
  message(penOnly?'Pen draws. Fingers pan and zoom.':'Pen and finger drawing enabled.');
  return;
 }
 if(act==='retry'){location.replace(location.pathname+(location.search.includes('webgl')?'?auto':location.search.includes('auto')?'?cpu':'?webgl'));return;}
 if(!ready){message('The editor is starting.');return;}
 if(act==='home'){
  ++navigation;
  const result=await api().request('ui.set',{startTab:true});
  if(result?.error)throw Error(result.error);
  showHome(true);return;
 }
 if(act==='resume'){await resumeDrawing();return;}
 if(act==='panels'){compactPreference=!savedPanels;await updateWorkspace();return;}
 if(act==='open'){pick.click();return;}
 if(act==='architecture'||act==='arrangement'){
  const name=act==='architecture'?'plc-architecture':'plc-panel-ga';
  const response=await fetch(name+'.dxf');
  if(!response.ok)throw Error('The PLC example could not be loaded.');
  openBytes(name.toUpperCase()+'.dxf',await response.arrayBuffer());return;
 }
 if(act==='sampleDwg'){
  const response=await fetch('apartment.dwg');
  if(!response.ok)throw Error('The DWG sample could not be loaded.');
  await drawingFiles.openFiles([new File([await response.blob()],'Apartment.dwg')]);return;
 }
 if(act==='new'){
  ++navigation;
  const result=await execute('new',{metric:true});
  if(result?.error||result?.refused){checkResult(result);return;}
  await resumeDrawing();return;
 }
 if(act==='example'){
  const response=await fetch('apartment.dxf');
  if(!response.ok)throw Error('The example drawing is unavailable.');
  openBytes('Apartment.dxf',await response.arrayBuffer());return;
 }
 if(!cover.hidden){message('Choose a drawing to get started.');return;}
 if(act==='pan'){setPan(!pan);return;}
 if(act==='dwg'){updateTitle();await drawingFiles.saveCopy(currentName);return;}
 if(act==='input'){
  entry.hidden=false;$('#command').value='';showNumbers(true);return;
 }
 if(pan && !run?.startsWith('zoom'))setPan(false);
 focusDrawing();
 if(key){checkResult(await cmdKey(key));return;}
 if(run){checkResult(await execute(run));return;}
 if(cmd){
  const state=await api().request('cmdline.state',{});
  if(state?.accept!=null)await cmdKey('escape');
  checkResult(await typeLine(cmd));return;
 }
 if(['save','pdf','svg','png'].includes(act)){
  updateTitle();
  const stem=currentName.replace(/\.(dxf|dwg|pdf|png|svg)$/i,'').replace(/[\\/:*?"<>|]/g,'_')||'Drawing';
  const ext=act==='save'?'dxf':act;
  const path=stem+'.'+ext;
  const result=act==='save'?await execute('saveas',{path}):await execute('export',{path,format:ext});
  checkResult(result);
 }
}
function showNumbers(useNumbers){
 const input=$('#command');input.blur();input.inputMode=useNumbers?'none':'text';
 $('#digits').hidden=!useNumbers;$('#switchInput').textContent=useNumbers?'ABC':'123';
 input.placeholder=useNumbers?'Point, distance or angle':'Command or value';
 input.focus({preventScroll:true});
}
$('#switchInput').onclick=e=>{e.stopPropagation();showNumbers($('#digits').hidden);};
for(const key of ['7','8','9','@','⌫','4','5','6',',','<','1','2','3','-','#','0','.','+','/','C']){
 const b=document.createElement('button');b.type='button';b.textContent=key;
 if(!/[0-9]/.test(key))b.className='symbol';
 b.onpointerdown=e=>e.preventDefault();
 b.onclick=e=>{
  e.stopPropagation();const input=$('#command');
  let a=input.selectionStart,z=input.selectionEnd;
  if(key==='C')input.value='';
  else if(key==='⌫')input.setRangeText('',a===z?Math.max(0,a-1):a,z,'end');
  else input.setRangeText(key,a,z,'end');
  input.focus({preventScroll:true});
 };
 $('#digits').append(b);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.type==='submit'&&entry.contains(b))return;
 if(busy)return;
 busy=true;
 perform(b).catch(e=>message(e.message||e)).finally(()=>{
  busy=false;
  if(cover.hidden&&(b.dataset.key||b.dataset.run||b.dataset.cmd))scheduleSync();
 });
});
entry.onsubmit=async e=>{
 e.preventDefault();
 const value=$('#command').value;dismiss();focusDrawing();
 try{checkResult(await typeLine(value));}catch(ex){message(ex.message);}
 finally{scheduleSync();}
};

// Only intercept direct touch on the drawing canvas. A pen stays precise and
// a connected mouse or keyboard continues to use the editor's own controls.
function installGestures(w,canvas){
 if(!canvas)return;
 canvas.style.touchAction='none';
 w.document.documentElement.style.overscrollBehavior='none';
 const fingers=new Map();
 let press=null,mode='',last=null,penId=null,ignoreUntil=0;
 function send(kind,p,button=0,buttons=0){
  const C=kind==='mousemove'?w.MouseEvent:w.PointerEvent;
  canvas.dispatchEvent(new C(kind,{bubbles:true,cancelable:true,view:w,clientX:p.x,clientY:p.y,
   button,buttons,pointerType:'mouse',pointerId:1,isPrimary:true,detail:1}));
 }
 const move=(p,buttons=0)=>send('mousemove',p,0,buttons);
 function down(p,b){move(p);send('pointerdown',p,b,b===1?4:1);}
 function up(p,b){send('pointerup',p,b,0);}
 function center(){
  const [a,b]=[...fingers.values()];
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y))}:a;
 }
 function release(){
  if(last && (mode==='pan'||mode==='pinch'))up(last,1);
  if(last && mode==='drag')up(last,0);
  mode='';press=last=null;
 }
 function stop(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();}
 function pointer(e){
  if(e.pointerType==='mouse'||(e.target!==canvas&&!fingers.has(e.pointerId)&&e.pointerId!==penId))return;
  const p={x:e.clientX,y:e.clientY},id=e.pointerId;
  if(e.pointerType==='pen'){
   if(e.type==='pointermove'&&penId===null){
    ignoreUntil=Date.now()+120;
    if(fingers.size){release();fingers.clear();}
    move(p);return;
   }
   stop(e);
   if(e.type==='pointerdown'){
    if(!penOnly&&localStorage.getItem('slate.pen')===null){
     penOnly=true;
     $('#pen').setAttribute('aria-pressed','true');
     message('Pen detected. Fingers now pan. Tap Pen to draw with touch.');
    }
    release();fingers.clear();penId=id;canvas.setPointerCapture(id);
    mode=pan?'pan':'drag';last=p;down(p,pan?1:0);
   }else if(id===penId){
    if(e.type==='pointermove'){last=p;move(p,mode==='pan'?4:1);}
    else{if(e.type==='pointerup'){last=p;move(p,mode==='pan'?4:1);}release();penId=null;ignoreUntil=Date.now()+250;}
   }
   return;
  }
  if(e.pointerType!=='touch')return;
  stop(e);
  if(penId!==null||Date.now()<ignoreUntil)return;
  if(e.type==='pointerdown'){
   canvas.setPointerCapture(id);fingers.set(id,p);
   if(fingers.size===1){
    press=last=p;mode=pan||penOnly?'navigate':'tap';
    if(mode==='tap')move(p);
   }else if(fingers.size===2){
    release();mode='pinch';last=center();down(last,1);
   }
   return;
  }
  if(!fingers.has(id))return;
  if(e.type==='pointermove'){
   fingers.set(id,p);
   if(mode==='pinch'&&fingers.size===2){
    const c=center();move(c,4);
    const delta=Math.log(c.d/last.d);
    if(Math.abs(delta)>.0001)canvas.dispatchEvent(new w.WheelEvent('wheel',{bubbles:true,cancelable:true,
      clientX:c.x,clientY:c.y,deltaY:-100*delta,deltaMode:0,ctrlKey:true}));
    last=c;
   }else if(fingers.size===1){
    if(mode==='navigate'&&Math.hypot(p.x-press.x,p.y-press.y)>7){mode='pan';down(press,1);}
    if(mode==='tap'&&Math.hypot(p.x-press.x,p.y-press.y)>7){mode='drag';down(press,0);}
    if(mode==='drag'||mode==='pan'){move(p,mode==='pan'?4:1);last=p;}
   }
   return;
  }
  if(mode==='tap'&&e.type==='pointerup'){down(p,0);up(p,0);}
  if(fingers.size<=2)release();
  fingers.delete(id);
  if(fingers.size===2&&mode==='pinch')last=center();
  if(fingers.size)mode=fingers.size===1?'wait':mode;
 }
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
  w.addEventListener(type,pointer,{capture:true,passive:false});
 }
 for(const type of ['touchstart','touchmove','touchend','touchcancel']){
  w.addEventListener(type,e=>{if(e.target===canvas)stop(e);},{capture:true,passive:false});
 }
 w.addEventListener('blur',()=>{release();fingers.clear();penId=null;});
}
boot();


