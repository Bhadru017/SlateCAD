// DWG documents enter CADCraft as DXF working copies. Never change a file
// extension to DWG unless the converter returned actual DWG bytes.
const drawingFiles=(()=>{
 const el=id=>document.getElementById(id);
 const dialog=el('dwgDialog'), accept=el('dwgAccept'), cancel=el('dwgCancel');
 const version=el('dwgVersion');
 const MIB=1024*1024;
 let cancelAction=null,handling=false;
 function close(){
  cancelAction=null;
  accept.onclick=cancel.onclick=null;
  if(dialog.open)dialog.close();
 }
 function back(){
  if(!dialog.open)return false;
  if(cancelAction)cancelAction();
  return true;
 }
 dialog.addEventListener('cancel',ev=>{ev.preventDefault();back();});
 dialog.addEventListener('click',ev=>ev.stopPropagation());
 function show(heading,info,{notes='',options=false,progress=false,ok='',onAccept,onCancel}={}){
  el('dwgHeading').textContent=heading;
  el('dwgInfo').textContent=info;
  el('dwgOptions').hidden=!options;
  el('dwgProgress').hidden=!progress;
  el('dwgNotes').hidden=!notes;
  el('dwgNotes').textContent=notes;
  accept.hidden=!ok;accept.textContent=ok;
  cancel.hidden=!onCancel;cancelAction=onCancel;
  accept.onclick=onAccept;cancel.onclick=onCancel;
  if(!dialog.open)dialog.showModal();
  if(onCancel)cancel.focus();else if(ok)accept.focus();
 }
 function ask(heading,info,ok,notes='',options=false,cancellable=true){
  return new Promise(resolve=>{
   const finish=value=>{close();resolve(value);};
   show(heading,info,{notes,options,ok,onAccept:()=>finish(true),onCancel:cancellable?()=>finish(false):null});
  });
 }
 function convert(mode,bytes,name,format){
  return new Promise((resolve,reject)=>{
   const worker=new Worker('dwg-worker.js',{type:'module'});
   const expiry=setTimeout(()=>finish(null,new Error('Conversion took too long. Try a smaller drawing.')),120000);
   function finish(result,error){
    clearTimeout(expiry);worker.terminate();close();
    if(error)reject(error);else resolve(result);
   }
   show(mode==='open'?'Opening DWG':'Preparing DWG copy',name,{progress:true,onCancel:()=>finish(null)});
   worker.onmessage=({data})=>finish(data,data.error?new Error(data.error):null);
   worker.onerror=e=>{e.preventDefault();finish(null,new Error(e.message||'The DWG converter could not start. Update Android System WebView and try again.'));};
   worker.onmessageerror=()=>finish(null,new Error('The converted drawing could not be transferred.'));
   try{worker.postMessage({mode,bytes,version:format},[bytes]);}catch(e){finish(null,e);}
  });
 }
 async function reportError(heading,ex){
  close();
  await ask(heading,String(ex?.message||ex).slice(0,1100),'Close','',false,false);
 }
 async function openFile(file){
  const name=file.name;
  const isDwg=/\.dwg$/i.test(name);
  if(!file.size)throw Error(name+' is empty.');
  const limit=isDwg?32:128;
  if(file.size>limit*MIB)throw Error(name+' exceeds the '+limit+' MiB limit for this format.');
  const source=await file.arrayBuffer();
  if(!isDwg){openBytes(name,source);return;}
  const result=await convert('open',source,name);
  if(!result)return;
  if(result.notes && !await ask('Review DWG import','The converter reported issues with '+name+'. The original file is unchanged.','Open copy',result.notes))return;
  openBytes(name.replace(/\.dwg$/i,'.dxf'),result.bytes);
  message('DWG converted for editing. Use Save DWG to export your changes.');
 }
 async function openFiles(files){
  if(handling||!files.length)return;
  handling=true;
  try{
   for(const file of files){
    try{await openFile(file);}
    catch(ex){await reportError('Could not open '+file.name,ex);}
   }
  }finally{handling=false;}
 }
 // Use the same converter for the editor's own File > Open dialog. Preserve
 // the normal CADCraft picker for DXF/PDF, fonts and other non-DWG input.
 function connect(win){
  win.document.addEventListener('change',e=>{
   const picker=e.target;
   if(picker.id!=='cadcraft_open_input')return;
   const files=Array.from(picker.files||[]);
   if(!files.some(f=>/\.dwg$/i.test(f.name)))return;
   e.stopImmediatePropagation();picker.remove();
   openFiles(files);
  },true);
  win.addEventListener('drop',e=>{
   const files=Array.from(e.dataTransfer?.files||[]);
   if(!files.some(f=>/\.dwg$/i.test(f.name)))return;
   e.preventDefault();e.stopImmediatePropagation();openFiles(files);
  },true);
 }
 function base64Bytes(data,length){
  if(!data||!Number.isSafeInteger(length)||length<=0||length>128*MIB)
   throw Error('The working drawing is empty or exceeds 128 MiB. Save DXF instead.');
  const bytes=new Uint8Array(length);
  let pos=0;
  for(let i=0;i<data.length;i+=262144){
   const block=atob(data.slice(i,i+262144));
   for(let j=0;j<block.length;j++)bytes[pos++]=block.charCodeAt(j);
  }
  if(pos!==length)throw Error('The editor returned an incomplete drawing.');
  return bytes.buffer;
 }
 async function saveCopy(name){
  if(handling)return;
  handling=true;
  let fileName=name.replace(/\.(dwg|dxf|pdf|svg|png)$/i,'').replace(/[\\/:*?"<>|]/g,'_').trim()||'Drawing';
  fileName=fileName.replace(/-edited$/i,'')+'-edited.dwg';
  try{
   version.value=localStorage.getItem('slate.dwgVersion')||'AC1032';
   if(!version.value)version.value='AC1032';
   if(!await ask('Save DWG copy','Create '+fileName+' from the current drawing. Custom objects, external references, dynamic blocks and 3D details may change. Keep the original.','Create copy','',true))return;
   const format=version.value;
   localStorage.setItem('slate.dwgVersion',format);
   show('Preparing drawing',fileName,{progress:true});
   // Export a snapshot. This doesn't mark the working document as saved
   // when a conversion is cancelled or Android declines the destination.
   const snapshot=await execute('document.bytes',{format:'dxf',version:'2018',binary:false});
   if(snapshot?.error)throw Error(snapshot.error);
   const buffer=base64Bytes(snapshot.data,snapshot.bytes);
   snapshot.data=null;
   const result=await convert('save',buffer,fileName,format);
   if(!result)return;
   const notes=[...(snapshot.warnings||[]),...Object.entries(snapshot.notSaved||{}).map(([k,n])=>'Omitted '+n+' × '+k),result.notes].filter(Boolean).join('\n');
   if(notes&&!await ask('Review DWG export','The following changes were reported. You can cancel and save a DXF backup instead.','Save copy',notes))return;
   receiveSave({name:fileName,bytes:result.bytes});
  }catch(ex){await reportError('Could not create DWG',ex);}
  finally{handling=false;}
 }
 return {connect,openFiles,saveCopy,back};
})();

