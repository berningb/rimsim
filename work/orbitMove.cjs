const { chromium } = require("playwright");
const { buildSync } = require("esbuild");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");

// Expose the camera only in the in-memory test page.
const code = buildSync({
  stdin: {
    contents:
      readFileSync(__dirname + "/app.js", "utf8") +
      "\nwindow.cameraState = () => ({cx, cz, yaw, pitch, kind: drag?.kind});",
    resolveDir: __dirname,
  },
  bundle: true,
  write: false,
  loader: { ".glb": "dataurl", ".png": "dataurl" },
}).outputFiles[0].text;

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 720 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("http://local/", (route) =>
      route.fulfill({
        contentType: "text/html",
        body:
          readFileSync(__dirname + "/ui.html", "utf8") +
          "<script>" +
          code.replace(/<\/script/gi, "<\\/script") +
          "</script>",
      }),
    );
    await page.addInitScript(() =>
      localStorage.setItem(
        "hearth.map.v1",
        JSON.stringify({ name: "Orbit", b: [], p: [], mods: {}, offsets: {} }),
      ),
    );
    await page.goto("http://local/");
    const { mouse, keyboard } = page;
    const state = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(cameraState())),
            ),
          ),
      );
    await page.waitForSelector("#tiles button");
    const panStart = await state();
    await mouse.move(640, 350);
    await mouse.down({ button: "right" });
    await mouse.move(706, 388, { steps: 3 });
    const panEnd = await state();
    assert.equal(panEnd.kind, "pan");
    assert.equal(panEnd.yaw, panStart.yaw);
    assert.equal(panEnd.pitch, panStart.pitch);
    assert.notEqual(panEnd.cx, panStart.cx);
    await mouse.up({ button: "right" });
    for (const button of ["middle", "left"]) {
      if (button === "left") await page.getByTitle("Orbit and tilt").click();
      await mouse.move(640, 350);
      if (button === "middle") await keyboard.down("w");
      await mouse.down({ button });
      const start = await state();
      assert.equal(start.kind, "orbit");
      if (button === "left") await keyboard.down("w");
      await keyboard.down("d");
      await mouse.move(700, 385, { steps: 3 });
      const end = await state();
      assert.equal(end.kind, "orbit");
      assert.notEqual(start.yaw, end.yaw);
      assert.notEqual(start.pitch, end.pitch);
      assert.ok(
        Math.hypot(end.cx - start.cx, end.cz - start.cz) > 0.01,
        button + " orbit must allow simultaneous keyboard movement",
      );
      await keyboard.up("w");
      await keyboard.up("d");
      const stopped = await state();
      await mouse.move(670, 345);
      const rotated = await state();
      assert.notEqual(stopped.yaw, rotated.yaw);
      assert.equal(stopped.cx, rotated.cx);
      assert.equal(stopped.cz, rotated.cz);
      await mouse.up({ button });
      assert.equal((await state()).kind, undefined);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Middle-drag and orbit mode passed simultaneous WASD and key release.",
    );
  } finally {
    await browser.close();
  }
})();
