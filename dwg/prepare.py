"""Fetch pinned upstream code into the local, ignored build directory."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import shutil, tarfile, sys

base = Path(__file__).resolve().parent
vendor = base / "vendor"
cache = Path(sys.argv[1]) if len(sys.argv)>1 else vendor
cache.mkdir(parents=True,exist_ok=True)
versions = {
    "acadrust": ("468b9d8e317755209020d5d3f2f1c8a76210c47f",
                 "ed1c18d70e0d80faadb44d0ccf171ba1b01628b313364749387f82ba58cfc140"),
    "craft-libs": ("85856141f16244b6487273426b6b72973bc1225c",
                   "6379b59a500bb013a1778ec7b79ed1800975591c21a4891676e7d8ece8765c98")
}
for repo, (rev, digest) in versions.items():
    archive = cache / (repo + ".tar.gz")
    if not archive.exists():
        with urlopen(f"https://codeload.github.com/storytold/{repo}/tar.gz/{rev}") as response, archive.open("wb") as out:
            shutil.copyfileobj(response, out)
    if sha256(archive.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected source archive for {repo}")
    with tarfile.open(archive) as tree:
        for item in tree:
            prefix = f"{repo}-{rev}/"
            if not item.isfile() or not item.name.startswith(prefix):
                continue
            name = item.name[len(prefix):]
            if ".." in Path(name).parts or Path(name).is_absolute():
                raise ValueError("Unexpected archive path")
            folders = ("src/", "examples/") if repo=="acadrust" else ("crates/codepage/","crates/dxf/","crates/dwg/")
            if not name.startswith(folders) and name not in ("Cargo.toml","LICENSE","LICENSE-MIT","LICENSE-APACHE","NOTICE","README.md"):
                continue
            dest = vendor / repo / name
            dest.parent.mkdir(parents=True,exist_ok=True)
            with tree.extractfile(item) as f, dest.open("wb") as out:
                shutil.copyfileobj(f,out)

# The upstream desktop package disables wasm and uses a process worker.
# Keep the byte converters unchanged and host them in a dedicated Web Worker.
craft = vendor / "craft-libs"
(craft/"Cargo.toml").write_text("""[workspace]
members = ["crates/dwg", "crates/codepage", "crates/dxf"]
resolver = "3"
[workspace.package]
edition = "2024"
rust-version = "1.95"
license = "MIT OR Apache-2.0"
version = "0.1.0"
repository = "https://github.com/storytold/craft-libs"
[workspace.lints.rust]
unsafe_code = "warn"
[workspace.dependencies]
craft-codepage = { path = "crates/codepage" }
craft-dxf = { path = "crates/dxf" }
acadrust = { path = "../acadrust", default-features = false }
log = "0.4"
kurbo = "0.13"
thiserror = "2"
encoding_rs = "0.8.35"
""", encoding="utf-8")
dwg=craft/"crates/dwg"
manifest=(dwg/"Cargo.toml").read_text(encoding="utf-8")
(dwg/"Cargo.toml").write_text(manifest.split("# acadrust")[0] + "[dependencies]\nacadrust = { workspace = true }\ncraft-dxf = { workspace = true }\nlog = { workspace = true }\n", encoding="utf-8")
(dwg/"build.rs").write_text('fn main() { println!("cargo::rustc-check-cfg=cfg(no_dwg_bridge)"); }\n',encoding="utf-8")
source=dwg/"src/lib.rs"
code=source.read_text(encoding="utf-8")
begin=code.index("#[cfg(not(no_dwg_bridge))]\npub mod worker;")
end=code.index("#[cfg(not(no_dwg_bridge))]\nmod proxy_transport;")
source.write_text(code[:begin]+code[end:],encoding="utf-8")

