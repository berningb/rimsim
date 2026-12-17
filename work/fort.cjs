const { chromium } = require("playwright"),
  fs = require("fs");
const scene = {
  name: "Oakwatch",
  b: [
    { id: "house", x: -3, z: -5, type: "cottage", w: 6, d: 5, r: 0, floors: 1 },
  ],
  p: [],
  water: [],
  mods: {},
  offsets: {},
};
function add(type, x, z, r = 0) {
  scene.p.push({ type, x, z, id: "oak" + scene.p.length, r, f: 0 });
}
for (let z = -2; z < 15; z += 2) add("path", 0, z);
scene.b.push({
  type: "forttower",
  id: "sentry",
  x: -7.5,
  z: 2.5,
  r: 0,
  w: 3,
  d: 3,
  floors: 2,
  noEntry: true,
});
scene.b.push({
  type: "bastion",
  id: "keep",
  x: 6.5,
  z: 2.5,
  r: 0,
  w: 3,
  d: 3,
  floors: 2,
  crown: "flat",
});
for (let x = -6; x < 5; x++)
  if (x < -1 || x > 1) add(x < -1 ? "stakes" : "braced", x + 0.5, 3);
add("fortgate", 0.5, 3);
for (let z = -8; z < 1; z++) {
  add("stakes", -8, z + 0.5, 1);
  add("braced", 7, z + 0.5, 1);
}
for (let x = -8; x < 7; x++) add("stakes", x + 0.5, -8);
for (let x of [-1.5, 2.5]) add("lamp", x, 4.5);
for (let x of [-4, -6, 4]) add("bush", x + 0.5, 4.5);
for (let [x, z] of [
  [-3, 5],
  [4, 5],
  [-6, 4],
  [3, 4],
  [-5, 5],
  [8, 4],
  [6, 4],
  [-9, 4],
  [2, 6],
  [-4, -2],
])
  add("flowers", x + 0.5, z + 0.5);
for (let [x, z] of [
  [-11, 4],
  [-10, -2],
  [-12, -4],
  [-11, -6],
  [-10, -9],
  [-6, -10],
  [-3, -12],
  [-1, -11],
  [2, -10],
  [4, -11],
  [6, -10],
  [9, -8],
  [10, -5],
  [9, -3],
  [11, 0],
  [10, 3],
  [9, 6],
  [11, 6],
  [-7, 9],
  [-10, 8],
  [-12, 0],
  [8, 10],
])
  add(x % 3 ? "pine" : "tree", x + 0.5, z + 0.5);
add("chest", -4, 0.5);
add("crate", 4.5, -1.5);
add("lantern", -2.5, 0.5);
add("well", 3, -5);
fs.writeFileSync("../outputs/Oakwatch.json", JSON.stringify(scene, null, 2));
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1672, height: 1044 },
    });
    p.on("pageerror", console.error);
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await p.addInitScript(
      (map) => localStorage.setItem("hearth.map.v1", JSON.stringify(map)),
      scene,
    );
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button", { timeout: 5000 });
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    await click("Defense");
    await p.locator("#layers select").selectOption("6");
    await click("Toggle grid");
    for (let i = 0; i < 3; i++) await click("Zoom in");
    await p.mouse.move(100, 100);
    await p.waitForTimeout(300);
    await p.screenshot({
      path: "../outputs/Oakwatch.png",
      clip: { x: 310, y: 85, width: 1320, height: 786 },
    });
    await p.screenshot({ path: "fort-full.png" });
  } finally {
    await browser.close();
  }
})();
