import * as T from "three";

// Draw at native resolution once per stage. Each material ramp runs from
// occluded to sunlit, with light coming from the upper left.
function stamp(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  draw((x, y, width, height, color) => {
    ctx.fillStyle = "#" + color;
    ctx.fillRect(x, y, width, height);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestMipmapLinearFilter;
  return map;
}

function soil(mode) {
  const earth = [
    "412b25",
    "553325",
    "69412b",
    "815237",
    "995f3a",
    "ac7749",
    "c58c55",
  ];
  return stamp(32, 32, (box) => {
    for (let y = 0; y < 32; y++) {
      const edge = y === 0 || y === 31 ? 3 : y === 1 || y === 30 ? 2 : 0;
      for (let x = edge; x < 32 - edge; x++) {
        const row = Math.floor(y / 8);
        const lump = Math.floor((x + 3 * row) / 4);
        const phase = y + (lump % 4 === 2 ? 1 : 0);
        const r = (phase * Math.PI) / 4;
        // Raised beds have a rounded crest and a sheltered trough.
        const light = -Math.cos(r) * 1.65 + Math.sin(r) * 1.1;
        const chip = (lump * 7 + row * 3) % 5 === 1 ? 1 : 0;
        let tone = Math.round(3 + light) + chip;
        if (x < 2 || x > 29 || y === 31) tone = 1;
        if (mode === "store") tone = Math.min(3, tone);
        box(x, y, 1, 1, earth[tone]);
      }
    }
    if (mode === "seed")
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = 4 + i * 7 + (j % 2),
            y = 3 + 8 * j;
          box(x, y, 4, 3, earth[1]);
          box(x, y, 3, 2, "d49a53");
          box(x, y, 2, 1, "ffe39a");
        }
    if (mode === "zone")
      for (const x of [1, 25])
        for (const y of [1, 25]) {
          box(x, y === 1 ? 1 : 29, 6, 2, "fee29a");
          box(x === 1 ? 1 : 29, y, 2, 6, "fee29a");
        }
    if (mode === "store")
      for (const y of [6, 14, 22]) {
        box(3, y, 26, 6, earth[0]);
        box(3, y, 26, 4, "976033");
        box(3, y, 26, 1, "ca8f52");
      }
  });
}

function wheat(stage, variant) {
  const leaf = [
    ["243d25", "3a6828", "74a838", "b4dc57", "e1f77f"],
    ["354621", "537027", "889b32", "c7cf54", "e4ed88"],
    ["734021", "a36221", "d69427", "f6c84a", "fff097"],
  ][stage - 1];
  return stamp(32, 28, (box) => {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        const n = (7 * i + row * 3 + variant * 5) % 11;
        const x = 3 + 6 * i + (n % 3) - 1,
          y = 19 + 4 * row;
        const tip = y - [0, 4, 11, 16][stage] - (n % 4);
        box(x - 2, y - 1, 5, 2, "372922");
        box(x - 1, tip, 2, y - tip, leaf[1]);
        box(x - 1, tip, 1, y - tip - 1, leaf[3]);
        for (const side of [-1, 1]) {
          const base = y - 1 - (side > 0 ? n % 3 : 0);
          for (let k = 0; k < stage + 2; k++) {
            const dx = side * Math.min(2, k);
            box(x + dx - 1, base - k, 2, 2, leaf[side < 0 ? 2 : 1]);
            box(x + dx - 1, base - k, 2, 1, leaf[side < 0 ? 4 : 3]);
          }
        }
        if (stage > 1) {
          const lean = n % 2 ? 1 : -1;
          for (let k = 0; k < 3; k++) {
            const offset = k === 2 ? lean : 0;
            box(x - 2 + offset, tip - 2 * k, 4, 2, leaf[1]);
            box(x - 2 + offset, tip - 2 * k, 3, 2, leaf[2 + (n % 2)]);
            box(x - 2 + offset, tip - 2 * k, 2, 1, leaf[4]);
          }
          box(x - 1 + lean, tip - 6, 2, 2, leaf[3]);
        }
      }
    }
  });
}

function crates() {
  return stamp(36, 30, (box) => {
    const wood = ["38221e", "57321f", "814322", "ad6430", "d49850", "efbf71"];
    function crate(x, y) {
      box(x, y, 17, 14, wood[0]);
      for (let j = 0; j < 3; j++) {
        box(x + j + 1, y - j - 1, 14, 1, wood[5 - (j % 2)]);
        box(x + 14 + j, y - j, 2, 13, wood[1 + (j % 2)]);
      }
      for (let j = 1; j <= 9; j += 4) {
        box(x + 1, y + j, 12, 3, wood[2]);
        box(x + 1, y + j, 12, 1, wood[3]);
      }
      for (let i = 0; i < 10; i++) {
        box(x + 2 + i, y + 10 - i, 2, 3, wood[3]);
        box(x + 2 + i, y + 10 - i, 2, 1, wood[4]);
      }
      for (const dx of [1, 11]) {
        box(x + dx, y, 2, 13, wood[4]);
        for (const dy of [0, 10]) {
          box(x + dx, y + dy, 2, 3, "434041");
          box(x + dx, y + dy, 2, 1, "ada88c");
        }
      }
      box(x + 3, y, 8, 1, wood[5]);
      box(x + 3, y + 12, 8, 1, wood[3]);
    }
    crate(0, 15);
    crate(18, 16);
    crate(9, 3);
  });
}

function order(hunt) {
  return stamp(16, 20, (box) => {
    for (let y = 0; y < 19; y++) {
      const inset = y < 2 ? 2 : y < 13 ? 0 : y - 12;
      box(inset, y, 16 - 2 * inset, 1, "45271e");
      if (y > 0 && y < 17) box(inset + 1, y, 14 - 2 * inset, 1, "ffda84");
      if (y > 1 && y < 16)
        box(inset + 2, y, 12 - 2 * inset, 1, hunt ? "963d32" : "286258");
    }
    if (hunt) {
      for (let i = 0; i < 8; i++) {
        box(4 + i, 10 - i, 2, 2, "fff3c1");
      }
      box(8, 3, 5, 2, "fff3c1");
      box(11, 3, 2, 5, "fff3c1");
      box(3, 9, 2, 4, "fff3c1");
      box(3, 11, 4, 2, "fff3c1");
    } else {
      box(6, 3, 2, 10, "efb665");
      box(5, 4, 7, 3, "fff3c1");
      box(9, 3, 3, 5, "fff3c1");
      box(10, 8, 2, 1, "fff3c1");
    }
  });
}

// Use the same built-in sprite quad for both decals and billboards.
function groundShader(shader) {
  shader.vertexShader = shader.vertexShader.replace(
    "mvPosition.xy += rotatedPosition;",
    "mvPosition = modelViewMatrix * vec4(position.x, 0., -position.y, 1.);",
  );
}

export function createFields(world) {
  const materials = new Map(),
    live = new Map();
  function sprite(
    group,
    key,
    draw,
    width,
    height,
    offset,
    ground = false,
    marker = false,
  ) {
    if (!materials.has(key)) {
      const material = new T.SpriteMaterial({
        map: draw(),
        transparent: marker,
        alphaTest: 0.45,
        depthTest: !marker,
        depthWrite: !marker,
      });
      if (ground) material.onBeforeCompile = groundShader;
      materials.set(key, material);
    }
    const obj = new T.Sprite(materials.get(key));
    if (!ground) obj.center.set(0.5, 0);
    if (marker) obj.renderOrder = 100;
    obj.scale.set(width, height, ground ? height : 1);
    obj.position.y = offset;
    obj.raycast = () => {};
    group.add(obj);
  }
  let revision = 0;
  return function sync(m, marks) {
    revision++;
    for (const { id, x, y, z, type, growth = 0 } of marks) {
      const stage =
        type !== "crop"
          ? 0
          : growth >= 1
            ? 3
            : growth >= 0.45
              ? 2
              : growth >= 0.1
                ? 1
                : 0;
      let entry = live.get(id);
      if (!entry || entry.type !== type || entry.stage !== stage) {
        if (entry) world.remove(entry.group);
        const group = new T.Group();
        if (type === "chop" || type === "hunt") {
          sprite(
            group,
            type,
            () => order(type === "hunt"),
            0.56,
            0.7,
            type === "hunt" ? 1.1 : 1.65,
            false,
            true,
          );
        } else {
          const mode =
            type === "zone"
              ? "zone"
              : type === "stockpile"
                ? "store"
                : stage
                  ? "bed"
                  : "seed";
          sprite(group, mode, () => soil(mode), 1, 1, 0.025, true);
          if (type === "stockpile")
            sprite(group, "crates", crates, 1.08, 0.9, 0.04);
          if (stage) {
            const variant = (Math.floor(x) * 3 + Math.floor(z)) & 3;
            sprite(
              group,
              "wheat" + stage + variant,
              () => wheat(stage, variant),
              1,
              0.875,
              0.035,
            );
          }
        }
        world.add(group);
        entry = { group, type, stage };
        live.set(id, entry);
      }
      entry.group.position.set(x, y, z);
      entry.revision = revision;
    }
    for (const [id, entry] of live) {
      if (entry.revision !== revision) {
        world.remove(entry.group);
        live.delete(id);
      }
    }
  };
}
