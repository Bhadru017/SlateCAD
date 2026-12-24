// Produce the app's editable DWG example from the original CADCraft sample.
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import init,{save_dwg} from '../assets/tablet/dwg/slate_dwg.js';

const folder=new URL('../assets/tablet/',import.meta.url);
const moduleFile=new URL('dwg/slate_dwg_bg.wasm',folder);
await init({module_or_path:await readFile(moduleFile)});
const original=await readFile(new URL('apartment.dxf',folder));
const copy=save_dwg(original,'AC1032');
console.log(copy.notes()||'No omissions reported while exporting the sample.');
const bytes=copy.bytes();
const path=new URL('apartment.dwg',folder);
await writeFile(path,bytes);
console.log(fileURLToPath(path),bytes.byteLength,'bytes');

