const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Rowan Grove",
  b: [{ id: "home", x: 0, z: 0, w: 4, d: 4, floors: 2, type: "cottage", r: 0 }],
  p: [],
  offsets: {},
  mods: {},
};
function project(x, z, y = 0.45) {
  const s =
    1.16 ** 4 * Math.min((viewport.width - 268) / 39, viewport.height / 29);
  const cos = Math.cos(1.15),
    sin = Math.sin(1.15);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        s *
          ((x * sin + z * cos) * Math.sin(0.843) + (2.4 - y) * Math.cos(0.843)),
    ),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const home = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
  const click = (t) => p.getByTitle(t, { exact: true }).click();
  const shot = (label, whole = false) =>
    p.screenshot({
      path: "inward-" + label + ".png",
      ...(whole ? {} : { clip: { x: 518, y: 92, width: 870, height: 790 } }),
    });
  const ready = () => p.waitForSelector("#tiles button");
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await ready();

    const { contains } = await import("./shape.js");
    const { mouse, keyboard } = p;
    await p.locator("#layers select").selectOption("1");
    for (let i = 0; i < 4; i++) await click("Zoom in");

    await mouse.move(1250, 550);
    await mouse.down({ button: "middle" });
    await mouse.move(1190, 579, { steps: 4 });
    await mouse.up({ button: "middle" });
    const failures = [];
    for (const [name, x, z, y, direction, level, cellX, preselect] of [
      ["side", 2.12, 1.24, 1.6, -1, 0, 1.5, true],
      ["rear", -1.26, -1.94, 4.75, 1, 1, -1.5, false],
      ["front", -1.4, 2.12, 1.6, -1, 0, -1.5, false],
    ]) {
      const start = project(x, z, y),
        end =
          name === "side" ? project(x - 1, z, y) : project(x, z + direction, y);
      await mouse.move(...start);
      await p.waitForTimeout(240);
      const hover = await p.locator("#view").getAttribute("data-hover");
      if (preselect) await mouse.click(...start);
      await shot(name + "-before");
      await keyboard.down("Alt");
      await p.waitForTimeout(200);
      const label = p.locator("#edgeUI span");
      const active = await label.isVisible();
      await shot(name + "-hover");
      await mouse.down();
      await mouse.move(...end, { steps: 5 });
      const delta = await label.textContent();
      await mouse.up();
      await keyboard.up("Alt");
      await mouse.move(1400, 700);
      const b = await home();
      const missing = [];
      for (let f = 0; f < 2; f++)
        for (let z = -1.5; z < 2; z++)
          for (let x = -1.5; x < 2; x++)
            if (!contains(b, f, x, z)) missing.push([f, x, z]);
      console.log({ name, start, end, hover, active, delta, missing });
      if (
        !active ||
        (name === "rear"
          ? !["window", "building"].includes(hover)
          : hover !== "window") ||
        JSON.stringify(missing) !==
          JSON.stringify([[level, cellX, -direction * 1.5]])
      )
        failures.push(name);
      if (JSON.stringify(b) !== JSON.stringify(seed.b[0])) {
        await click("Undo");
        assert.deepEqual(await home(), seed.b[0]);
        await click("Redo");
        assert.deepEqual(await home(), b);
        await click("Undo");
      }
      await keyboard.press("Escape");
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
})();
