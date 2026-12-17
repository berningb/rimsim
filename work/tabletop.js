import { sizes } from "./layout.js";
// Half extents and top elevations of the horizontal boards in kit.glb.
const tops = {
  table: [0.65, 0.5, 0.8],
  desk: [0.75, 0.35, 0.8],
  shelf: [0.75, 0.25, 1.86],
  counter: [0.75, 0.375, 0.97],
  crate: [0.425, 0.425, 0.8],
};
export const radii = {
  lantern: 0.22,
  bowl: 0.211,
  mug: 0.15,
  vase: 0.16,
  crate: 0.425,
};
function surface(host) {
  const top = tops[host.type];
  if (!top || !(host.spanX || host.spanZ)) return top;
  const [w, d] = sizes[host.type];
  return [
    top[0] + ((host.spanX ?? w) - w) / 2,
    top[1] + ((host.spanZ ?? d) - d) / 2,
    top[2],
  ];
}
export function clampAnchor(host, p) {
  const top = surface(host),
    radius = radii[p.type];
  if (!top || !radius || Math.min(top[0], top[1]) < radius) return null;
  const [a, b] = rotateOffset(p.x - host.x, p.z - host.z, -propTurn(host));
  const u = snap(a, top[0] - radius),
    v = snap(b, top[1] - radius);
  return { u, v, ...tabletopPoint(host, u, v) };
}
export function propTurn(v) {
  return (v.r || 0) + (v.diagonal ? 0.5 : 0);
}
export function rotateOffset(u, v, r) {
  if (!Number.isInteger(r)) {
    const c = Math.cos((r * Math.PI) / 2),
      s = Math.sin((r * Math.PI) / 2);
    return [u * c - v * s, u * s + v * c];
  }
  switch (r & 3) {
    case 1:
      return [-v, u];
    case 2:
      return [-u, -v];
    case 3:
      return [v, -u];
    default:
      return [u, v];
  }
}
export function tabletopPoint(host, u, v) {
  const [dx, dz] = rotateOffset(u, v, propTurn(host));
  return { x: host.x + dx, z: host.z + dz };
}
function snap(value, limit) {
  const steps = Math.floor(10 * limit + 1e-8);
  return Math.max(-steps, Math.min(steps, Math.round(value * 10))) / 10 || 0;
}
export function tabletopHit(ray, items, visibleFn, type) {
  const radius = radii[type];
  const { origin, direction } = ray;
  if (!Number.isFinite(radius) || direction.y >= 0) return null;
  let best = null,
    nearest = Infinity;
  for (const item of items) {
    const top = surface(item);
    if (!top || (type === "crate" && item.type !== "crate") || !visibleFn(item))
      continue;
    const [w, d, height] = top;
    const lift = height + (item.lift || 0);
    const y = (item.parent ? (item.f || 0) * 3.15 + 0.24 : 0.03) + lift;
    const t = (y - origin.y) / direction.y;
    if (t < 0 || t >= nearest) continue;
    const [a, b] = rotateOffset(
      origin.x + t * direction.x - item.x,
      origin.z + t * direction.z - item.z,
      -propTurn(item),
    );
    if (Math.abs(a) > w + 1e-8 || Math.abs(b) > d + 1e-8) continue;
    const u = snap(a, w - radius),
      v = snap(b, d - radius);
    best = { host: item.id, ...tabletopPoint(item, u, v), lift, u, v };
    nearest = t;
  }
  return best;
}
