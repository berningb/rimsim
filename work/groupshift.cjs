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
if (process.argv.includes("--fort")) {
  seed.b[0].type = "forttower";
  seed.p[0] = { id: "green", type: "stakes", x: -8.5, z: -2, r: 0 };
  seed.p.push({ id: "road", type: "path", x: -5, z: 0, r: 0 });
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    page.setDefaultTimeout(6000);
    const { mouse, keyboard } = page;
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const data = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    await page.addInitScript(
      (value) => localStorage.setItem("hearth.map.v1", JSON.stringify(value)),
      seed,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await keyboard.press("t");
    await page.waitForTimeout(450);

    async function select() {
      await mouse.move(...point(-14, -5));
      await mouse.down();
      await mouse.move(...point(-2, 1), { steps: 6 });
      await mouse.up();
      await page.getByTitle("Copy group", { exact: true }).waitFor();
      const ids = await page
        .locator("svg.group-selection polygon")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
      assert.deepEqual(
        ids,
        [...seed.b, ...seed.p.filter((v) => v.id !== "outside")]
          .map((v) => v.id)
          .sort(),
      );
    }
    const dx = 16,
      dz = 4;
    async function shiftDrag(src, cancel = false) {
      await mouse.move(...point(src.x, src.z));
      await keyboard.down("Shift");
      try {
        await mouse.down();
        await mouse.move(...point(src.x + dx, src.z + dz), { steps: 7 });
        if (cancel) await keyboard.press("Escape");
        await mouse.up();
      } finally {
        await keyboard.up("Shift");
      }
    }

    function verify(after, grabbed) {
      assert.equal(
        after.b.length,
        4,
        "building count after dragging " + grabbed,
      );
      assert.equal(
        after.p.length,
        seed.p.length * 2 - 1,
        "prop count after dragging " + grabbed,
      );
      const all = [...after.b, ...after.p];
      assert.equal(new Set(all.map((o) => o.id)).size, all.length);
      for (const src of [...seed.b, ...seed.p]) {
        assert.deepEqual(
          all.find((o) => o.id === src.id),
          src,
        );
        const clones = all.filter(
          (o) => o.type === src.type && o.id !== src.id,
        );
        if (src.id === "outside") {
          assert.deepEqual(clones, []);
          continue;
        }
        assert.equal(clones.length, 1);
        const clone = clones[0];
        assert.ok(clone.id);
        assert.deepEqual(
          [clone.x, clone.z],
          [src.x + dx, src.z + dz],
          src.id + " offset after dragging " + grabbed,
        );
        for (const k of ["w", "d", "floors", "r"])
          assert.equal(clone[k], src[k]);
      }
    }
    for (const src of [...seed.b, seed.p[0]]) {
      await select();
      await mouse.move(...point(src.x, src.z));
      if (src === seed.b[1]) await keyboard.down("Control");
      await mouse.down();
      await mouse.move(...point(src.x + 1, src.z + 1), { steps: 4 });
      await mouse.up();
      await keyboard.up("Control");
      const moved = await data();
      const positions = (m) => [...m.b, ...m.p].map((v) => [v.id, v.x, v.z]);
      assert.deepEqual(
        positions(moved),
        positions(seed).map(([id, x, z]) =>
          id === "outside" ? [id, x, z] : [id, x + 1, z + 1],
        ),
      );
      await keyboard.press("Control+z");
      assert.deepEqual(await data(), seed);
      await keyboard.press("Escape");
      console.log("Group move and undo from " + src.type + " passed.");
    }
    for (const src of [...seed.b, seed.p[0]]) {
      await select();
      await shiftDrag(src);
      const after = await data();
      verify(after, src.type);
      await keyboard.press("Control+z");
      assert.deepEqual(
        await data(),
        seed,
        "single undo restores the original map",
      );
      await keyboard.press("Escape");
      console.log("Shift drag from " + src.type + " and single undo passed.");
    }
    for (const src of [seed.b[0], seed.p[0]]) {
      await select();
      await shiftDrag(src, true);
      assert.deepEqual(
        await data(),
        seed,
        "Escape cancels " + src.type + " drag",
      );
      await keyboard.press("Escape");
    }
    await select();
    await mouse.move(...point(-11, -2));
    await keyboard.down("Shift");
    await mouse.down();
    await mouse.move(...point(-10, -2), { steps: 3 });
    await mouse.up();
    await keyboard.up("Shift");
    assert.deepEqual(
      await data(),
      seed,
      "A blocked drop must not relocate or partially clone the group",
    );
    assert.deepEqual(errors, []);
    console.log("Escape cancelled both roof and prop drags.");
  } finally {
    await browser.close();
  }
})();
