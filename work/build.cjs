const fs = require("fs"),
  es = require("esbuild");
let code = es.buildSync({
  entryPoints: ["app.js"],
  bundle: true,
  write: false,
  minify: true,
  loader: { ".glb": "dataurl", ".png": "dataurl" },
}).outputFiles[0].text;
let html = fs
  .readFileSync("ui.html", "utf8")
  .replace(
    "FONTDATA",
    fs
      .readFileSync(
        "node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2",
      )
      .toString("base64"),
  );
fs.mkdirSync("../outputs", { recursive: true });
fs.writeFileSync(
  "../outputs/Hearth.html",
  html +
    "<!--" +
    fs.readFileSync("Notices.txt", "utf8").replaceAll("--", "- -") +
    "-->" +
    "<script>" +
    code.replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
