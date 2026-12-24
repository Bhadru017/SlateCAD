// The editor requests 8192 even on WebGL adapters with a smaller texture limit.
// Probe a separate context so the editor can choose its own canvas attributes.
function graphicsLimit(){
 const probe=document.createElement('canvas');
 const gl=probe.getContext('webgl2',{antialias:false});
 if(!gl){
  if(location.search.includes('webgl')||!navigator.gpu)
   throw Error('WebGL 2 is unavailable. Update Android System WebView or try another graphics mode.');
  return 8192;
 }
 try{
  const dims=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  return Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
                  dims?.[0]||0,dims?.[1]||0);
 }finally{gl.getExtension('WEBGL_lose_context')?.loseContext();}
}

// build.ps1 pins the original module by SHA-256. In the egui-wgpu device
// descriptor the instruction at 0x1bbf99b is 20 00 41 80 c0 00 36 02 34
// (local.get 0, i32.const 8192, i32.store offset=52). Change only the signed
// LEB128 immediate of that request, never the adapter's reported limits.
// Stream it so a small phone doesn't need an extra 50 MB buffer on startup.
async function moduleFor(limit){
 const url='../cadcraft-web-0.22.1/cadcraft-web-7e0d515c7c30a290_bg.wasm';
 if(limit===8192)return url;
 const response=await fetch(url);
 if(!response.ok)throw Error('The drawing engine could not be loaded.');
 const index=0x1bbf99b+3;
 const original=[0x80,0xc0,0],requested=[0x80|(limit&127),0x80|(limit>>>7),0];
 let position=0;
 function adjust(bytes){
  // The immediate can straddle two chunks.
  for(let j=0;j<original.length;j++){
   const i=index+j-position;
   if(i<0||i>=bytes.length)continue;
   if(bytes[i]!==original[j])throw Error('Unexpected drawing engine version.');
   bytes[i]=requested[j];
  }
  position+=bytes.length;
  return bytes;
 }
 if(!response.body||typeof TransformStream==='undefined')
  return adjust(new Uint8Array(await response.arrayBuffer()));
 const body=response.body.pipeThrough(new TransformStream({
  transform(bytes,writer){writer.enqueue(adjust(bytes));}
 }));
 return new Response(body,{headers:{'Content-Type':'application/wasm'}});
}

async function start(){
 const retry=Number(new URLSearchParams(location.search).get('limit'))||8192;
 const limit=Math.floor(Math.min(8192,retry,graphicsLimit()));
 if(!(limit>=2048))throw Error('This graphics mode does not support a 2048 pixel drawing surface.');
 parent.slateGraphics(limit);
 // Some Chromium views (including scaled/emulated displays) report CSS pixels
 // for devicePixelContentBoxSize. eframe's other sizing path uses CSS size
 // times devicePixelRatio, keeping native resolution and input in sync.
 // Use that path in this isolated editor frame only.
 if(typeof ResizeObserverEntry!=='undefined')
  Reflect.deleteProperty(ResizeObserverEntry.prototype,'devicePixelContentBoxSize');
 const bindings=await import('../cadcraft-web-0.22.1/cadcraft-web-7e0d515c7c30a290.js');
 const wasm=await bindings.default({module_or_path:await moduleFor(limit)});
 window.wasmBindings=bindings;
 dispatchEvent(new CustomEvent('TrunkApplicationStarted',{detail:{wasm}}));
}
start().catch(error=>parent.postMessage({type:'cadcraft:failed',error:String(error)},location.origin));
