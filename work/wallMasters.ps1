param([switch]$Initialize)
$ErrorActionPreference = 'Stop'
$photo = Join-Path $env:ProgramFiles 'ArtCraft/PhotoCraft/photocraft-cli.exe'
$masters = Join-Path $PSScriptRoot 'wall-masters'
$raw = Join-Path $PSScriptRoot 'pix-test/walls'
if ($Initialize) {
  New-Item -ItemType Directory -Path $masters -Force | Out-Null
  node (Join-Path $PSScriptRoot 'pixWalls.js') $raw
  if ($LASTEXITCODE) { throw 'Wall generation failed' }
  node (Join-Path $PSScriptRoot 'pixVariations.js') $raw
  if ($LASTEXITCODE) { throw 'Variant generation failed' }
}
$keys = foreach ($family in 'wallTimber','wallStone','wallPlaster','wallClay') { $family; $family+'2'; $family+'3' }
foreach ($key in $keys) {
  $doc = Join-Path $masters "$key.pcraft"
  if ($Initialize -and !(Test-Path -LiteralPath $doc)) {
    & $photo convert (Join-Path $raw "$key.png") $doc
    if ($LASTEXITCODE) { throw "Could not create $doc" }
  }
  $info = & $photo info $doc | ConvertFrom-Json
  if ($info.width -ne 256 -or $info.height -ne 256) { throw "Expected a 256 x 256 master for $key" }
  $stage = Join-Path $masters "$key-export.png"
  & $photo convert $doc $stage
  if ($LASTEXITCODE) { throw "Could not export $key" }
  Move-Item -LiteralPath $stage -Destination (Join-Path $PSScriptRoot "$key.png") -Force
}
