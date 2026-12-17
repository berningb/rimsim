const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const viewport = { width: 1672, height: 1044 };
const seed = {
  name: "Crate check",
  p: [{ id: "table", type: "table", x: -0.5, z: 1.5, r: 0 }],
  b: [],
  mods: {},
  offsets: {},
};
const s = 36 * 1.16 ** 9;
const plan = (x, z) => [Math.round(970 + s * x), Math.round(522 + s * z)];
const orbit = (x, z, y) =>
  plan(
    x * Math.cos(0.61) - z * Math.sin(0.61),
    (x * Math.sin(0.61) + z * Math.cos(0.61)) * Math.sin(0.64) +
      (2.4 - y) * Math.cos(0.64),
  );
const stack = (m, x, z, n) => {
  const a = m.p
    .filter((v) => v.type === "crate" && v.x === x && v.z === z)
    .sort((a, b) => (a.lift || 0) - (b.lift || 0));
  assert.equal(a.length, n, "Stack height at " + x + "," + z);
  a.forEach((v, i) => {
    assert.equal(v.host, a[i - 1]?.id, "Direct host at height " + i);
    assert.ok(
      Math.abs((v.lift || 0) - i * 0.8) < 1e-6,
      "Expected elevation at " + i,
    );
  });
  return a;
};
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  const { mouse, keyboard } = p;
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const click = (t) => p.getByTitle(t, { exact: true }).click();
  const choose = (t) => p.locator('#tiles [data-t="' + t + '"]').click();
  const press = (k) => keyboard.press(k);
  const toggle = async () => {
    await press("t");
    await p.waitForTimeout(270);
  };
  const drag = async (from, to) => {
    await mouse.move(...from);
    await mouse.down();
    await mouse.move(...to, { steps: 5 });
    await mouse.up();
  };
  try {
    await p.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    await toggle();
    for (let i = 0; i < 9; i++) await click("Zoom in");
    await click("Props");
    await choose("crate");
    for (let i = 1; i <= 3; i++) {
      await mouse.click(...plan(-0.5, -0.5));
      stack(await read(), -0.5, -0.5, i);
    }
    await press("Escape");
    const original = stack(await read(), -0.5, -0.5, 3);
    console.log("Nested crates passed");
    // Use the front of the lowest crate to select the entire stack.
    await toggle();
    await mouse.click(...orbit(-0.43, -0.105, 0.42));
    await press("Control+c");
    await toggle();
    await mouse.move(...plan(1.5, -0.5));
    await press("Control+v");
    const copied = await read();
    assert.equal(copied.p.length, 7);
    const other = stack(copied, 1.5, -0.5, 3);
    assert.deepEqual(stack(copied, -0.5, -0.5, 3), original);
    assert.equal(new Set(copied.p.map((v) => v.id)).size, 7);
    console.log("Full stack paste and child ID remapping passed");
    await press("Escape");
    await drag(plan(1.5, -0.5), plan(-0.5, -0.5));
    const transfer = await read();
    assert.equal(stack(transfer, -0.5, -0.5, 4)[3].id, other[2].id);
    stack(transfer, 1.5, -0.5, 2);
    await drag(plan(-0.5, -0.5), plan(1.5, 1.5));
    const moved = await read();
    stack(moved, -0.5, -0.5, 3);
    assert.equal(stack(moved, 1.5, 1.5, 1)[0].id, other[2].id);
    console.log("Transfer to a different host and back to ground passed");
    await press("Escape");
    await choose("mug");
    await mouse.click(...plan(-0.9, 1.5));
    await mouse.click(...plan(-0.1, 1.5));
    await press("Escape");
    await choose("vase");
    await mouse.click(...plan(-0.5, 1.5));
    await press("Escape");
    const final = await read();
    const tabletop = final.p
      .filter((v) => v.host === "table")
      .sort((a, b) => a.x - b.x);
    assert.deepEqual(
      tabletop.map((t) => t.type),
      ["mug", "vase", "mug"],
    );
    assert.ok(tabletop.every((t) => t.lift === 0.8));
    assert.deepEqual(
      tabletop.map((t) => Math.round(10 * t.x)),
      [-9, -5, -1],
    );
    await click("Undo");
    assert.equal((await read()).p.filter((v) => v.host === "table").length, 2);
    await click("Redo");
    assert.deepEqual(await read(), final);
    await mouse.move(1500, 580);
    await toggle();
    await p.screenshot({ path: "crate-angle.png" });
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.deepEqual(await read(), final);
    assert.deepEqual(errors, []);
    console.log("Mugs, vase, undo/redo and reload passed");
  } catch (e) {
    console.log(JSON.stringify(await read()));
    await p.screenshot({ path: "crate-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
