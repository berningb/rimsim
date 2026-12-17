import { canSpawn } from "./wildlife.js";

export function generateMap(kind, seed, options = {}) {
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.round(v)));
  const trees = clamp(options.trees ?? 100, 200),
    rocks = clamp(options.rocks ?? 100, 200),
    densityHills = clamp(options.hills ?? 100, 200) / 100,
    water =
      clamp(
        options.water ?? (kind === "Beach" || kind === "River" ? 100 : 0),
        200,
      ) / 100,
    animals = clamp(options.animals ?? 12, 24);
  const m = {
    name: kind,
    size: Math.max(44, clamp((options.size ?? 140) / 2, 100) * 2),
    kind,
    seed,
    b: [],
    p: [],
    mods: {},
    offsets: {},
    heights: {},
    water: [],
    sand: [],
    creatures: [],
  };
  let state = seed | 0;
  function random() {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }
  const high = kind === "Highlands",
    beach = kind === "Beach",
    river = kind === "River";
  const phase = random() * Math.PI * 2,
    bend = random() * Math.PI * 2;
  const half = m.size / 2;
  const hills = [];
  const count = high ? 8 : 5;
  for (let i = 0; i < count; i++) {
    const a = phase + (i * 2 * Math.PI) / count,
      radius = 10 + random() * 5;
    hills.push({
      x: Math.cos(a) * radius,
      z: Math.sin(a) * radius,
      w: 4 + random() * 2,
      d: 3 + random() * 2,
      peak: high ? 10 + Math.floor(random() * 3) : 2 + Math.floor(random() * 3),
    });
  }
  // Give the outskirts their own groves and ridges, leaving clear gaps between.
  const side = Math.min(8, Math.round(m.size / 23));
  const regions = Array.from({ length: side * side }, () => []);
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      if (
        Math.abs(i + 0.5 - side / 2) <= 1 &&
        Math.abs(j + 0.5 - side / 2) <= 1
      )
        continue;
      hills.push({
        x: ((i + 0.15 + 0.7 * random()) * m.size) / side - half,
        z: ((j + 0.15 + 0.7 * random()) * m.size) / side - half,
        w: 5 + random() * 2,
        d: 4 + random() * 2,
        peak: high
          ? 7 + Math.floor(random() * 6)
          : 2 + Math.floor(random() * 4),
      });
    }
  // Rank the peaks once and keep the grove and animal random streams unchanged.
  const resume = state;
  const baseCount = hills.length;
  const wanted = Math.round(densityHills * baseCount);
  const ranked = hills
    .map((h) => ({ h, rank: random() }))
    .sort((a, b) => a.rank - b.rank)
    .map((a) => a.h);
  if (wanted > baseCount) {
    for (let i = 0; i < baseCount; i++) {
      const h = ranked[i],
        angle = random() * Math.PI * 2;
      const bound = (v) => Math.max(4 - half, Math.min(half - 4, v));
      ranked.push({
        ...h,
        x: bound(h.x + Math.cos(angle) * 8),
        z: bound(h.z + Math.sin(angle) * 8),
        w: h.w * 0.82,
        d: h.d * 0.86,
      });
    }
  }
  state = resume;
  // Stamp only the bounding rectangle of each hill.
  const grid = new Int8Array(m.size * m.size);
  const index = (x, z) =>
    (Math.floor(z) + half) * m.size + Math.floor(x) + half;
  for (const hill of ranked.slice(0, wanted)) {
    for (
      let j = Math.max(-half, Math.floor(hill.z - hill.d));
      j < Math.min(half, hill.z + hill.d);
      j++
    )
      for (
        let i = Math.max(-half, Math.floor(hill.x - hill.w));
        i < Math.min(half, hill.x + hill.w);
        i++
      ) {
        const x = i + 0.5,
          z = j + 0.5,
          k = index(x, z);
        const distance = Math.hypot(
          (x - hill.x) / hill.w,
          (z - hill.z) / hill.d,
        );
        grid[k] = Math.max(
          grid[k],
          Math.round(hill.peak * Math.min(1, (1 - distance) * 1.45)),
        );
      }
  }
  const near = [],
    far = [],
    available = new Uint8Array(grid.length),
    dry = new Uint8Array(grid.length);
  const scale = Math.min(1, m.size / 140);
  for (let j = -half; j < half; j++) {
    const z = j + 0.5;
    const shore =
      7 +
      1.6 * Math.sin(z * 0.28 + phase) +
      0.8 * Math.sin(z * 0.47 + bend) +
      Math.max(0, Math.abs(z) - 12) * 0.48 * Math.sin(z * 0.087 + bend);
    const width = river
      ? 6 + 1.6 * Math.sin(z * 0.18 + bend)
      : beach
        ? Math.min(30, half * 0.46) -
          0.0075 * (z / scale) ** 2 * scale +
          2 * Math.sin(z * 0.2 + phase)
        : Math.min(17, half * 0.4) * (1 - (z / (half * 0.5)) ** 2);
    const channel = water * width;
    for (let i = -half; i < half; i++) {
      const x = i + 0.5,
        k = index(x, z),
        radius = Math.max(Math.abs(x), Math.abs(z));
      const edge = half - radius,
        clearing = radius - 4;
      if (clearing <= 0) continue;
      const inland = shore - x,
        depth = Math.min(-inland, channel + inland, edge);
      let h = 0;
      if (depth > 0) {
        m.water.push({ x, z });
        h = -Math.min(10, Math.ceil(depth * 4));
      } else if (
        beach &&
        channel > 0 &&
        inland >= 0 &&
        inland < 4 + Math.sin(z * 0.5 + phase)
      ) {
        m.sand.push({ x, z });
      } else {
        dry[k] = 1;
        h = Math.min(grid[k], Math.ceil(2 * clearing), Math.ceil(2 * edge));
      }
      if (clearing > 1 && edge > 1) {
        available[k] = 1;
        const tile = { x, z };
        if (x * x + z * z < 17 * 17) near.push(tile);
        else {
          regions[
            Math.floor(((z + half) * side) / m.size) * side +
              Math.floor(((x + half) * side) / m.size)
          ].push(tile);
          if (radius > half * 0.64) far.push(tile);
        }
      }
      if (h) m.heights[i + "," + j] = h;
    }
  }
  const take = (list) => list[Math.floor(random() * list.length)];
  // Reserve candidate sites before filtering by density or water. A slider
  // change never consumes extra random numbers or shifts another grove.
  const candidates = { rock: [], tree: [] };
  function add(type, { x, z }) {
    if (Math.abs(x) >= half || Math.abs(z) >= half || !available[index(x, z)])
      return;
    const group = type === "rock" ? "rock" : "tree",
      list = candidates[group];
    const item = {
      id: group + "-" + list.length,
      type,
      x,
      z,
      r: group === "rock" ? 0 : Math.floor(random() * 4),
    };
    list.push(item);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) available[index(x + dx, z + dz)] = 0;
  }
  function grove(tiles, n) {
    const center = take(tiles),
      tree = random() < (high ? 0.85 : 0.4) ? "pine" : "tree";
    add(tree, center);
    for (let k = 1; k < n; k++) {
      add(k < n - 1 ? tree : "bush", {
        x: center.x + Math.floor(random() * 9) - 4,
        z: center.z + Math.floor(random() * 9) - 4,
      });
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    const start = {
      rock: candidates.rock.length,
      tree: candidates.tree.length,
    };
    for (let i = 0; i < (high ? 17 : 8); i++) add("rock", take(near));
    for (let i = 0; i < 14; i++) grove(near, 5);
    for (const tiles of regions) {
      if (!tiles.length) continue;
      add("rock", take(tiles));
      grove(tiles, 4);
      grove(tiles, 3);
    }
    for (const group of ["rock", "tree"]) {
      const density = (group === "rock" ? rocks : trees) - pass * 100;
      for (const p of candidates[group].slice(start[group])) {
        const rank =
          (Math.imul(index(p.x, p.z) ^ seed, 0x9e3779b1) >>> 0) / 4294967296;
        if (rank * 100 < density && dry[index(p.x, p.z)]) m.p.push(p);
      }
    }
  }
  // Every water tile is below its banks, so the elevation check already
  // excludes wet neighbours. Avoid rebuilding a large water set per attempt.
  const habitat = { ...m, water: [] };
  function spawn({ x, z }) {
    const type = m.creatures.length % 2 ? "bird" : "hare";
    if (dry[index(x, z)] && canSpawn(habitat, x, z, type))
      m.creatures.push({ id: "wild-" + m.creatures.length, type, x, z });
  }
  for (const [tiles, target] of [
    [near, Math.min(5, animals)],
    [far, animals],
  ]) {
    for (let tries = 0; tries < 120 && m.creatures.length < target; tries++)
      spawn(take(tiles));
  }
  // Very small steep maps may have few flat patches. Check every remaining
  // land tile once before using the protected level central clearing.
  if (m.creatures.length < animals) {
    for (const tile of [...far, ...near]) {
      if (m.creatures.length === animals) break;
      spawn(tile);
    }
  }
  for (let z = -2.5; z <= 2.5 && m.creatures.length < animals; z++)
    for (let x = -2.5; x <= 2.5 && m.creatures.length < animals; x++) {
      dry[index(x, z)] = 1;
      spawn({ x, z });
    }
  return m;
}
