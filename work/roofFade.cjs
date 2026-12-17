const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1120, height: 750 },
      reducedMotion: "reduce",
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "hearth.map.v1",
        JSON.stringify({
          name: "house",
          b: [
            {
              id: "a",
              x: 0,
              z: 0,
              w: 7,
              d: 6,
              type: "cottage",
              floors: 1,
              r: 0,
            },
            {
              id: "b",
              x: 9,
              z: 12,
              w: 7,
              d: 6,
              type: "cottage",
              floors: 1,
              r: 0,
            },
            {
              id: "c",
              x: -10,
              z: -60,
              w: 8,
              d: 8,
              type: "cottage",
              crown: "flat",
              floors: 3,
              r: 0,
            },
          ],
          mods: {},
          offsets: {},
          p: [],
        }),
      ),
    );
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    await p.getByTitle("Zoom in", { exact: true }).click();
    await p.mouse.move(693, 370);
    await p.mouse.wheel(0, -36);
    await p.getByText("121%", { exact: true }).waitFor();
    for (let i = 0; i < 4; i++) {
      await p.mouse.move(680, 410);
      await p.mouse.down({ button: "middle" });
      await p.mouse.move(i === 0 ? 732 : 505, i === 0 ? 370 : 410);
      await p.mouse.up({ button: "middle" });
      await p.mouse.move(980, 590);
      await p.waitForTimeout(220);
      // Look at the center of the rear slope, away from the chimney and ridge.
      // A mis-sorted wood base replaces the bright terracotta with dark brown.
      if (i === 2) {
        const patch = await p.screenshot({
          clip: { x: 625, y: 330, width: 80, height: 30 },
        });
        const meanRed = await p.evaluate(async (encoded) => {
          const img = new Image();
          img.src = "data:image/png;base64," + encoded;
          await img.decode();
          const c = document.createElement("canvas").getContext("2d");
          c.drawImage(img, 0, 0);
          const data = c.getImageData(0, 0, 80, 30).data;
          let red = 0;
          for (let j = 0; j < data.length; j += 4) red += data[j];
          return red / (80 * 30);
        }, patch.toString("base64"));
        require("node:assert/strict").ok(
          meanRed > 115,
          "Wood occluded roof shingles: " + meanRed,
        );
        console.log("PASS roof fade at low pitch", meanRed);
      }
    }
  } finally {
    await b.close();
  }
})();
