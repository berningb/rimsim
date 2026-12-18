const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 860 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6500);
    const errors = [];
    p.on("pageerror", (e) => {
      if (errors.length < 2) console.log(e.stack?.slice(0, 330));
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error" && errors.length < 2) {
        console.log(m.text().slice(-220));
        errors.push(m.text());
      }
    });
    await p.addInitScript(() => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem(
          "hearth.map.v1",
          JSON.stringify({
            name: "Village",
            b: [
              {
                id: "b",
                type: "cottage",
                x: -7,
                z: -5,
                w: 6,
                d: 6,
                r: 0,
                floors: 1,
              },
            ],
            p: [{ id: "tree", type: "pine", x: 4.5, z: 3.5, r: 0 }],
            creatures: [{ id: "hare", type: "hare", x: -3.5, z: 3.5 }],
            mods: {},
            offsets: {},
          }),
        );
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    const click = (s) =>
        p
          .locator('#colonyUI [data-do="' + s + '"]')
          .first()
          .click(),
      data = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    await p.getByTitle("Manage colony").click();
    await click("start");
    await click("speed:3");
    await p.waitForTimeout(450);
    console.log((await p.locator("#colonyUI").innerText()).slice(0, 360));
    await p.screenshot({ path: "colonyTest.png" });
    await click("tab:Work");
    await click("tool:chop");
    await p.mouse.click(904, 544);
    await click("tool:hunt");
    // The hare moves before the hunt order. Sweep its starting area.
    await p.mouse.move(630, 495);
    await p.mouse.down();
    await p.mouse.move(738, 495, { steps: 6 });
    await p.mouse.up();
    await click("tool:farm");
    for (let i = 0; i < 3; i++) await p.mouse.click(716 + i * 30, 570);
    await click("tool");
    await p.waitForFunction(
      () => {
        const c = JSON.parse(localStorage.getItem("hearth.map.v1")).colony;
        return (
          c.stock.wood && c.stock.meat && c.plots.some((p) => p.growth > 0)
        );
      },
      null,
      { timeout: 20000, polling: 300 },
    );
    let m = await data();
    console.log(
      m.colony,
      m.npcs.map((n) => n.sim.task),
    );
    await p.screenshot({ path: "farmTest.png" });
    assert.ok(m.colony.plots.some((p) => p.growth > 0));
    assert.ok(m.colony.stock.wood > 0 && m.colony.stock.meat > 0);
    await click("speed:0");
    const stopped = await data();
    await p.waitForTimeout(600);
    await click("priority:0:chop");
    assert.equal((await data()).colony.minutes, stopped.colony.minutes);
    await click("speed:3");
    await click("tab:Pack");
    await click("equip:axe");
    await click("tab:People");
    await click("control");
    await p.waitForTimeout(500);
    await p.keyboard.press("i");
    await p.waitForTimeout(340);
    await p.screenshot({ path: "packTest.png" });
    const sheet = p.locator("#characterSheet");
    await sheet.locator("[data-tab='3']").click();
    assert.equal(await sheet.locator("[data-person]").count(), 5);
    const job = sheet.locator("[data-job=farm]").nth(2);
    const old = (await data()).npcs[2].sim.priority.farm;
    await job.click();
    assert.equal((await data()).npcs[2].sim.priority.farm, (old + 1) % 5);
    await sheet.screenshot({ path: "workPreview.png" });
    await sheet.locator("[data-tab='2']").click();
    assert.equal(await sheet.locator("[data-tab]").count(), 4);
    assert.equal(await sheet.locator(".cs-stock").count(), 0);
    await sheet.locator(".cs-key button[data-mode=free]").click();
    const cells = sheet.locator(".cs-day tbody tr").nth(1).locator("button");
    const start = await cells.nth(12).boundingBox(),
      end = await cells.nth(15).boundingBox();
    await p.mouse.move(start.x + 10, start.y + 10);
    await p.mouse.down();
    await p.mouse.move(end.x + 10, end.y + 10, { steps: 5 });
    await p.mouse.up();
    assert.deepEqual(
      (await data()).npcs[1].sim.schedule.slice(12, 16),
      Array(4).fill("free"),
    );
    await sheet.screenshot({ path: "planPreview.png" });
    await p.locator("#characterSheet [data-tab='0']").click();
    await p.keyboard.press("1");
    await p.keyboard.press("k");
    await p.waitForTimeout(400);
    m = await data();
    assert.equal(m.npcs[0].sim.equipment, "axe");
    await p.reload();
    await p.getByTitle("Manage colony").click();
    await click("person:1");
    await click("control");
    await p.waitForSelector("#pilotHud");
    await p.keyboard.press("1");
    await p.keyboard.press("k");
    await p.waitForTimeout(350);
    m = await data();
    assert.equal(m.npcs[0].sim.equipment, "axe");
    assert.equal(m.npcs[1].sim.equipment, null);
    assert.equal(errors.length, 0);
    console.log(
      "PASS work orders, food production, pause, reload, and independent equipment",
    );
  } finally {
    await b.close();
  }
})();
