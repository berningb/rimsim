const fs = require("node:fs");
const path = require("node:path");

// Publish only the standalone game. Local outputs can include private maps.
const dist = path.join(__dirname, "dist");
fs.mkdirSync(dist, { recursive: true });
fs.copyFileSync(path.join(__dirname, "outputs", "Hearth.html"), path.join(dist, "index.html"));
