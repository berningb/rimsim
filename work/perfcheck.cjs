const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
const label = process.argv[2] === "before" ? "before" : "after";
const file = resolve(
  __dirname,
  label === "before" ? "perf-before.html" : "../outputs/Hearth.html",
);
const steps = Number(process.argv[3] || 12);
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
    p.on("pageerror", (e) => errors.push(e.message));
    const m = p.mouse;
    const settle = () =>
      p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    await p.goto(pathToFileURL(file).href);
    await p.waitForSelector("#tiles button");
    await settle();
    console.log(
      label,
      createHash("sha256")
        .update(readFileSync(file))
        .digest("hex")
        .slice(0, 12),
      browser.version(),
      "demo 1360x820",
      steps,
      "moves",
    );
    async function measure(action, x, y, dx, dy, button) {
      await m.move(x, y);
      await p.waitForTimeout(250);
      if (button) await m.down({ button });
      await settle();
      await p.evaluate(() => {
        const a = (window.measurement = {
          frames: [],
          moves: 0,
          start: performance.now(),
        });
        const capture = () => a.moves++;
        window.addEventListener("pointermove", capture, true);
        a.stop = () => {
          window.removeEventListener("pointermove", capture, true);
          window.measurement = null;
        };
        function sample() {
          if (window.measurement !== a) return;
          a.frames.push(performance.now());
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      await m.move(x + dx, y + dy, { steps });
      const result = await p.evaluate(() => {
        const a = window.measurement;
        const elapsed = performance.now() - a.start;
        a.stop();
        const gaps = a.frames
          .slice(1)
          .map((t, i) => t - a.frames[i])
          .sort((a, b) => a - b);
        return {
          moves: a.moves,
          ms: Math.round(elapsed),
          msPerMove: +(elapsed / a.moves).toFixed(1),
          frames: a.frames.length,
          medianFrameGap: Math.round(gaps[Math.floor(gaps.length / 2)] || 0),
        };
      });
      if (button) await m.up({ button });
      console.log(action, JSON.stringify(result));
      await settle();
      assert.equal(result.moves, steps);
    }
    await m.move(800, 400);
    await m.move(760, 400, { steps: 4 });
    await measure("hover", 610, 490, 440, 0);
    await measure("orbit", 685, 430, 260, 0, "right");
    await p.getByTitle("Reset view", { exact: true }).click();
    await settle();
    await p.keyboard.down("Control");
    await measure("drag", 855, 430, 138, 58, "left");
    await p.keyboard.up("Control");
    const shop = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("hearth.map.v1"))?.b.find(
        (b) => b.type === "shop",
      ),
    );
    console.log("Shop final", shop?.x, shop?.z);
    assert.ok(shop && shop.x > 10);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
