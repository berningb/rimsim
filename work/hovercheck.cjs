const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Twin Oaks",
  mods: {},
  offsets: {},
  b: [-3, 3].map((x, i) => ({
    id: i ? "east" : "west",
    x,
    z: 0,
    type: "cottage",
    r: 0,
    w: 6,
    d: 6,
    floors: 1,
  })),
  p: [{ id: "bench", type: "bench", x: 8, z: 3, r: 0 }],
};
let zoom = 1;
function project(x, z, y = 0.45) {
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
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const shot = (label) =>
    p.screenshot({
      path: "hover-" + label + ".png",
      clip: { x: 435, y: 185, width: 1100, height: 790 },
    });
  const hover = async (kind, point) => {
    await p.mouse.move(...point);
    await p.waitForTimeout(300);
    const actual = await p.locator("#view").getAttribute("data-hover");
    console.log(
      "hover",
      point,
      actual,
      await p.locator("#selection").innerText(),
    );
    assert.equal(actual, kind);
  };
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    const bench = project(8, 3, 0.46);
    await hover("prop", bench);
    await p.keyboard.press("r");
    assert.equal((await data()).p[0].r, 1, "hover rotate");
    const rotatedBench = (await data()).p[0];
    await p.mouse.click(...project(rotatedBench.x, rotatedBench.z, 0.46));
    await p.mouse.move(1350, 555);
    await p.keyboard.press("r");
    assert.equal((await data()).p[0].r, 2, "selected rotate");
    await p.keyboard.press("Escape");
    await shot("exterior");
    await hover("window", project(4.77, 3.12, 1.55));
    await shot("window");
    await p.mouse.move(1480, 430);
    await p.locator("#layers select").selectOption("0");
    for (let i = 0; i < 3; i++) {
      await p.getByTitle("Zoom in", { exact: true }).click();
      zoom *= 1.16;
    }
    await p.mouse.move(1480, 430);
    await shot("walkthrough");
    await hover("door", project(0, 0, 1));
    await shot("opening");
    await p.mouse.move(1470, 530);
    await p.waitForTimeout(250);
    await p.keyboard.down("Alt");
    try {
      await p.mouse.move(...project(-5, 3));
      await p.locator("#edgeUI span").waitFor({ state: "visible" });
      await p.mouse.down();
      await p.mouse.move(...project(-5, 6), { steps: 5 });
      await p.mouse.up();
    } finally {
      await p.keyboard.up("Alt");
    }
    assert.ok((await data()).b[0].wings?.some((v) => v.f === 0 && v.d === 3));
    await shot("wing");
    assert.deepEqual(errors, []);
    console.log(
      "R at hover and selection, window, auto door and Alt-drag passed",
    );
  } catch (e) {
    await p.screenshot({ path: "hover-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
