# Hearth artwork

Whenever creating or editing a 3D model, use the $sculta skill and perform the modeling in Sculta. Ask before substituting another modeling tool.

Pix and other art workers can run these installed CLIs headlessly for 2D illustration and texture work. Use PowerShell from the project root. Keep experiments under work/ and preserve the original artwork. Use fresh output paths for each run.

## VectorCraft

For heraldry, icons and vector illustrations, retain the editable source and check the raster export at game size. These commands use the shield example in work/pix-test.

```powershell
$vector = 'C:/Program Files/ArtCraft/VectorCraft/vectorcraft-cli.exe'
& $vector --safe-mode convert work/pix-test/shield.svg work/crest.vectorcraft
& $vector --safe-mode convert work/crest.vectorcraft work/crest.png --width 256
```

## PhotoCraft

For raster documents, layers, format conversion and batch work, inspect the input with info and use commands to check engine parameters before running actions.

```powershell
$photo = 'C:/Program Files/ArtCraft/PhotoCraft/photocraft-cli.exe'
& $photo info work/pix-test/shield.png
& $photo convert work/pix-test/shield.png work/crest.pcraft
& $photo convert work/crest.pcraft work/crest-preview.png
```

## TextureCraft

Use existing Sculta assets as read-only inputs for UV inspection and texture map export. Check the UV report first. If uvsGenerated is true, the exported maps rely on temporary UVs and cannot be assumed to match the original GLB. Resolve any mesh or UV changes in Sculta. Inspect each texture set before using it in Hearth.

```powershell
$texture = 'C:/Program Files/TextureCraft/texturecraft-cli.exe'
& $texture --no-prefs --threads 2 info work/stovekit.glb
& $texture --no-prefs --threads 2 export work/stovekit.glb work/test-maps --size 128
```

Texture export accepts powers of two from 128 to 8192. Start small because each material can produce several maps. The stove example produces 110 files.
