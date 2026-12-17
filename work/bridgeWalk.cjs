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
      b:[],p:[{type:"bridge",id:"br",x:.5,z:-3.5,r:0,spanZ:7,spanX:1}],
      npcs:[{type:"villager",id:"n",x:.5,z:1.3}],water:[],heights:{},mods:{},offsets:{}};
    for(let x=-6;x<=6;x++)for(let z=-7;z<0;z++){town.heights[x+","+z]=-3;town.water.push({x:x+.5,z:z+.5})}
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
    await p.mouse.move(510, 335);
    await p.mouse.down({ button: "middle" });
    await p.mouse.move(578, 335);
    await p.mouse.up({ button: "middle" });
    await p.keyboard.down("w");

    await p.waitForTimeout(1640);
    await p.keyboard.up("w");
    await p.waitForTimeout(360);
    await shot("bridgeSolid");
    await key("p");await p.waitForTimeout(200);await shot("bridgePixels");
    assert.equal(errors.length,0)
  }finally{await b.close()}
})();