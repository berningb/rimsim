const { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch({
      args: ["--enable-unsafe-swiftshader"],
    }),
    page = await browser.newPage({ viewport: { width: 1360, height: 820 } });
  page.on("pageerror", (e) => console.log(e.message, e.stack?.slice(0, 320)));
  page.on("console", (m) => console.log(m.text().slice(0, 200)));
  await page.goto(
    require("url").pathToFileURL(
      require("path").resolve("../outputs/Hearth.html"),
    ).href,
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "first.png" });
  await page.mouse.click(740, 150);
  await page.waitForTimeout(300);
  if (await page.getByTitle("Look inside").isVisible())
    await page.getByTitle("Look inside").click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "second.png" });
  let click = (t) =>
    page.getByTitle(t, { exact: true }).click({ timeout: 3000 });
  await click("Go downstairs");
  await page.screenshot({ path: "stairs.png" });
  await click("Go upstairs");
  await click("Add floor");
  await click("Remove top floor");
  await click("Toggle grid");
  await click("Reset view");
  await page.mouse.click(1100, 161);
  await click("Add floor");
  await click("Look inside");
  await page.screenshot({ path: "ladder.png" });
  await click("Go downstairs");
  await page.screenshot({ path: "ladder2.png" });
  await browser.close();
})();

