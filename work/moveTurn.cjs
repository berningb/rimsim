const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1672, height: 1044 },
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const map = {
      name: "Seams",
      b: [],
      mods: {},
      offsets: {},
      p: ["bush", "table", "bridge"].map((type, i) => ({
        type,
        id: type,
        x: -1.5,
        z: i * 2 - 1.5,
        r: 0,
      })),
      water: [-1.5, -0.5, 0.5, 1.5, 2.5].map((x) => ({ x, z: 2.5 })),
    };
    await page.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      map,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    const { keyboard, mouse } = page;
    await keyboard.press("t");
    for (let i = 0; i < 8; i++)
      await page.getByTitle("Zoom in", { exact: true }).click();
    const s = 36 * 1.16 ** 8;
    const screen = (x, z) => [970 + x * s, 522 + z * s];
    const turns = {};
    async function drag(type, from, to, expected, alt = true) {
      await mouse.move(...screen(...from));
      if (alt) await keyboard.down("Alt");
      await mouse.down();
      await mouse.move(
        ...screen((from[0] + to[0]) / 2, (from[1] + to[1]) / 2),
        { steps: 3 },
      );
      await keyboard.press("r");
      await mouse.move(...screen(...to), { steps: 3 });
      await mouse.up();
      if (alt) await keyboard.up("Alt");
      const prop = await page.evaluate(
        (id) =>
          JSON.parse(localStorage.getItem("hearth.map.v1")).p.find(
            (p) => p.id === id,
          ),
        type,
      );
      assert.equal(prop.r, (turns[type] = (turns[type] || 0) + 1), type);
      assert.deepEqual(
        [prop.x, prop.z, prop.spanX, prop.spanZ],
        [...expected, undefined, undefined],
        type,
      );
    }
    await drag("bush", [-1.5, -1.5], [1.05, -1.4], [1, -1.5]);
    await drag("bush", [1, -1.5], [2.4, -0.98], [2.5, -1]);
    await drag("bush", [2.5, -1], [0.9, -1.1], [0.5, -1.5], false);
    await drag("table", [-1.5, 0.5], [1, 0.5], [1, 0.5]);
    await drag("bridge", [-1.5, 2.5], [1, 2.5], [1, 2.5]);
    assert.deepEqual(errors, []);
    console.log(
      "Simultaneous movement and R rotation passed with regular and Alt-drag.",
    );
  } finally {
    await browser.close();
  }
})();
