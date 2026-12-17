param([switch]$Initialize)
$ErrorActionPreference='Stop'
$photo=Join-Path $env:ProgramFiles 'ArtCraft/PhotoCraft/photocraft-cli.exe'
$masters=Join-Path $PSScriptRoot 'surface-masters'
$raw=Join-Path $PSScriptRoot 'pix-test/surfaces'
if($Initialize){
  New-Item -ItemType Directory -Path $masters -Force|Out-Null
  node (Join-Path $PSScriptRoot 'pixSurfaces.js') $raw
  if($LASTEXITCODE){throw 'Surface generation failed'}
}
foreach($kind in 'roof','floor'){
 foreach($n in 1..9){
  $key="$kind$n"
  $doc=Join-Path $masters "$key.pcraft"
  if($Initialize -and !(Test-Path -LiteralPath $doc)){
   & $photo convert (Join-Path $raw "$key.png") $doc
   if($LASTEXITCODE){throw "Could not create $doc"}
  }
  $stage=Join-Path $masters "$key-export.png"
  & $photo convert $doc $stage
  if($LASTEXITCODE){throw "Could not export $key"}
  Move-Item -LiteralPath $stage -Destination (Join-Path $PSScriptRoot "$key.png") -Force
 }
}
