const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Rowan Grove",
  b: [{ id: "home", x: 0, z: 0, w: 8, d: 6, floors: 2, type: "cottage", r: 0 }],
  p: [],
  offsets: {},
  mods: {},
};
function project(x, z, y = 0.45) {
  const s = Math.min((viewport.width - 268) / 39, viewport.height / 29);
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        s * ((x * sin + z * cos) * Math.sin(0.64) + (1 - y) * Math.cos(0.64)),
    ),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const home = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
  const click = (t) => p.getByTitle(t, { exact: true }).click();
  const shot = (label, whole = false) =>
    p.screenshot({
      path: "lshape-" + label + ".png",
      ...(whole ? {} : { clip: { x: 518, y: 92, width: 870, height: 790 } }),
    });
  const ready = () => p.waitForSelector("#tiles button");
  const ground = async () => {
    await p.mouse.click(viewport.width / 2 + 134, viewport.height / 2 - 85);
    await p.locator('#floorUI [data-floor="0"]').click();
  };
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await ready();
    await ground();
    await p.mouse.move(...project(-2.5, 3));
    const label = p.locator("#edgeUI span");
    assert.ok(!(await label.isVisible()));
    await p.keyboard.down("Alt");
    await label.waitFor({ state: "visible" });
    assert.match(await label.innerText(), /Width 1 m/);
    for (const width of [2, 3]) {
      await p.mouse.wheel(0, -100);
      await p.waitForFunction(
        (n) =>
          document.querySelector("#edgeUI span").textContent ===
          "Width " + n + " m",
        width,
      );
    }
    assert.match(await label.innerText(), /Width 3 m/);
    await shot("hover");
    await p.mouse.down();
    await p.keyboard.up("Alt");
    // Move diagonally along the wall as well as outwards. Only normal
    // displacement should change the depth, one grid box at a time.
    for (let depth = 1; depth <= 3; depth++) {
      await p.mouse.move(...project(-2.5 + depth * 0.8, 3 + depth), {
        steps: 3,
      });
      assert.equal(await label.innerText(), "3 m × +" + depth + " m");
    }
    await shot("drag");
    await p.mouse.up();
    assert.ok(!(await label.isVisible()));
    const expanded = await home();
    assert.deepEqual(expanded.wings, [{ f: 0, dx: -2.5, dz: 4.5, w: 3, d: 3 }]);
    assert.equal(
      expanded.w * expanded.d + expanded.wings[0].w * expanded.wings[0].d,
      57,
    );
    assert.deepEqual(expanded.plans[1], { dx: 0, dz: 0, w: 8, d: 6 });
    console.log("Left 3m wing and independent upper footprint passed");
    await p.mouse.move(1300, 600);
    await shot("floor", true);
    await p.locator("#placeDoor").click();
    await p.mouse.move(...project(-2.5, 6));
    await p.mouse.click(...project(-2.5, 6));
    const withDoor = await home();
    assert.equal(withDoor.entries?.length, 1);
    const [door] = withDoor.entries;
    assert.equal(door.f, 0);
    assert.equal(door.side, 0);
    assert.equal(door.z, 6);
    assert.ok(Math.abs(door.x + 2.5) < 0.4);
    console.log("Wing entrance", door);
    await shot("door");
    await click("Undo");
    assert.deepEqual(await home(), expanded);
    await click("Undo");
    assert.deepEqual(await home(), seed.b[0]);
    await click("Redo");
    assert.deepEqual(await home(), expanded);
    await click("Redo");
    assert.deepEqual(await home(), withDoor);
    await p.reload();
    await ready();
    assert.deepEqual(await home(), withDoor);
    await p.locator("#layers select").selectOption("6");
    await click("Zoom in");
    await click("Zoom in");
    await click("Zoom in");
    await p.mouse.move(1400, 640);
    await shot("exterior");
    assert.deepEqual(errors, []);
    console.log("Undo, redo, reload, no page errors passed");
  } catch (e) {
    await shot("error", true);
    throw e;
  } finally {
    await browser.close();
  }
})();
