# Hearth

Hearth is a browser-based 3D town builder with editable terrain, multi-storey buildings, weather and playable villagers.

Download [Hearth.html](outputs/Hearth.html) and open it locally in a desktop browser with WebGL 2. Export maps as JSON to back them up or move them between browsers.

## Build and test

Use Node.js 22.12 or later. From the repository root run

```sh
cd work
npm ci
node build.cjs
node --test *.test.mjs
```

The build produces a standalone HTML file in `outputs/`. See [the editor guide](work/README.md) for controls and asset workflows and [notices](work/Notices.txt) for third-party credits.
