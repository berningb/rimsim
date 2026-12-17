$ErrorActionPreference="Stop"
$files=Get-ChildItem -File -Include roof[1-9].png,floor[1-9].png,surfaceMasters.ps1,wallStone*.png,wallTimber*.png,wallClay*.png,wallPlaster*.png,wallMasters.ps1,*.js,*.sculta,*.glb,*.test.mjs,*.cjs,README.md,DECISIONS.md,package.json,package-lock.json,ui.html,Notices.txt -Path .\* |Where-Object {$_.Name -notin 'qa.cjs','test.cjs','pixmed.cjs','pixlantern.cjs','fortkit.cjs','profileUI.cjs','perfpalette.cjs','pixcheck.cjs','brushdebug.cjs','cornerhit.cjs','postcheck.cjs','cornercheck.cjs','corners.glb','corners.sculta' -and $_.Name -notmatch '^(pixlanterntest|showcase)'}
Compress-Archive -LiteralPath ($files.FullName + @((Resolve-Path ./wall-masters).Path,(Resolve-Path ./surface-masters).Path)) -DestinationPath ../outputs/Hearth-source.zip -Force
tar -tf ../outputs/Hearth-source.zip|Select-String 'curves|tilePaint|roofPaint|propBrush|edgeUI|waterBrush'

$zip=[System.IO.Compression.ZipFile]::Open((Resolve-Path '../outputs/Hearth-source.zip').Path,'Update')
try {
  foreach ($asset in (Get-ChildItem -File -Path ./waterArt/v1/*,./waterArt/generate.py)) {
    $path=[System.IO.Path]::GetRelativePath($PWD.Path,$asset.FullName).Replace('\','/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$asset.FullName,$path) | Out-Null
  }
} finally { $zip.Dispose() }
