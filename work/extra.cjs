const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    let p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(4000);
    let errs = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errs.push(e.message);
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click(),
      mouse = p.mouse,
      shot = async (t) => {
        await p.waitForTimeout(200);
        await p.screenshot({ path: t + ".png" });
      },
      data = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1"))),
      drag = async (s, x, y) => {
        let a = typeof s === "string" ? await p.locator(s).boundingBox() : s;
        await mouse.move(a.x + (a.width || 0) / 2, a.y + (a.height || 0) / 2);
        await mouse.down();
        await mouse.move(x, y, { steps: 4 });
        await mouse.up();
        await p.waitForTimeout(100);
      };
    await click("Help and map files");
    await click("New map");
    await click("Rooms");
    await drag("[data-t=bedroom]", 814, 464);
    console.log("first", (await data()).b);
    await drag("[data-t=kitchen]", 952, 522);
    console.log("both", (await data()).b);
    await shot("rooms");
    assert.equal(await p.locator(".door").count(), 0);
    await mouse.move(883, 469);
    await p.waitForSelector(".door");
    assert.equal(await p.locator(".door").count(), 1);
    await drag(".door", 852, 506);
    console.log("door", (await data()).offsets);
    const offsets = (await data()).offsets;
    assert.deepEqual(Object.values(offsets), [1.8]);
    await mouse.move(982, 516);
    await p.keyboard.down("Alt");
    let edge = await p.locator(".resize").nth(2).boundingBox();
    await drag(edge, edge.x + 80, edge.y + 44);
    await p.keyboard.up("Alt");
    console.log("resize", (await data()).b);
    assert.equal((await data()).b[1].w, 9);
    await shot("larger");
    await click("Undo");
    await click("Redo");
    await click("Props");
    await p.locator("[data-t=plant]").scrollIntoViewIfNeeded();
    await drag("[data-t=plant]", 820, 454);
    console.log("plant", (await data()).p);
    await click("Rotate (R)");
    assert.equal((await data()).p[0].r, 1);
    await click("Delete");
    assert.equal((await data()).p.length, 0);
    await mouse.click(817, 433);
    console.log("Selected", await p.locator("#selection").innerText());
    await click("Rotate (R)");
    console.log("Edited", (await data()).p);
    assert.equal((await data()).p[0].auto, false);
    await drag({ x: 817, y: 433 }, 785, 444);
    console.log("Moved", (await data()).p);
    await click("Delete");
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.deepEqual((await data()).offsets, offsets);
    await mouse.move(859, 489);
    await p.waitForSelector(".door");
    assert.match(await p.locator("#selection").innerText(), /Shared door/);
    await shot("restore");
    await click("Help and map files");
    await click("Demo town");
    await mouse.move(670, 220);
    for (let i = 0; i < 5; i++) await mouse.wheel(0, -100);
    await shot("floor");
    await mouse.down({ button: "middle" });
    await mouse.move(810, 270, { steps: 3 });
    await mouse.up({ button: "middle" });
    await shot("orbit");
    assert.deepEqual(errs, []);
  } finally {
    await browser.close();
  }
})();
