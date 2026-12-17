const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const xy = (x, z) => [970 + x * 36, 522 + z * 36];
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1672, height: 1044 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(5000);
    const seed = {
      name: "Garden",
      mods: {},
      offsets: {},
      b: [
        { x: -6, z: 0, id: "a", type: "cottage", r: 0, w: 4, d: 4, floors: 1 },
      ],
      p: [
        ["tree", -3.5],
        ["pine", 2.5],
        ["bush", 3.5],
        ["flowers", 4.5],
        ["tree", 8.5],
      ].map(([type, x], i) => ({ type, x, z: 0.5, r: 0, id: "plant" + i })),
    };
    await p.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, seed);
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    const { mouse, keyboard } = p,
      data = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    await keyboard.press("t");
    await p.waitForTimeout(400);
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    const drag = async (x, z, u, v) => {
      await mouse.move(...xy(x, z));
      await mouse.down();
      await mouse.move(...xy(u, v), { steps: 3 });
      await mouse.up();
    };
    await keyboard.down("Control");
    await drag(-7.4, -1.4, 2.6, -1.4);
    await keyboard.up("Control");
    let m = await data();
    console.log(
      "move",
      m.b[0].x,
      m.p.map((q) => q.id),
    );
    assert.equal(m.b[0].x, 4);
    assert.deepEqual(
      m.p.map((q) => q.id),
      ["plant0", "plant4"],
    );
    await click("Undo");
    assert.equal((await data()).p.length, 5);
    await keyboard.down("Control");
    await mouse.click(...xy(-7.4, -1.4));
    await keyboard.up("Control");
    async function resize(cancel) {
      await keyboard.down("Alt");
      const h = p.locator("#dots .resize").nth(2);
      await h.hover();
      const a = await h.boundingBox();
      await mouse.down();
      await mouse.move(a.x + a.width / 2 + 72, a.y + a.height / 2, {
        steps: 2,
      });
      if (cancel) await keyboard.press("Escape");
      await mouse.up();
      await keyboard.up("Alt");
    }
    await resize(true);
    assert.equal((await data()).p.length, 5);
    await keyboard.down("Control");
    await mouse.click(...xy(-7.4, -1.4));
    await keyboard.up("Control");
    await resize(false);
    m = await data();
    console.log("resize", m.b[0].w, m.p.length);
    assert.equal(m.b[0].w, 6);
    assert.equal(m.p.length, 4);
    await click("Undo");
    assert.equal((await data()).p.length, 5);
    await p.getByRole("button", { name: "Defense", exact: true }).click();
    await p.locator("[data-t=stakes]").click();
    await drag(-3, -7, 1, -7);
    await drag(1.2, -6.9, 5, -3);
    await drag(5, -3, 5, 1);
    await keyboard.press("Escape");
    m = await data();
    let row = m.p.filter((q) => q.type === "stakes");
    console.log(row.map((q) => [q.x, q.z, q.r, q.diag]));
    assert.equal(row.length, 12);
    assert.equal(row.filter((q) => q.diag).length, 4);
    await mouse.click(...xy(-1.5, -7));
    console.log(await p.locator("#selection").innerText());
    await keyboard.press("Control+c");
    await mouse.move(...xy(5.5, 1.5));
    await keyboard.press("Control+v");
    m = await data();
    console.log("paste", m.p.at(-1));
    assert.equal(m.p.at(-1).diag, true);
    assert.equal(m.p.at(-1).x, 5.5);
    await p.screenshot({
      path: "panel-check.png",
      clip: { x: 810, y: 210, width: 490, height: 460 },
    });
    await click("Undo");
    assert.equal((await data()).p.length, 17);
    await click("Redo");
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.deepEqual(await data(), m);
    assert.deepEqual(errors, []);
    console.log(
      "Move, resize, cancel, diagonal, paste, undo, redo and reload passed.",
    );
  } finally {
    await b.close();
  }
})();
