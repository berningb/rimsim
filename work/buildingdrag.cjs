const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const initial = {
      name: "Cottage drag",
      b: [
        { type: "cottage", id: "c", x: 0, z: 0.5, w: 6, d: 5, r: 0, floors: 1 },
      ],
      p: [],
      mods: {},
      offsets: {},
    };
    await p.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      initial,
    );
    await p.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve(__dirname, "../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    // Aim at the front roof slope near its center. Ctrl moves the whole building.
    await p.keyboard.down("Control");
    await p.mouse.move(806, 373);
    await p.mouse.down({ button: "left" });
    await p.mouse.move(898, 411, { steps: 6 });
    await p.mouse.up({ button: "left" });
    await p.keyboard.up("Control");
    const after = await data();
    assert.equal(after.b.length, 1);
    const cottage = after.b[0];
    assert.equal(cottage.id, "c");
    assert.ok(
      Math.hypot(cottage.x - initial.b[0].x, cottage.z - initial.b[0].z) > 3,
      "Ctrl roof drag did not move cottage",
    );
    assert.deepEqual(
      [cottage.w, cottage.d, cottage.r, cottage.floors],
      [6, 5, 0, 1],
    );
    await p.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual((await data()).b, initial.b);
    assert.deepEqual(errors, []);
    console.log(
      "Ctrl cottage roof drag and single undo passed",
      cottage.x,
      cottage.z,
    );
  } finally {
    await browser.close();
  }
})();
