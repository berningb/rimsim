const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const house = {
  id: "four", type: "cottage", x: 0, z: 0, r: 0, w: 4, d: 6, floors: 1,
  noEntry: true,
  cornerStyles: { "0:-2000:3000": "round", "0:2000:3000": "round" },
  windows: { "0:0:0:0": { deleted: true }, "0:0:0:1": { deleted: true } },
};
function front(x, z = 3) {
  const scale = 28 * 1.16 ** 5;
  return [
    814 + scale * (x * Math.cos(.61) - z * Math.sin(.61)),
    410 + scale * ((x * Math.sin(.61) + z * Math.cos(.61)) * Math.sin(.64) + .82 * Math.cos(.64)),
  ];
}

(async () => {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(b => {
      const map = { name: "Two straight tiles", b: [b], p: [], mods: {}, offsets: {} };
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(map));
    }, house);
    await page.goto(pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href);
    async function setup() {
      await page.waitForSelector("#tiles button");
      await page.locator("#layers select").selectOption("6");
      for (let n = 0; n < 5; n++) await page.getByTitle("Zoom in", { exact: true }).click();
    }
    await setup();
    await page.getByRole("button", {name:"Doors", exact:true}).click();
    const centers = [-.5, .5];
    for (const x of centers) {
      await page.locator('#tiles [data-t="window"]').click();
      await page.mouse.click(...front(x));
      await page.keyboard.press("Escape");
    }
    await page.mouse.move(500, 350);
    if (process.env.WINDOW_SHOT)
      await page.screenshot({ path: process.env.WINDOW_SHOT, clip: { x: 475, y: 250, width: 580, height: 530 } });
    const b = await page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
    const added = Object.entries(b.windows)
      .filter(([key]) => key.startsWith("0:0:0:added"))
      .map(([, pane]) => pane.fraction * 4 - 2).sort((a,b) => a-b);
    console.log("Placed window centers", added);
    assert.deepEqual(added, centers);
    assert.deepEqual(b.cornerStyles, house.cornerStyles);
    await page.reload();
    await setup();
    for (const x of centers) {
      await page.mouse.move(...front(x, 3.1));
      assert.equal(await page.locator("#view").getAttribute("data-hover"), "window", "Window at x=" + x);
      await page.mouse.click(...front(x, 3.1));
      assert.match(await page.locator("#selection").innerText(), /Window/);
      await page.keyboard.press("Escape");
    }
    assert.deepEqual(errors, []);
    console.log("Both manual windows are selectable between rounded corners after reload.");
  } finally {
    await browser.close();
  }
})();
