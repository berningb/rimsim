const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1150, height: 765 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => {
      if (errors.length < 2) console.log(e.message, e.stack?.slice(0, 250));
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error" && errors.length < 2) {
        console.log(m.text().slice(-600));
        errors.push(m.text());
      }
    });
    const town = {
      name: "Green",
      b: [
        { id: "c", x: 0, z: -3, r: 0, w: 6, d: 6, type: "cottage", floors: 1 },
      ],
      p: [],
      npcs: [{ type: "villager", id: "n", x: 0, z: 1.3 }],
      mods: {},
      offsets: {},
      heights: {},
      water: [],
    };
    for (let x = 2; x < 16; x++)
      for (let z = -13; z <= 8; z++) {
        town.heights[x + "," + z] = x === 2 ? -1 : x === 3 ? -2 : -6;
        town.water.push({ x: x + 0.5, z: z + 0.5 });
      }
    await p.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      town,
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click(),
      key = (k) => p.keyboard.press(k),
      shot = async (n) => p.screenshot({ path: n + ".png" });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await click("NPC");
    await click("Control Villager 1");
    const label = async (s) =>
      p.waitForFunction(
        (v) => document.querySelector("#useLabel").textContent === v,
        s,
      );
    await label("Open door");
    await key("e");
    await label("Close door");
    await shot("opening");
    await key("e");
    await label("Open door");
    await p.mouse.move(801, 230);
    await p.mouse.down({ button: "right" });
    await p.waitForTimeout(340);
    await shot("guard");
    await p.mouse.up({ button: "right" });
    await p.mouse.click(600, 300);
    await p.waitForTimeout(70);
    await shot("swing");
    await p.keyboard.down("Shift");
    await p.keyboard.down("d");
    await p.waitForSelector('#pilotHud[data-action="swim"]');
    await p.waitForTimeout(1150);
    await shot("swimming");
    await p.keyboard.up("d");
    await p.keyboard.up("Shift");
    await key("k");
    assert.equal(errors.length, 0);
    console.log("PASS open/close, block, swing, sprint into water, swim HUD");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
