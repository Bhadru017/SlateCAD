// One worker per operation releases all WebAssembly memory when the job ends.
import init, {open_dwg, save_dwg} from './dwg/slate_dwg.js';

self.onmessage=async ({data})=>{
 try{
  await init();
  let input=new Uint8Array(data.bytes);
  const result=data.mode==='open'?open_dwg(input):save_dwg(input,data.version);
  const notes=result.notes();
  const bytes=result.bytes();
  self.postMessage({bytes:bytes.buffer,notes},[bytes.buffer]);
 }catch(e){
  const error=e instanceof WebAssembly.RuntimeError
    ? 'This drawing could not be converted within the device’s memory or format limits.'
    : String(e?.message||e);
  self.postMessage({error});
 }
};

