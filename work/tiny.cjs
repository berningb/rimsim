const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(4000);
  const shot = async (label) => {
    await p.waitForTimeout(160);
    await p.screenshot({
      path: __dirname + "/tiny-" + label + ".png",
      clip: { x: 490, y: 0, width: 650, height: 820 },
    });
  };
  try {
    let room = {
      type: "inn",
      id: "tiny",
      x: 0,
      z: 0,
      r: 0,
      w: 3,
      d: 3,
      floors: 2,
      plans: [
        { dx: 0, dz: 0, w: 3, d: 3 },
        { dx: -0.5, dz: -0.5, w: 2, d: 2 },
      ],
    };
    await p.addInitScript((room) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem(
          "hearth.map.v1",
          JSON.stringify({
            name: "Tiny",
            b: [room],
            p: [],
            mods: {},
            offsets: {},
          }),
        );
    }, room);
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve(__dirname, "../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    await p.mouse.click(814, 415);
    const level = (i) => p.locator('#floorUI [data-floor="' + i + '"]').click();
    const cover = (s) => p.locator("#floorUI [data-cover=" + s + "]");
    await level(0);
    assert.match(await p.locator("#selection strong").innerText(), /3 × 3/);
    await shot("base");
    await level(1);
    assert.match(await p.locator("#selection strong").innerText(), /2 × 2/);
    assert.equal(await cover("roof").getAttribute("aria-pressed"), "true");
    await shot("roof");
    await cover("terrace").click();
    assert.equal(await cover("terrace").getAttribute("aria-pressed"), "true");
    await shot("terrace");
    await p.locator("#layers select").selectOption("6");
    await shot("outside");
    await cover("roof").click();
    await shot("outside-roof");
    await cover("terrace").click();
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.equal(
      await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("hearth.map.v1")).b[0].terraces[1],
      ),
      true,
    );
    await p.locator("#layers select").selectOption("6");
    for (let i = 0; i < 7; i++)
      await p.getByTitle("Zoom in", { exact: true }).click();
    await shot("terrace-detail");
    await p.mouse.click(814, 412);
    await level(1);
    await cover("roof").click();
    await p.locator("#layers select").selectOption("6");
    await p.getByTitle("Deselect", { exact: true }).click();
    await shot("roof-detail");
    assert.deepEqual(errors, []);
    console.log("Tiny passed");
  } catch (e) {
    await shot("error");
    throw e;
  } finally {
    await b.close();
  }
})();
