const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const lower = { dx: 0, dz: 0, w: 8, d: 6 };
const upper = { dx: -1, dz: 0, w: 6, d: 6 };
const seed = {
  name: "Stepped floors",
  mods: {},
  offsets: {},
  b: [
    {
      id: "a",
      type: "cottage",
      x: 0,
      z: 0,
      r: 0,
      w: 8,
      d: 6,
      floors: 2,
      plans: [lower, upper],
      crown: "flat",
      noEntry: true,
    },
  ],
  p: [{ id: "b", type: "bush", x: 6.5, z: 2.5, r: 0 }],
};
function project(x, z, y) {
  return [
    814 + 28 * (x * Math.cos(0.61) - z * Math.sin(0.61)),
    410 +
      28 *
        ((x * Math.sin(0.61) + z * Math.cos(0.61)) * Math.sin(0.64) +
          (2.4 - y) * Math.cos(0.64)),
  ];
}

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      seed,
    );
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    const { mouse, keyboard } = p;
    const slider = p.locator("#dots .height");
    const floor = p.locator('#floorNumbers [data-floor="0"]');
    const map = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const roof = project(-1, 0, 6.45);
    const wall = project(0, 3.1, 1.55);
    const noHandle = async (reason) => {
      await keyboard.down("Alt");
      assert.equal(await slider.count(), 0, reason);
      await keyboard.up("Alt");
    };
    await mouse.move(...wall);
    await noHandle("hovered wall");
    await keyboard.down("Alt");
    await mouse.move(...roof);
    assert.equal(await slider.count(), 0, "hovering roof while holding Alt");
    await keyboard.up("Alt");
    await mouse.click(...roof);
    await p.locator(".roof-arrow").first().waitFor();
    await noHandle("roof patch");
    await keyboard.press("Escape");
    await mouse.move(...wall);
    await keyboard.down("Alt");
    await mouse.click(...wall);
    await keyboard.up("Alt");
    await p.locator("#wallSelection").waitFor({ state: "attached" });
    await noHandle("wall patch");
    await keyboard.press("Escape");
    await mouse.click(...project(6.5, 2.5, 0.4));
    assert.match(await p.locator("#selection").innerText(), /Bush/);
    await noHandle("prop");
    await keyboard.press("Escape");

    async function selectGround() {
      await mouse.dblclick(...roof);
      await floor.click();
      assert.equal(await floor.getAttribute("aria-pressed"), "true");
      assert.equal(await slider.count(), 0);
    }
    async function lift(dy) {
      await keyboard.down("Alt");
      const rect = await slider.boundingBox();
      assert(rect);
      assert.match(await slider.innerText(), /Floor 1\s*\/\s*2/);
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      // Floor selection centers the camera one metre above the chosen floor.
      assert.ok(
        Math.abs(x - 814) < 2 &&
          Math.abs(y - (410 - 28 * 2.15 * Math.cos(0.64))) < 2,
        "Expected ground floor anchor, got " + [x, y],
      );
      await mouse.move(x, y);
      await mouse.down();
      await mouse.move(x, y + dy, { steps: 5 });
      await mouse.up();
      await keyboard.up("Alt");
      assert.equal(await slider.count(), 0);
      return (await map()).b[0];
    }
    await selectGround();
    const before = await map();
    const raised = await lift(-65);
    assert.equal(raised.floors, 3);
    assert.deepEqual(raised.plans, [lower, lower, upper]);
    await p.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await map(), before);
    await p.getByTitle("Reset view", { exact: true }).click();
    await selectGround();
    const lowered = await lift(65);
    assert.equal(lowered.floors, 1);
    assert.deepEqual(
      [lowered.x, lowered.z, lowered.w, lowered.d],
      [-1, 0, 6, 6],
    );
    await p.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await map(), before);
    assert.deepEqual(errors, []);
    console.log(
      "Floor slider visibility, anchor, insert, remove, upper footprint and undo passed.",
    );
  } finally {
    await browser.close();
  }
})();
