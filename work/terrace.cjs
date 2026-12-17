const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  const room = {
    type: "inn",
    id: "inn",
    x: 0,
    z: 0,
    r: 0,
    w: 8,
    d: 10,
    floors: 3,
    terraces: { 1: true, 2: true },
    plans: [
      { w: 8, d: 10, dx: 0, dz: 0 },
      { w: 6, d: 7, dx: 0, dz: -1.5 },
      { w: 4, d: 4, dx: 0, dz: -3 },
    ],
  };
  const props = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).p);
  const screen = (x, f, z, h = 0) => {
    const c = Math.cos(0.61),
      s = Math.sin(0.61),
      size = 28;
    return [
      814 + size * (x * c - z * s),
      410 +
        size *
          ((x * s + z * c) * Math.sin(0.64) -
            (3.15 * f + 0.24 + h - 2.4) * Math.cos(0.64)),
    ];
  };
  const drag = async (from, to) => {
    await p.mouse.move(...from);
    await p.mouse.down();
    await p.mouse.move(...to, { steps: 4 });
    await p.mouse.up();
  };
  const shot = (n) =>
    p.screenshot({
      path: "terrace-" + n + ".png",
      clip: { x: 520, y: 70, width: 570, height: 590 },
    });
  try {
    await p.addInitScript((room) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem(
          "hearth.map.v1",
          JSON.stringify({
            name: "Terraces",
            b: [room],
            p: [],
            mods: {},
            offsets: {},
          }),
        );
    }, room);
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve(__dirname, "../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    await p.locator("#layers select").selectOption("6");
    await p.getByTitle("Props", { exact: true }).click();
    const add = async (type, to) => {
      const tile = p.locator('[data-t="' + type + '"]');
      await tile.scrollIntoViewIfNeeded();
      const t = await tile.boundingBox();
      await drag([t.x + t.width / 2, t.y + t.height / 2], to);
    };
    await add("lamp", screen(-0.5, 1, 3.5));
    await add("plant", screen(0.5, 2, 0.5));
    await shot("placed");
    console.log(await props());
    assert.deepEqual(
      (await props()).map((q) => [q.parent, q.f, q.x, q.z]),
      [
        ["inn", 1, -0.5, 3.5],
        ["inn", 2, 0.5, 0.5],
      ],
    );
    await p.mouse.click(...screen(-0.5, 1, 3.5, 2.2));
    await p.keyboard.press("r");
    assert.equal((await props())[0].r, 1);
    await drag(screen(-0.5, 1, 3.5, 2.2), screen(1.5, 1, 3.5, 2.2));
    console.log(await props());
    assert.deepEqual(
      (await props()).map((q) => [q.f, q.x, q.z]),
      [
        [1, 1.5, 3.5],
        [2, 0.5, 0.5],
      ],
    );
    await p.keyboard.press("Delete");
    assert.deepEqual(
      (await props()).map((q) => q.type),
      ["plant"],
    );
    await p.reload();
    await p.waitForSelector("#tiles button");
    await p.locator("#layers select").selectOption("6");
    await p.mouse.click(...screen(0.5, 2, 0.5, 0.65));
    await p.keyboard.press("Delete");
    assert.equal((await props()).length, 0);
    await p.evaluate(() => {
      const m = JSON.parse(localStorage.getItem("hearth.map.v1"));
      Object.assign(m.b[0], {
        w: 3,
        d: 3,
        floors: 2,
        plans: [
          { dx: 0, dz: 0, w: 3, d: 3 },
          { dx: -0.5, dz: -0.5, w: 2, d: 2 },
        ],
      });
      localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    });
    await p.reload();
    await p.waitForSelector("#tiles button");
    await p.locator("#layers select").selectOption("6");
    await p.getByTitle("Props", { exact: true }).click();
    await add("plant", screen(0.5, 1, 1.5));
    const [tiny] = await props();
    assert.deepEqual(
      [tiny.parent, tiny.f, tiny.x, tiny.z],
      ["inn", 1, 0.5, 1.5],
    );
    await shot("tiny");
    assert.deepEqual(errors, []);
    console.log("Roof-on lower and upper terrace tests passed.");
  } catch (e) {
    await shot("error");
    throw e;
  } finally {
    await browser.close();
  }
})();
