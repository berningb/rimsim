import { mobility } from "./health.js";
import { elevation } from "./terrainEdit.js";
import { toLocal } from "./diagonal.js";
import { parts } from "./shape.js";
import { waterTiles } from "./hydrology.js";
const tile = (x, z) => Math.floor(x) + "," + Math.floor(z);
const { hypot, sin, cos, abs } = Math;

// Build the collision surfaces once on entering play. Terrain uses quarter-tile steps.
export function startPlayer(a, env) {
  const m = env.m,
    bridges = new Set();
  for (const p of m.p)
    if (p.type === "bridge")
      for (const cell of waterTiles(p)) bridges.add(tile(cell.x, cell.z));
  const buildings = env.canWalkBuilding
    ? []
    : m.b.map((b) => ({ b, rects: parts(b, 0) }));
  const solids = env.objects.filter(
    (p) => p.type !== "bridge" && p.type !== "lily",
  );
  let vx = 0,
    vz = 0,
    vy = 0,
    y = a.base,
    air = false,
    stamina = 1,
    swim = 0,
    clock = 0,
    jumpTime = 0;
  let safe = { x: a.x, z: a.z };
  function surface(x, z) {
    const indoor = env.indoorHeight?.(x, z);
    if (indoor != null) return { base: indoor, water: false };
    const k = tile(x, z);
    if (bridges.has(k)) return { base: 0.12, water: false };
    const bed = elevation(m, x, z),
      water = env.water.has(k);
    return { base: water ? Math.max(-1.02, bed) : bed, water };
  }
  let ground = surface(a.x, a.z);
  function allowed(x, z, others) {
    if (env.above?.() && env.indoorHeight(x, z) == null) return false;
    const next = surface(x, z);
    // Step out relative to the waterline instead of the submerged riverbed.
    const reach = ground.water ? Math.max(0, y) : y;
    if (next.base > reach + (air && !ground.water ? 0.04 : 0.26)) return false;
    if (
      env.canWalkBuilding &&
      m.b.some((b) => !env.canWalkBuilding(b, x, z, 0.31))
    )
      return false;
    for (const { b, rects } of buildings) {
      const q = toLocal(b, { x, z });
      if (
        rects.some(
          (t) =>
            abs(q.x - t.x) < t.w / 2 + 0.31 && abs(q.z - t.z) < t.d / 2 + 0.31,
        )
      )
        return false;
    }
    if (
      !env.above?.() &&
      solids.some(
        (p) =>
          abs(x - p.x) < 0.26 + p.w * 0.5 &&
          abs(z - p.z) < 0.26 + p.d * 0.5 &&
          !env.canWalkObject?.(p, x, z),
      )
    )
      return false;
    return (
      env.above?.() ||
      !others.some(
        (o) =>
          o !== a &&
          o.npc &&
          o.ready &&
          Math.abs(o.base - a.base) < 1.6 &&
          hypot(x - o.x, z - o.z) < 0.73,
      )
    );
  }
  function step(
    dt,
    right,
    forward,
    yaw,
    jump,
    others,
    sprint = false,
    guard = false,
  ) {
    clock += dt;
    ground = surface(a.x, a.z);
    if (jump && !ground.water) jumpTime = 0.14;
    const s = 1 / Math.max(1, hypot(right, forward));
    const tx = s * (right * cos(yaw) - forward * sin(yaw)),
      tz = s * (-right * sin(yaw) - forward * cos(yaw));
    const guided = env.traverse?.(a, dt, tx, tz);
    if (guided) {
      vx = vz = vy = jumpTime = 0;
      air = false;
      y = a.base;
      return {
        x: a.x,
        z: a.z,
        base: a.base,
        height: 0,
        vy: 0,
        wet: false,
        swim: 0,
        stamina,
        clock,
        dt,
        ...guided,
      };
    }
    let impact = 0;
    const stride = mobility(a.home?.sim?.health);
    const x0 = a.x,
      z0 = a.z;
    // Fixed maximum substep prevents tunnelling on slow frames.
    for (let left = dt; left > 1e-7; left -= 1 / 100) {
      const h = Math.min(left, 1 / 100);
      const wet = ground.water && y <= 0,
        deep = wet && ground.base <= -1;
      if (wet) jumpTime = 0;
      const speed = deep
        ? 1 + Math.min(1, stamina * 4) * 0.85
        : wet
          ? 2.1
          : guard
            ? 1.6
            : sprint
              ? 5.1
              : 2.85;
      const beforeX = a.x,
        beforeZ = a.z;
      if (jumpTime > 0 && !air) {
        vy = 6.9;
        air = true;
        jumpTime = 0;
      }
      jumpTime = Math.max(0, jumpTime - h);
      const k = 1 - Math.exp(-h * (air ? 10 : 22));
      vx += (tx * speed * stride - vx) * k;
      vz += (tz * speed * stride - vz) * k;
      if (abs(vx) > 0.001 && allowed(a.x + vx * h, a.z, others)) a.x += vx * h;
      else vx = 0;
      if (abs(vz) > 0.001 && allowed(a.x, a.z + vz * h, others)) a.z += vz * h;
      else vz = 0;
      const moving = hypot(a.x - beforeX, a.z - beforeZ) > 0.08 * h;
      stamina = Math.max(
        0,
        Math.min(1, stamina + h * (deep ? (moving ? -0.1 : 0.09) : 0.2)),
      );
      swim += (Number(deep) - swim) * (1 - Math.exp(-h * 10));
      ground = surface(a.x, a.z);
      if (!air && y - ground.base > 0.27) air = true;
      a.base = ground.base;
      if (air) {
        vy -= 19 * h;
        y += vy * h;
      }
      if (!air || y <= ground.base) {
        if (air && !ground.water) impact = Math.max(impact, -vy);
        vy = 0;
        y = ground.base;
        air = false;
      }
    }
    if (
      !env.above?.() &&
      !air &&
      !env.water.has(tile(a.x, a.z)) &&
      env.clear(a.x, a.z, 0.39)
    )
      safe = { x: a.x, z: a.z };
    const dx = a.x - x0,
      dz = a.z - z0,
      speed = dt ? hypot(dx, dz) / dt : 0;
    if (speed > 0.06) {
      const turn = Math.atan2(dx, dz) - a.heading;
      a.heading += Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-dt * 19));
    }
    return {
      x: a.x,
      z: a.z,
      base: a.base,
      impact,
      height: y - a.base,
      speed,
      vy,
      wet: ground.water && y <= 0,
      swim,
      stamina,
      clock,
      dt,
    };
  }
  return { actor: a, step, surface, landing: () => safe };
}
