param(
    [string]$JdkRoot,
    [string]$BuildTools,
    [string]$PlatformJar,
    [string]$OutputFolder,
    [string]$PrivateFolder,
    [switch]$Bundle,
    [string]$BundleTool
)
$ErrorActionPreference = 'Stop'
$projectDir=$PSScriptRoot
$baseDir=Split-Path -Parent $projectDir
if (!$JdkRoot) { $JdkRoot=Join-Path $baseDir '.tools/jdk-17.0.21.1+2' }
if (!$BuildTools) { $BuildTools=Join-Path $baseDir '.tools/android-15' }
if (!$PlatformJar) { $PlatformJar=Join-Path $baseDir '.tools/android-36/android.jar' }
if ($Bundle) {
    if (!$BundleTool) { $BundleTool=Join-Path $baseDir '.tools/bundletool-all-1.18.3.jar' }
    # Official release https://github.com/google/bundletool/releases/tag/1.18.3
    if (!(Test-Path -LiteralPath $BundleTool) -or
        (Get-FileHash -Algorithm SHA256 -LiteralPath $BundleTool).Hash -ne 'a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29') {
        throw 'Use -BundleTool with the official bundletool-all-1.18.3.jar from google/bundletool.'
    }
}
if (!$OutputFolder) { $OutputFolder=$baseDir }
if (!$PrivateFolder) { $PrivateFolder=Join-Path $baseDir '.local-signing' }
$workDir=Join-Path $baseDir ('.tools/out-'+[Guid]::NewGuid().ToString('N').Substring(0,8))
$classes=Join-Path $workDir 'classes'
$dex=Join-Path $workDir 'dex'
New-Item -ItemType Directory -Force -Path $workDir,$classes,$dex,$OutputFolder,$PrivateFolder | Out-Null
function Invoke-LocalBuildStep {
    param([string]$Program,[string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Unable to finish $Program" }
}
$java=Join-Path $JdkRoot 'bin/java.exe'
$javac=Join-Path $JdkRoot 'bin/javac.exe'
$keytool=Join-Path $JdkRoot 'bin/keytool.exe'
$aapt=Join-Path $BuildTools 'aapt2.exe'
$align=Join-Path $BuildTools 'zipalign.exe'
$d8=Join-Path $BuildTools 'lib/d8.jar'
$signer=Join-Path $BuildTools 'lib/apksigner.jar'
$manifest=Join-Path $projectDir 'AndroidManifest.xml'
$res=Join-Path $projectDir 'res'
$assets=Join-Path $projectDir 'assets'
$compiled=Join-Path $workDir 'resources.zip'
$rawApk=Join-Path $workDir 'packaged.apk'
$aligned=Join-Path $workDir 'aligned.apk'
$metadata=([xml](Get-Content -LiteralPath $manifest -Raw)).manifest
$fileStem=($metadata.application.label -replace '\s+','-')+'-'+$metadata.versionName
$finalApk=Join-Path $OutputFolder ($fileStem+'.apk')
foreach ($artwork in 'cad_lite.svg','plc.svg','welcome.css','plc-architecture.dxf','plc-panel-ga.dxf') {
    if (!(Test-Path -LiteralPath (Join-Path $assets "tablet/$artwork"))) { throw "Missing welcome screen asset $artwork" }
}
# The WebGL limit adapter in tablet/editor.js is specific to this exact release.
$engine=Join-Path $assets 'cadcraft-web-0.22.1/cadcraft-web-7e0d515c7c30a290_bg.wasm'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $engine).Hash -ne '95681D06AD1AE054488EC74F8CE7722A7C7737446E9DF46FC3BD29D89DE94BE7') {
    throw 'Unexpected CAD engine. Review the graphics limit adapter before upgrading the editor.'
}
$editorBuild=Join-Path $workDir 'editor.wasm'
Invoke-LocalBuildStep 'node' @((Join-Path $projectDir 'scripts/prepare-editor.mjs'),$editorBuild,$metadata.versionName)
foreach ($required in 'tablet/dwg/slate_dwg_bg.wasm','tablet/dwg/slate_dwg.js','tablet/dwg/NOTICES.txt','tablet/apartment.dwg') {
    if (!(Test-Path -LiteralPath (Join-Path $assets $required))) { throw "Missing $required. Run dwg/build.ps1 first." }
}
$store=Join-Path $PrivateFolder 'preview.p12'
$pass=Join-Path $PrivateFolder 'preview.pass'
if (!(Test-Path -LiteralPath $store)) {
    $bytes=New-Object byte[] 32
    $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    [IO.File]::WriteAllText($pass,[Convert]::ToBase64String($bytes),[Text.Encoding]::ASCII)
    Invoke-LocalBuildStep $keytool @('-genkeypair','-alias','slate','-keyalg','RSA','-keysize','3072','-keystore',$store,'-storetype','PKCS12','-storepass:file',$pass,'-validity','7300','-dname','CN=Bhadran')
}
Invoke-LocalBuildStep $aapt @('compile','--dir',$res,'-o',$compiled)
$linkArgs=@('link','-I',$PlatformJar,'--manifest',$manifest,'--min-sdk-version','28','--target-sdk-version','36')
Invoke-LocalBuildStep $aapt ($linkArgs+@('-o',$rawApk,$compiled))
$srcFiles=@(Get-ChildItem -LiteralPath (Join-Path $projectDir 'src') -Recurse -Filter '*.java' | ForEach-Object FullName)
$javaStubs=(Join-Path $BuildTools 'core-lambda-stubs.jar')+[IO.Path]::PathSeparator+$PlatformJar
Invoke-LocalBuildStep $javac (@('-encoding','UTF-8','-source','8','-target','8','-Xlint:-options','-bootclasspath',$javaStubs,'-d',$classes)+$srcFiles)
$classFiles=@(Get-ChildItem -LiteralPath $classes -Recurse -Filter '*.class' | ForEach-Object FullName)
Invoke-LocalBuildStep $java (@('-cp',$d8,'com.android.tools.r8.D8','--lib',$PlatformJar,'--min-api','28','--output',$dex)+$classFiles)
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Add-AndroidPayload {
    param([IO.Compression.ZipArchive]$Zip,[string]$DexPrefix)
    # Add assets with Android path separators, including resources in nested folders.
    foreach ($asset in Get-ChildItem -LiteralPath $assets -File -Recurse){
        $entry='assets/'+$asset.FullName.Substring($assets.Length+1).Replace('\','/')
        $assetSource=if ($asset.FullName -eq $engine) { $editorBuild } else { $asset.FullName }
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$assetSource,$entry,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
    foreach ($file in Get-ChildItem -LiteralPath $dex -Filter '*.dex'){
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,($DexPrefix+$file.Name),[IO.Compression.CompressionLevel]::NoCompression) | Out-Null
    }
}
$zip=[IO.Compression.ZipFile]::Open($rawApk,[IO.Compression.ZipArchiveMode]::Update)
try { Add-AndroidPayload $zip '' } finally { $zip.Dispose() }
Invoke-LocalBuildStep $align @('-f','4',$rawApk,$aligned)
Invoke-LocalBuildStep $java @('-jar',$signer,'sign','--ks',$store,'--ks-key-alias','slate','--ks-pass',('file:'+$pass),'--v4-signing-enabled','false','--out',$finalApk,$aligned)
Invoke-LocalBuildStep $java @('-jar',$signer,'verify',$finalApk)
Get-Item -LiteralPath $finalApk | Select-Object FullName,Length

if ($Bundle) {
    # App Bundle modules use protobuf resources and a separate manifest directory.
    $module=Join-Path $workDir 'base.zip'
    Invoke-LocalBuildStep $aapt ($linkArgs+@('--proto-format','-o',$module,$compiled))
    $zip=[IO.Compression.ZipFile]::Open($module,[IO.Compression.ZipArchiveMode]::Update)
    try {
        $original=$zip.GetEntry('AndroidManifest.xml')
        $source=$original.Open()
        try {
            $target=$zip.CreateEntry('manifest/AndroidManifest.xml').Open()
            try { $source.CopyTo($target) } finally { $target.Dispose() }
        } finally { $source.Dispose() }
        $original.Delete()
        Add-AndroidPayload $zip 'dex/'
    } finally { $zip.Dispose() }
    $unsigned=Join-Path $workDir 'unsigned.aab'
    $signed=Join-Path $workDir 'signed.aab'
    $finalBundle=Join-Path $OutputFolder ($fileStem+'.aab')
    Invoke-LocalBuildStep $java @('-jar',$BundleTool,'build-bundle',('--modules='+$module),('--output='+$unsigned))
    $jarSigner=Join-Path $JdkRoot 'bin/jarsigner.exe'
    $keyArgs=@('-keystore',$store,'-storetype','PKCS12','-storepass:file',$pass)
    Invoke-LocalBuildStep $jarSigner ($keyArgs+@('-signedjar',$signed,$unsigned,'slate'))
    Invoke-LocalBuildStep $jarSigner ($keyArgs+@('-verify','-strict',$signed,'slate'))
    Invoke-LocalBuildStep $java @('-jar',$BundleTool,'validate',('--bundle='+$signed))
    Copy-Item -LiteralPath $signed -Destination $finalBundle -Force
    Get-Item -LiteralPath $finalBundle | Select-Object FullName,Length
}

