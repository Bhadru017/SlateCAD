"""Bundle attribution for the offline converter with the Android application."""
from pathlib import Path
import os, tomllib
base=Path(__file__).resolve().parent
out=base.parent/"assets"/"tablet"/"dwg"
out.mkdir(parents=True,exist_ok=True)
vendor=base/"vendor"
registry=Path(os.environ.get("CARGO_HOME", Path.home()/".cargo"))/"registry"/"src"
packages=tomllib.loads((base/"Cargo.lock").read_text("utf-8"))["package"]
sections=["""CAD Lite offline DWG converter

The conversion code in craft-dwg, craft-dxf and craft-codepage comes from
https://github.com/storytold/craft-libs/tree/85856141f16244b6487273426b6b72973bc1225c
The build selects the byte conversion routines for WebAssembly and replaces
the desktop process launcher with a Web Worker. Used under the MIT license.

acadrust 0.6.9 is an unmodified separate dependency under the Mozilla Public
License 2.0. Its source is available at
https://github.com/storytold/acadrust/tree/468b9d8e317755209020d5d3f2f1c8a76210c47f
The application also includes the CADCraft NOTICE file with upstream credits.
The apartment DWG is derived from CADCraft's sample apartment DXF.

""",(vendor/"craft-libs"/"LICENSE-MIT").read_text("utf-8"),
(vendor/"acadrust"/"LICENSE").read_text("utf-8")]
groups={}
for pkg in packages:
    if "source" not in pkg: continue
    slug=pkg["name"]+"-"+pkg["version"]
    folder=next(registry.glob("*/"+slug))
    meta=tomllib.loads((folder/"Cargo.toml").read_text("utf-8"))["package"]
    names=[p for p in folder.iterdir() if p.is_file() and p.name.upper().startswith(("LICENSE","LICENCE","COPYING","NOTICE"))]
    if not names and slug.startswith("whichever-macros-"):
        names=list(next(registry.glob("*/whichever-"+pkg["version"])).glob("LICENSE*"))
    credit=slug+"  "+meta.get("license","")+"  https://crates.io/crates/"+pkg["name"]+"/"+pkg["version"]
    if not names: sections.append(credit)
    for name in sorted(names):
        text=name.read_text("utf-8",errors="replace").strip()
        groups.setdefault(text,[]).append(credit)
for text,names in groups.items():
    sections.append("\n".join(names)+"\n\n"+text)
(out/"NOTICES.txt").write_text("\n\n".join(sections)+"\n",encoding="utf-8")

