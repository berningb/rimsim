const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
// Exactly 36 CSS pixels per metre makes integer grid endpoints unambiguous.
const viewport = { width: 1672, height: 1044 };
const point = (x, z) => [
  viewport.width / 2 + 134 + 36 * x,
  viewport.height / 2 + 36 * z,
];
const seed = { name: "Studio", b: [], p: [], mods: {}, offsets: {} };
seed.b.push(
  { id: "a", type: "cottage", x: -11, z: -2, w: 4, d: 4, r: 0, floors: 2 },
  { id: "b", type: "shop", x: -5, z: -2, w: 4, d: 4, r: 1, floors: 1 },
);
seed.p.push(
  { id: "green", type: "bush", x: -8.5, z: -1.5, r: 2 },
  { id: "outside", type: "tree", x: -1.5, z: 5.5, r: 0 },
);
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const { mouse, keyboard } = page;
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));

  const history = async (before, after) => {
    await page.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await data(), before);
    await page.getByTitle("Redo", { exact: true }).click();
    assert.deepEqual(await data(), after);
  };
  const shot = (label) =>
    page.screenshot({
      path: "group-" + label + ".png",
      clip: { x: 412, y: 240, width: 1108, height: 585 },
    });
  try {
    await page.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await keyboard.press("t");
    await page.waitForTimeout(450);

    await mouse.move(...point(-14, -5));
    await mouse.down();
    await mouse.move(...point(-2, 1), { steps: 12 });
    await shot("marquee");
    await mouse.up();
    await shot("selected");
    await keyboard.press("Control+c");
    assert.deepEqual(
      await data(),
      seed,
      "Selecting and copying must not edit the map",
    );
    await mouse.move(...point(8, 2));
    await keyboard.press("Control+v");
    const after = await data();
    await shot("pasted");
    assert.equal(after.b.length, 4);
    assert.equal(after.p.length, 3);
    const all = [...after.b, ...after.p];
    assert.equal(new Set(all.map((o) => o.id)).size, all.length);
    const original = [...seed.b, ...seed.p];
    for (const src of original) {
      assert.deepEqual(
        all.find((o) => o.id === src.id),
        src,
      );
      const copies = all.filter((o) => o.type === src.type && o.id !== src.id);
      if (src.id === "outside") {
        assert.deepEqual(copies, []);
        continue;
      }
      assert.equal(copies.length, 1);
      const clone = copies[0];
      assert.ok(clone.id && !original.some((o) => o.id === clone.id));
      assert.deepEqual([clone.x, clone.z], [src.x + 16, src.z + 4]);
      for (const k of ["w", "d", "floors", "r"]) assert.equal(clone[k], src[k]);
    }
    await keyboard.press("Delete");
    const deleted = await data();
    assert.deepEqual(deleted.b, seed.b);
    assert.deepEqual(deleted.p, seed.p);
    await keyboard.press("Control+z");
    assert.deepEqual(await data(), after);
    console.log("Delete pasted group and undo passed.");
    await history(seed, after);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), after);
    assert.deepEqual(errors, []);
    console.log(
      "Marquee copied two buildings and a bush, excluded outside tree, preserved spacing, undo/redo and reload passed.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "group-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
