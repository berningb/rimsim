const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Juniper",
  mods: {},
  offsets: {},
  p: [],
  b: [
    {
      id: "entry",
      x: 0,
      z: 0,
      w: 14,
      d: 6,
      floors: 1,
      r: 0,
      type: "cottage",
      windows: { "0:0:0:0": { deleted: true }, "0:0:0:2": { deleted: true } },
    },
  ],
};
const url = pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href;
function wall(x, y = 1.5, z = 3) {
  const scale = Math.min((viewport.width - 268) / 39, viewport.height / 29);
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61);
  return [
    Math.round(viewport.width / 2 + 134 + scale * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        scale *
          ((x * sin + z * cos) * Math.sin(0.64) + (2.4 - y) * Math.cos(0.64)),
    ),
  ];
}
async function run(browser, type) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const { mouse, keyboard } = page;
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const stamp = page.locator('#tiles [data-t="' + type + '"]');
  const capture = (phase) =>
    page.screenshot({
      path: "ghost-" + type + "-" + phase + ".png",
      clip: { x: 540, y: 230, width: 820, height: 590 },
    });
  const preview = async (x, phase) => {
    const before = await data();
    await mouse.move(...wall(x));
    await page.waitForFunction(
      (t) => document.querySelector("#view").dataset.ghost === t,
      type,
    );
    await page.waitForTimeout(180);
    assert.deepEqual(await data(), before, "Preview must not persist changes");
    await capture(phase);
  };
  const escape = async () => {
    await keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector("#view").dataset.ghost,
    );
  };
  const position = (m) => {
    const b = m.b[0];
    if (type === "door") {
      assert.equal(b.entries?.length, 1);
      const [entry] = b.entries;
      assert.equal(entry.f, 0);
      assert.equal(entry.side, 0);
      assert.equal(entry.z, 3);
      return entry.x;
    }
    const panes = Object.entries(b.windows).filter(
      ([k, v]) =>
        k.startsWith("0:0:0:") && !v.deleted && Number.isFinite(v.fraction),
    );
    assert.equal(
      panes.length,
      1,
      "Only one added window must exist on the facade",
    );
    return panes[0][1].fraction * b.w - b.w / 2;
  };
  try {
    await page.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await page.goto(url);
    await page.getByRole("button", { name: "Doors", exact: true }).click();
    await stamp.click();
    await preview(-4, "cancel");
    await escape();
    assert.deepEqual(await data(), seed);
    await stamp.click();
    await preview(-4, "place");
    await mouse.click(...wall(-4));
    const placed = await data();
    const x = position(placed);
    assert.ok(
      Math.abs(x + 4) < 0.3,
      "First click must commit the previewed position",
    );
    await escape();
    await mouse.move(1430, 520);
    const src = wall(x, type === "door" ? 1.15 : 1.6, 3.1);
    await mouse.move(...src);
    await page.waitForFunction(
      (t) => document.querySelector("#view").dataset.hover === t,
      type,
    );
    await mouse.click(...src);
    await preview(4, "move");
    await mouse.click(...wall(4));
    const moved = await data();
    assert.ok(
      Math.abs(position(moved) - 4) < 0.3,
      "Second click must relocate to the new position",
    );
    await escape();
    await page.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await data(), placed);
    await page.getByTitle("Redo", { exact: true }).click();
    assert.deepEqual(await data(), moved);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), moved);
    assert.deepEqual(errors, []);
    console.log(
      type,
      "preview, Escape, place, select, relocate, undo/redo and reload passed",
    );
  } catch (e) {
    console.error(
      type,
      await page.locator("#view").evaluate((el) => ({ ...el.dataset })),
      JSON.stringify(await data()),
    );
    await page.screenshot({ path: "ghost-" + type + "-error.png" });
    throw e;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const failures = [];
    for (const type of ["door", "window"]) {
      try {
        await run(browser, type);
      } catch (e) {
        failures.push(e);
        console.error(e);
      }
    }
    assert.equal(failures.length, 0);
  } finally {
    await browser.close();
  }
})();
