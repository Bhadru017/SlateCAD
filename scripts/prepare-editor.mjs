// Adapt the compiled editor's display strings for the offline Android host.
// The vendor files, legal notices and file-format identifiers stay intact.
// Only the verified 0.22.1 binary has these literal locations and byte widths.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const src=fileURLToPath(new URL('../assets/cadcraft-web-0.22.1/cadcraft-web-7e0d515c7c30a290_bg.wasm',import.meta.url));
const [out,version]=process.argv.slice(2);
if(!out||resolve(out)===resolve(src)||!/^\d+\.\d+\.\d+$/.test(version)||version.length>6)
 throw Error('Expected a separate build output and a display version up to six characters.');
const bytes=readFileSync(src);
if(createHash('sha256').update(bytes).digest('hex')!=='95681d06ad1ae054488ec74f8ce7722a7c7737446e9df46fc3bd29d89de94be7')
 throw Error('Review editor labels and the graphics adapter for this engine version.');
function label(offset,from,to){
 if(bytes.toString('utf8',offset,offset+from.length)!==from||Buffer.byteLength(to)>from.length)
  throw Error('Unexpected display literal at '+offset.toString(16));
 bytes.write(to.padEnd(from.length),offset,from.length,'ascii');
}

// Egui menu labels, translated display strings, Start screen and window title.
// Skip protocol symbols, font keys, plot device names and drawing metadata.
const display='CAD Lite';
const locations=[
 0x289a07e,0x289a0be,0x289b166,0x289b545,0x289b8a8,0x28c18c6,0x28c208e,
 0x28c2445,0x28c248b,0x28c3dff,0x28c91cd,0x28cbdf7,0x28cbe65,0x28cc474,
 0x28cc490,0x28d11b1,0x28d18d8,0x28d1908,0x291b15a,0x295709f,0x295a74e,
 0x295b68d,0x296acd4,0x296ad08,0x296ad2f,0x296ad59
];
for(const offset of locations)label(offset,'CADCraft',display);
for(let i=bytes.indexOf('CADCraft',0x2973900);i>=0&&i<0x2b60000;i=bytes.indexOf('CADCraft',i+8))
 label(i,'CADCraft',display);
label(0x2936a07,'CADCRAFT SAMPLE','CAD LITE SAMPLE');
for(const offset of [0x2b4a6ca,0x2b4f897,0x2b56593])label(offset,'0.22.1',version);

// About is routed to the host Credits panel. Keep the fallback clean during
// the frame between activating the menu and receiving the UI state.
label(0x2b558f9,'Computer-aided design and drafting: an open-source, clean-room CAD application written in pure Rust.',
 'Offline drafting for electrical and instrumentation drawings.');
label(0x2b5595d,'One of the Crafting Apps by the ArtCraft team and community.',
 'Open Help in the CAD Lite toolbar for assistance.');
label(0x2b55999,'getartcraft.com/apps/cadcraft','');
label(0x2b559b6,'https://getartcraft.com/apps/cadcraft','');
label(0x2b559db,'Join us on Discord','');
label(0x2b559ed,'https://discord.gg/artcraft','');
label(0x2b55a08,'MIT OR Apache-2.0. Not affiliated with Autodesk, Inc.',
 'See Help for the bundled component notices.');
if(!WebAssembly.validate(bytes))throw Error('Invalid editor build');
writeFileSync(out,bytes);
