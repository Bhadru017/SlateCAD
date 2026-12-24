param(
    [string]$JdkRoot,
    [string]$BuildTools,
    [string]$PlatformJar,
    [string]$OutputFolder,
    [string]$PrivateFolder
)
$ErrorActionPreference = 'Stop'
$projectDir=$PSScriptRoot
$baseDir=Split-Path -Parent $projectDir
if (!$JdkRoot) { $JdkRoot=Join-Path $baseDir '.tools/jdk-17.0.21.1+2' }
if (!$BuildTools) { $BuildTools=Join-Path $baseDir '.tools/android-15' }
if (!$PlatformJar) { $PlatformJar=Join-Path $baseDir '.tools/android-35/android.jar' }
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
$finalApk=Join-Path $OutputFolder 'SlateCAD-0.3.0.apk'
# The WebGL limit adapter in tablet/editor.js is specific to this exact release.
$engine=Join-Path $assets 'cadcraft-web-0.22.1/cadcraft-web-7e0d515c7c30a290_bg.wasm'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $engine).Hash -ne '95681D06AD1AE054488EC74F8CE7722A7C7737446E9DF46FC3BD29D89DE94BE7') {
    throw 'Unexpected CAD engine. Review the graphics limit adapter before upgrading the editor.'
}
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
    Invoke-LocalBuildStep $keytool @('-genkeypair','-alias','slate','-keyalg','RSA','-keysize','3072','-keystore',$store,'-storetype','PKCS12','-storepass:file',$pass,'-validity','7300','-dname','CN=SlateCAD Local Tablet Preview')
}
Invoke-LocalBuildStep $aapt @('compile','--dir',$res,'-o',$compiled)
Invoke-LocalBuildStep $aapt @('link','-I',$PlatformJar,'--manifest',$manifest,'-o',$rawApk,'--min-sdk-version','28','--target-sdk-version','35',$compiled)
$srcFiles=@(Get-ChildItem -LiteralPath (Join-Path $projectDir 'src') -Recurse -Filter '*.java' | ForEach-Object FullName)
$javaStubs=(Join-Path $BuildTools 'core-lambda-stubs.jar')+[IO.Path]::PathSeparator+$PlatformJar
Invoke-LocalBuildStep $javac (@('-encoding','UTF-8','-source','8','-target','8','-Xlint:-options','-bootclasspath',$javaStubs,'-d',$classes)+$srcFiles)
$classFiles=@(Get-ChildItem -LiteralPath $classes -Recurse -Filter '*.class' | ForEach-Object FullName)
Invoke-LocalBuildStep $java (@('-cp',$d8,'com.android.tools.r8.D8','--lib',$PlatformJar,'--min-api','28','--output',$dex)+$classFiles)
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open($rawApk,[IO.Compression.ZipArchiveMode]::Update)
try {
    # Add assets with Android path separators, including resources in nested folders.
    foreach ($asset in Get-ChildItem -LiteralPath $assets -File -Recurse){
        $entry='assets/'+$asset.FullName.Substring($assets.Length+1).Replace('\','/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$asset.FullName,$entry,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
    foreach ($file in Get-ChildItem -LiteralPath $dex -Filter '*.dex'){
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$file.Name,[IO.Compression.CompressionLevel]::NoCompression) | Out-Null
    }
} finally { $zip.Dispose() }
Invoke-LocalBuildStep $align @('-f','4',$rawApk,$aligned)
Invoke-LocalBuildStep $java @('-jar',$signer,'sign','--ks',$store,'--ks-key-alias','slate','--ks-pass',('file:'+$pass),'--v4-signing-enabled','false','--out',$finalApk,$aligned)
Get-Item -LiteralPath $finalApk | Select-Object FullName,Length

