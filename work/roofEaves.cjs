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
            [100, 178],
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

    await keyboard.down("Shift");
    await mouse.click(...roof);
    await keyboard.up("Shift");
    await keyboard.press("Escape");
    const [edge] = await shot("pineRoof");
    assert.ok(
      edge[1] > edge[0] && initial[0][0] > initial[0][1],
      "Edge shingles follow paint",
    );
    assert.equal(Object.keys((await data()).b[0].roofCells).length, 30);
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
})();
