const clone = (value) => JSON.parse(JSON.stringify(value));

export function snapshot(m, v) {
  if (!v || v.flight) return null;
  const children = v.w
    ? m.p.filter((p) => p.parent === v.id)
    : descendants(m.p, v.id);
  // Generated furnishings have deterministic ids of the form building:floor:key.
  // Their edit/delete flags belong to the building, not to the individual prop.
  const mods = v.w
    ? Object.fromEntries(
        Object.entries(m.mods).filter(([id]) => id.startsWith(v.id + ":")),
      )
    : {};
  return clone({ v, children, mods });
}

function descendants(items, id) {
  const ids = new Set([id]);
  let size;
  do {
    size = ids.size;
    for (const p of items) if (p.host && ids.has(p.host)) ids.add(p.id);
  } while (size !== ids.size);
  return items.filter((p) => p.id !== id && ids.has(p.id));
}

export function instantiate(snap, uid) {
  const v = clone(snap.v);
  v.id = uid();
  delete v.auto;
  return v;
}

export function commitCopy(m, snap, v, uid) {
  (v.w ? m.b : m.p).push(v);
  const ids = new Map([[snap.v.id, v.id]]);
  for (const child of snap.children) ids.set(child.id, uid());
  // Flight poses and floor plans already use local coordinates. Only manually
  // placed furniture needs its world coordinates transformed at drop time.
  const turns = ((v.r ?? 0) - (snap.v.r ?? 0) + 4) % 4;
  for (const child of snap.children) {
    const p = clone(child);
    p.id = ids.get(child.id);
    if (p.host) p.host = ids.get(p.host);
    p.parent = v.w ? v.id : v.parent;
    if (!v.w) {
      p.f = v.f;
      p.lift = (p.lift || 0) + (v.lift || 0) - (snap.v.lift || 0);
    }
    let dx = p.x - snap.v.x,
      dz = p.z - snap.v.z;
    for (let i = 0; i < turns; i++) [dx, dz] = [-dz, dx];
    p.x = v.x + dx;
    p.z = v.z + dz;
    p.r = ((p.r ?? 0) + turns) % 4;
    m.p.push(p);
  }
  for (const [id, flag] of Object.entries(snap.mods)) {
    m.mods[v.id + id.slice(String(snap.v.id).length)] = flag;
  }
}
