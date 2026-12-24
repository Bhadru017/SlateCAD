param(
    [string]$Bindgen = 'wasm-bindgen',
    [string]$SourceCache = (Join-Path $PSScriptRoot 'vendor')
)
$ErrorActionPreference = 'Stop'
$dwgOut = Join-Path $PSScriptRoot '../assets/tablet/dwg'
$target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { Join-Path $PSScriptRoot 'target' }
$originalFlags = $env:RUSTFLAGS
try {
    $env:RUSTFLAGS = '-C link-arg=--max-memory=805306368 -C link-arg=-zstack-size=8388608'
    python (Join-Path $PSScriptRoot 'prepare.py') $SourceCache
    if ($LASTEXITCODE -ne 0) { throw 'Unable to prepare the converter sources' }
    cargo fetch --locked --manifest-path (Join-Path $PSScriptRoot 'Cargo.toml')
    if ($LASTEXITCODE -ne 0) { throw 'Unable to fetch the dependencies and license files' }
    cargo build --manifest-path (Join-Path $PSScriptRoot 'Cargo.toml') --release --locked --target wasm32-unknown-unknown --jobs 4
    if ($LASTEXITCODE -ne 0) { throw 'Unable to compile the converter' }
    & $Bindgen --target web --out-dir $dwgOut (Join-Path $target 'wasm32-unknown-unknown/release/slate_dwg.wasm')
    if ($LASTEXITCODE -ne 0) { throw 'Unable to create the WebAssembly bindings' }
    python (Join-Path $PSScriptRoot 'notices.py')
    if ($LASTEXITCODE -ne 0) { throw 'Unable to assemble the license notices' }
    node (Join-Path $PSScriptRoot 'sample.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Unable to create the DWG sample' }
} finally { $env:RUSTFLAGS = $originalFlags }

