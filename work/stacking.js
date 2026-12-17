import { tabletopPoint, tabletopHit, radii, propTurn } from "./tabletop.js";
export const smallItem = (v) => !!radii[v.type];
export const fields = ["host", "u", "v", "lift", "spin", "rise", "crowded"];
export function canRest(v, items) {
  const radius = radii[v.type];
  return !items.some(
    (o) =>
      o.host === v.host &&
      o.id !== v.id &&
      Math.hypot(o.x - v.x, o.z - v.z) <
        radius + (radii[o.type] || 0.18) - 0.001,
  );
}
export function attach(v, ray, items, visible) {
  for (const k of fields) v[k] = undefined;
  const hosts = new Map(items.map((o) => [o.id, o]));
  const match = tabletopHit(
    ray,
    items,
    (o) => {
      if (!visible(o)) return false;
      let p = o;
      for (let i = 0; p && i <= hosts.size; i++) {
        if (p.id === v.id) return false;
        p = p.host && hosts.get(p.host);
      }
      return !p;
    },
    v.type,
  );
  if (!match) return false;
  const host = hosts.get(match.host);
  Object.assign(v, match, {
    parent: host.parent,
    f: host.f || 0,
    spin: (propTurn(v) - propTurn(host) + 4) % 4,
    rise: match.lift - (host.lift || 0),
  });
  if (!canRest(v, items)) v.crowded = true;
  return true;
}
// Keep world positions for selection and export, driven by local anchors.
export function syncStack(m) {
  if (!m.p.some((o) => o.host)) return;
  const byId = new Map(m.p.map((o) => [o.id, o])),
    ready = new Set(),
    visiting = new Set();
  function update(p) {
    if (!p.host || ready.has(p)) return true;
    const base = byId.get(p.host);
    if (!base || visiting.has(p)) return false;
    visiting.add(p);
    if (!update(base)) return false;
    Object.assign(p, tabletopPoint(base, p.u, p.v));
    p.parent = base.parent;
    p.f = base.f || 0;
    p.lift = (base.lift || 0) + p.rise;
    const turn = (propTurn(base) + (p.spin || 0)) % 4;
    p.r = Math.floor(turn);
    if (p.r !== turn) p.diagonal = true;
    else delete p.diagonal;
    ready.add(p);
    return true;
  }
  m.p = m.p.filter(update);
}
