const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const viewport = { width: 1650, height: 1060 };
const seed = { name: "Grid", b: [], p: [], mods: {}, offsets: {} };
let zoom = 1;
function project(x, z, y = 0) {
  const s = Math.min((viewport.width - 268) / 39, viewport.height / 29) * zoom;
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        s * ((x * sin + z * cos) * Math.sin(0.64) + (2.4 - y) * Math.cos(0.64)),
    ),
  ];
}
function aligned(b) {
  for (const t of [
    { dx: 0, dz: 0, w: b.w, d: b.d },
    ...(b.plans || []),
    ...(b.wings || []),
  ]) {
    for (const sign of [-1, 1]) {
      assert.ok(
        Number.isInteger(b.x + t.dx + (sign * t.w) / 2),
        "x edges " + JSON.stringify(b),
      );
      assert.ok(
        Number.isInteger(b.z + t.dz + (sign * t.d) / 2),
        "z edges " + JSON.stringify(b),
      );
    }
  }
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(3500);
  const click = (t) => page.getByTitle(t, { exact: true }).click();
  const map = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const shot = (label) =>
    page.screenshot({
      path: "grid-" + label + ".png",
      clip: { x: 335, y: 95, width: 1210, height: 825 },
    });
  const mouse = page.mouse;
  async function place(type, x, z) {
    const item = page.locator('[data-t="' + type + '"]');
    await item.scrollIntoViewIfNeeded();
    await item.hover();
    await mouse.down();
    await mouse.move(...project(x, z), { steps: 5 });
    await mouse.up();
  }
  try {
    await page.addInitScript((s) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(s));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await place("studio", -7.13, -2.9);
    await place("tower", 6.28, -2.37);
    await place("cottage", 0.18, 3.17);
    const start = await map();
    assert.deepEqual(
      start.b.map((v) => [v.type, v.w, v.d]),
      [
        ["studio", 5, 5],
        ["tower", 4, 4],
        ["cottage", 6, 5],
      ],
    );
    start.b.forEach(aligned);
    console.log(
      "Aligned odd, even, mixed",
      start.b.map((b) => [b.x, b.z]),
    );
    const building = async () => (await map()).b[2];
    for (let r = 1; r <= 4; r++) {
      await click("Rotate (R)");
      const b = await building();
      aligned(b);
      assert.equal(b.r, r % 4);
      assert.deepEqual([b.w, b.d], r % 2 ? [5, 6] : [6, 5]);
      console.log("turn", r, b.x, b.z);
    }
    const before = await building();
    await page.keyboard.press("Escape");
    await click("Props");
    await place("bush", -5.83, 3.08);
    const prop = (await map()).p[0];
    assert.deepEqual([prop.x, prop.z], [-5.5, 3.5]);
    await page.keyboard.press("Escape");
    await mouse.move(1480, 500);
    await shot("exterior");
    await page.locator("#layers select").selectOption("0");
    const x = before.x - before.w / 2 + 0.5,
      z = before.z + before.d / 2;
    await page.keyboard.down("Alt");
    try {
      await mouse.move(...project(x, z, 0.48));
      const label = page.locator("#edgeUI span");
      await label.waitFor({ state: "visible" });
      assert.match(await label.innerText(), /Width 1 m/);
      await mouse.down();
      await mouse.move(...project(x, z + 1, 0.48), { steps: 3 });
      await shot("drag");
      await mouse.up();
    } finally {
      await page.keyboard.up("Alt");
    }
    const after = await building();
    aligned(after);
    assert.equal(after.wings?.length, 1);
    const wing = after.wings[0];
    assert.deepEqual(
      [wing.w, wing.d, after.x + wing.dx, after.z + wing.dz],
      [1, 1, x, z + 0.5],
    );
    await page.keyboard.press("Escape");
    await mouse.move(1480, 510);
    await click("Zoom in");
    zoom *= 1.16;
    await shot("cells");
    await click("Undo");
    assert.deepEqual(await building(), before);
    await click("Redo");
    assert.deepEqual(await building(), after);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await building(), after);
    assert.deepEqual(errors, []);
    console.log(
      "Outdoor prop centered, one-cell extension, undo/redo/reload passed",
    );
  } catch (e) {
    await page.screenshot({ path: "grid-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
