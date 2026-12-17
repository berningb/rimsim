const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { resolve } = require("node:path");
const seed = {
  name: "Roof garden",
  p: [],
  mods: {},
  offsets: {},
  b: [
    {
      type: "inn",
      id: "house",
      x: 0,
      z: 0,
      w: 10,
      d: 9,
      r: 0,
      floors: 2,
      plans: [
        { dx: 0, dz: 0, w: 10, d: 9 },
        { dx: 2, dz: -2, w: 6, d: 5 },
      ],
      roofStyles: { 1: "flat" },
    },
  ],
};
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(4000);
  const shot = (label) =>
    p.screenshot({ path: resolve(__dirname, "fence-" + label + ".png") });
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).p);
  const zoom = async () => {
    await p.locator("#layers select").selectOption("6");
    for (let i = 0; i < 4; i++)
      await p.getByTitle("Zoom in", { exact: true }).click();
  };
  async function drop(x, z) {
    const tile = await p.locator("[data-t=fence]").boundingBox();
    const scale = 28 * 1.16 ** 4,
      yaw = 0.61,
      pitch = 0.64;
    const px = 814 + scale * (x * Math.cos(yaw) - z * Math.sin(yaw));
    const py =
      410 +
      scale *
        ((x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(pitch) -
          (3.15 + 0.24 - 2.4) * Math.cos(pitch));
    await p.mouse.move(tile.x + tile.width / 2, tile.y + tile.height / 2);
    await p.mouse.down();
    await p.mouse.move(px, py, { steps: 5 });
    await p.mouse.up();
    await p.waitForTimeout(110);
  }
  try {
    await p.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await p.goto(
      require("node:url").pathToFileURL(
        resolve(__dirname, "../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    await zoom();
    await p.getByTitle("Props", { exact: true }).click();
    await drop(-4.7, -0.5);
    await drop(1, 4.2);
    const fences = await data();
    console.log(fences);
    assert.deepEqual(
      fences.map(({ type, parent, f, x, z, r }) => [type, parent, f, x, z, r]),
      [
        ["fence", "house", 1, -4.83, -0.5, 1],
        ["fence", "house", 1, 1, 4.33, 0],
      ],
    );
    await p.reload();
    await p.waitForSelector("#tiles button");
    await zoom();
    assert.deepEqual(await data(), fences);
    await shot("placed");
    assert.deepEqual(errors, []);
  } catch (e) {
    await shot("error");
    throw e;
  } finally {
    await b.close();
  }
})();
