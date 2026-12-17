import { climate } from "./climate.js";
import { Box3, Vector3, Ray } from "three";

// One small set of pixel silhouettes, each with a bright rim and a shaded foot.
function wisp(index) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 16;
  const g = tile.getContext("2d");
  const lobes = [
    [7, 9, 4.6],
    [5, 7, 3],
    [9 + (index % 3), 6, 3.8],
    [4 + (index % 4), 4, 2.8],
    [11, 9, 2.5],
  ];
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const r = Math.min(
        ...lobes.map(([u, v, s]) => Math.hypot(x - u, y - v) / s),
      );
      if (r > 1) continue;
      g.fillStyle =
        y > 10 || x > 11 ? "#acaaa6" : y < 7 && x < 10 ? "#fff6df" : "#dcdad1";
      g.fillRect(x, y, 1, 1);
    }
  return tile;
}
function hash(id) {
  let seed = 1729;
  for (const c of String(id))
    seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  return seed;
}
export function createSmoke(canvas) {
  const paper = document.createElement("canvas");
  paper.id = "chimneySmoke";
  paper.setAttribute("aria-hidden", "true");
  paper.style.cssText =
    "position:fixed;inset:0;pointer-events:none;width:100%;height:100%";
  canvas.after(paper);
  const ctx = paper.getContext("2d"),
    sprites = Array.from({ length: 6 }, (_, i) => wisp(i));
  let outlets = [],
    visible = [],
    timer,
    wind = 0,
    scale = 1,
    night = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const vents = new Set();
  function collect(cache, settings) {
    vents.clear();
    outlets = [];
    for (const row of cache) {
      if (!row.vent) continue;
      vents.add(row.hit);
      const mode = settings.get(row.hit);
      if (mode === "Off") continue;
      const seed = hash(row.hit),
        p = row.vent.clone().applyMatrix4(row.mat);
      outlets.push({
        p,
        seed,
        mode,
        alpha:
          row.alpha * (mode === "Light" ? 0.65 : mode === "Heavy" ? 1.4 : 1),
      });
    }
  }
  function draw() {
    clearTimeout(timer);
    ctx.clearRect(0, 0, paper.width, paper.height);
    if (document.hidden || !visible.length) return;
    ctx.imageSmoothingEnabled = false;
    const time = reduced.matches ? 3 : performance.now() / 1000;
    for (const { x, y, seed, alpha, mode } of visible) {
      const duration = 3.1 + (seed % 29) * 0.055,
        count =
          mode === "Light" ? 5 : mode === "Heavy" ? 14 : 7 + ((seed >> 4) & 3),
        lift = 2.35 + ((seed >> 9) & 15) * 0.085,
        speed = 0.58 + ((seed >> 14) & 15) * 0.057,
        phase = time / duration + (seed % 101) / 101;
      for (let i = 0; i < count; i++) {
        const a = (phase + i / count) % 1;
        const swirl = Math.sin(a * 7 + (seed % 29) + time * 0.7);
        const drift =
          a *
          a *
          (0.6 + 3.35 * climate.value.y + 0.35 * Math.sin(time * 0.65)) *
          speed;
        const wobble = (swirl * 0.23 + Math.cos(i * 7) * 0.13) * a;
        const px = x + scale * (drift * wind.x + wobble),
          py = y + scale * (drift * wind.y - lift * a * wind.up);
        const size = Math.round(
          scale *
            (0.34 + (0.96 + Math.sin(i * 91 + (seed % 31)) * 0.25) * a) *
            speed,
        );
        ctx.globalAlpha =
          alpha * (night ? 0.44 : 0.65) * Math.min(1, a * 13) * (1 - a) ** 1.25;
        ctx.drawImage(
          sprites[(seed + i) % 6],
          Math.round(px - size / 2),
          Math.round(py - size / 2),
          size,
          size,
        );
      }
    }
    ctx.globalAlpha = 1;
    if (!reduced.matches) timer = setTimeout(draw, 80);
  }
  function view(project, zoom, yaw, pitch, plan, dusk) {
    if (paper.width !== innerWidth || paper.height !== innerHeight) {
      paper.width = innerWidth;
      paper.height = innerHeight;
    }
    wind = {
      x: Math.cos(yaw - 0.23),
      y: Math.sin(yaw - 0.23) * Math.sin(pitch),
      up: Math.cos(pitch),
    };
    scale = zoom;
    night = dusk;
    visible = [];
    if (!plan)
      for (const { p, seed, alpha, mode } of outlets) {
        const { x, y } = project(p.x, p.y, p.z);
        if (
          x < -scale * 4 ||
          x > innerWidth + scale * 4 ||
          y < -scale * 3 ||
          y > innerHeight + scale * 5
        )
          continue;
        visible.push({ x, y, seed, alpha, mode });
      }
    paper.dataset.count = visible.length;
    draw();
  }
  document.addEventListener("visibilitychange", draw);
  return { collect, view, has: (id) => vents.has(id) };
}

// Resolve the top of an imported chimney in local coordinates. Later building
// transforms, including terrain lift and 45-degree turns, also move this point.
export function markOutlet(cache, start) {
  let top = -Infinity,
    last;
  const box = new Box3();
  for (let i = start; i < cache.length; i++) {
    const row = cache[i];
    if (!row.g.boundingBox) row.g.computeBoundingBox();
    box.copy(row.g.boundingBox).applyMatrix4(row.mat);
    if (box.max.y > top) {
      top = box.max.y;
      last = row;
    }
  }
  if (last) {
    const p = last.g.boundingBox
      .getCenter(new Vector3())
      .applyMatrix4(last.mat);
    p.y = top;
    last.vent = p.applyMatrix4(last.mat.clone().invert());
  }
}

// Sample the actual shingle courses, so sloping, gabled and setback roofs all
// get a cap above the roofline without requiring a duplicate roof formula.
export function roofAt(cache, start, x, z, base, level, profile) {
  const ray = new Ray(new Vector3(x, base + 100, z), new Vector3(0, -1, 0));
  const radius = profile?.radius ?? 0.21;
  const probes = profile
    ? [
        [0, 0],
        [-radius, -radius],
        [-radius, radius],
        [radius, -radius],
        [radius, radius],
      ]
    : [[0, 0]];
  const heights = probes.map(() => base);
  const box = new Box3();
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    p = new Vector3();
  let ridge = base;
  for (let i = start; i < cache.length; i++) {
    const row = cache[i];
    if (
      !row.roofHit ||
      (row.roofHit === true ? profile?.setback : row.roofHit.f !== level) ||
      row.finish !== "shingle"
    )
      continue;
    const g = row.g,
      pos = g.attributes.position,
      index = g.index;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(row.mat);
    ridge = Math.max(ridge, box.max.y);
    if (
      box.max.x < x - radius ||
      box.min.x > x + radius ||
      box.max.z < z - radius ||
      box.min.z > z + radius
    )
      continue;
    function at(v, k) {
      return v
        .fromBufferAttribute(pos, index ? index.getX(k) : k)
        .applyMatrix4(row.mat);
    }
    for (let k = 0; k < (index?.count ?? pos.count); k += 3) {
      at(a, k);
      at(b, k + 1);
      at(c, k + 2);
      for (let j = 0; j < probes.length; j++) {
        ray.origin.x = x + probes[j][0];
        ray.origin.z = z + probes[j][1];
        if (ray.intersectTriangle(a, b, c, false, p))
          heights[j] = Math.max(heights[j], p.y);
      }
    }
  }
  if (profile) {
    profile.ridge = ridge;
    profile.lowest = Math.min(...heights);
  }
  return Math.max(...heights);
}
