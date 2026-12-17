const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

const seed = {
  name: "Pinebank",
  b: [
    { id: "house", type: "cottage", x: -6, z: -2.5, w: 6, d: 5, r: 0, floors: 1 },
  ],
  p: [{ id: "green", type: "bush", x: 4, z: 3, r: 1 }],
  mods: {},
  offsets: {},
};
const viewport = { width: 1360, height: 820 };
function project(x, z, y = 0) {
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61),
    s = Math.min((viewport.width - 268) / 39, viewport.height / 29);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        s * ((x * sin + z * cos) * Math.sin(0.64) + (2.4 - y) * Math.cos(0.64)),
    ),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const { mouse, keyboard } = page;
  const title = (t) => page.getByTitle(t, { exact: true }).click();
  const verify = async (before, kind, target, exact) => {
    const after = await data(),
      src = before[kind][0];
    assert.equal(
      after[kind].length,
      before[kind].length + 1,
      kind + " copy count",
    );
    const clone = after[kind].find(
      (item) => !before[kind].some((prev) => item.id === prev.id),
    );
    assert.ok(clone?.id, "each copy must have a new id");
    assert.deepEqual(
      after[kind].find((v) => v.id === src.id),
      src,
    );
    for (const key of ["type", "r", "w", "d", "floors"])
      assert.equal(clone[key], src[key], key);
    if (exact)
      assert.deepEqual(
        [clone.x, clone.z],
        target,
        "paste should use cursor position",
      );
    else
      assert.ok(
        Math.hypot(clone.x - target[0], clone.z - target[1]) < 3.5,
        "shift-drag should land near cursor",
      );
    await title("Undo");
    assert.deepEqual(await data(), before);
    await title("Redo");
    assert.deepEqual(await data(), after);
    console.log(
      src.type,
      exact ? "keyboard" : "shift-drag",
      clone.x,
      clone.z,
      "undo/redo passed",
    );
  };
  async function duplicate(kind, target, keyboardCopy = false) {
    const before = await data(),
      src = before[kind][0],
      y = kind === "p" ? 0.44 : 2;
    const from = project(src.x, src.z, y);
    if (keyboardCopy) {
      await mouse.click(...from);
      await keyboard.press("Control+c");
      await mouse.move(...project(...target));
      await keyboard.press("Control+v");
    } else {
      await keyboard.down("Shift");
      try {
        await mouse.move(...from);
        await mouse.down();
        await mouse.move(...project(...target, y), { steps: 6 });
        await mouse.up();
      } finally {
        await keyboard.up("Shift");
      }
    }
    await verify(before, kind, target, keyboardCopy);
  }
  try {
    await page.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await duplicate("p", [9, 4]);
    await duplicate("b", [-6, 8]);
    await duplicate("p", [1.5, -7.5], true);
    await duplicate("b", [8, -5.5], true);
    const before = await data();
    await mouse.click(...project(4, 3, 0.44));
    await keyboard.press("Control+c");
    const input = page.locator("#name");
    await input.focus();
    await keyboard.press("Control+a");
    await keyboard.press("Control+c");
    await keyboard.press("End");
    await mouse.move(...project(0, 7));
    await keyboard.press("Control+v");
    await page.waitForFunction(
      () => document.getElementById("name").value === "PinebankPinebank",
    );
    assert.deepEqual(
      await data(),
      before,
      "typing into the name field must not duplicate map objects",
    );
    await input.blur();
    const final = await data();
    assert.deepEqual(final.b, before.b);
    assert.deepEqual(final.p, before.p);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), final);
    assert.deepEqual(errors, []);
    console.log("Native text editing, map isolation and reload passed.");
  } finally {
    await browser.close();
  }
})();
