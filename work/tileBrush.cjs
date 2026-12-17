const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 820 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(4500);
    const seed = {
      name: "Paint check",
      mods: {},
      offsets: {},
      b: [
        { type: "cottage", id: "c", x: 0, z: 0.5, w: 6, d: 5, r: 0, floors: 1 },
      ],
      p: [{ type: "bush", id: "p", x: 5.5, z: 2.5, r: 0, f: 0 }],
    };
    await p.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const shot = async (name) => {
      await p.mouse.move(515, 600);
      const png = await p.screenshot({
        path: name + ".png",
        clip: { x: 600, y: 225, width: 440, height: 380 },
      });
      return p.evaluate(
        async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          return [
            [132, 162],
            [226, 270],
            [291, 317],
          ].map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3));
        },
        "data:image/png;base64," + png.toString("base64"),
      );
    };
    const target = (name) => p.locator('[data-target="' + name + '"]').click();
    const color = (name) =>
      p.locator('#paintUI [title="' + name + '"]').click();
    const { mouse, keyboard } = p;
    const initial = await shot("paintBefore");
    await p.locator("#paintBtn").click();
    await color("Pine");
    const wall = [828, 495],
      roof = [732, 387],
      prop = [902, 544];
    await mouse.click(...wall);
    await target("roof");
    await mouse.click(...roof);
    await target("props");
    await color("Rose");
    await mouse.click(...prop);
    await keyboard.press("Escape");
    const painted = await shot("paintTiles");
    for (const i of [0, 1]) {
      assert(initial[i][0] > initial[i][1], "Warm original surface");
      assert(painted[i][1] > painted[i][0], "Pine tile visible");
    }
    assert(painted[2][0] > painted[2][1], "Rose bush visible");
    const tiles = await data();
    assert.deepEqual(Object.values(tiles.b[0].wallCells), [0x285743]);
    assert.deepEqual(Object.values(tiles.b[0].roofCells), [0x285743]);
    assert.equal(tiles.p[0].paintColor, 0xd99292);

    for (const point of [roof, wall, [724, 453], [764, 472], [834, 487]]) {
      await mouse.dblclick(...point);
      assert.match(
        await p.locator("#selection").innerText(),
        /Cottage.*6.*5 m/,
      );
      assert.equal(await p.locator("#dots .roof-arrow").count(), 0);
      await keyboard.press("Escape");
    }

    await p.locator("#paintBtn").click();
    await target("walls");
    await color("Harbor");
    await keyboard.down("Alt");
    await keyboard.down("Shift");
    await mouse.click(...wall);
    await keyboard.up("Shift");
    await keyboard.up("Alt");
    assert.deepEqual(
      Object.values((await data()).b[0].wallCells),
      Array(6).fill(0x406986),
    );
    await target("bucket");
    await mouse.click(...wall);
    await keyboard.press("Escape");
    const bucket = await shot("paintBucket");
    for (const i of [0, 1])
      assert(bucket[i][2] > bucket[i][0], "Blue fill visible");
    const filled = await data();
    assert.equal(filled.b[0].wallColor, 0x406986);
    assert.equal(filled.b[0].roofColor, 0x406986);
    assert.equal(filled.b[0].wallCells, undefined);
    assert.equal(filled.b[0].roofCells, undefined);
    assert.deepEqual(filled.p, tiles.p);
    const source = structuredClone(tiles);
    const key = Object.keys(source.b[0].wallCells)[0];
    source.b[0].wallFinishes = { [key]: "Timber" };
    await p.evaluate(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      source,
    );
    await p.reload();
    await p.locator("#paintBtn").click();
    const sample = async (point, target, label) => {
      const prev = await data();
      await mouse.click(...point, { button: "middle" });
      assert.equal(
        await p
          .locator('[data-target="' + target + '"]')
          .getAttribute("aria-pressed"),
        "true",
      );
      assert.match(await p.locator("#paintSample").innerText(), label);
      assert.deepEqual(await data(), prev, "Sampling keeps the map unchanged");
    };
    await sample(prop, "props", /Prop tint.*#D99292/);
    await p.locator("#paintRestore").click();
    await mouse.click(...prop);
    await color("Rose");
    await sample(prop, "props", /Original/);
    assert.equal(
      await p.locator("#paintRestore").getAttribute("aria-pressed"),
      "true",
    );
    await sample(roof, "roof", /Roof.*#285743/);
    await mouse.click(821, 406);
    assert.deepEqual(
      Object.values((await data()).b[0].roofCells),
      [0x285743, 0x285743],
    );
    await sample([701, 465], "walls", /Plaster.*#FFEFCF/);
    await sample(wall, "walls", /Timber.*#285743/);
    await mouse.click(701, 465);
    const copied = (await data()).b[0];
    assert.deepEqual(Object.values(copied.wallFinishes), ["Timber", "Timber"]);
    assert.deepEqual(Object.values(copied.wallCells), [0x285743, 0x285743]);
    await color("Rose");
    await mouse.click(764, 472);
    const manual = (await data()).b[0];
    assert.deepEqual(manual.wallFinishes, copied.wallFinishes);
    assert(Object.values(manual.wallCells).includes(0xd99292));
    await mouse.move(...roof);
    await mouse.down({ button: "middle" });
    await mouse.move(680, 380, { steps: 3 });
    await mouse.up({ button: "middle" });
    assert.equal(await p.locator("#paintCustom").inputValue(), "#d99292");
    assert.deepEqual(errors, []);
    console.log("Paint and whole-building selection passed.");
  } finally {
    await browser.close();
  }
})();
