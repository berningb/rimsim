const eps = 1e-6;

export function valid(room, buildings) {
  return (
    [room.x, room.z, room.w, room.d].every(Number.isFinite) &&
    room.w >= 4 &&
    room.d >= 4 &&
    !buildings.some(
      (other) =>
        room.id !== other.id &&
        Math.abs(room.x - other.x) < (room.w + other.w) / 2 - eps &&
        Math.abs(room.z - other.z) < (room.d + other.d) / 2 - eps,
    )
  );
}

// One editable interval per shared wall. Keys survive array reordering.
export function doors(buildings, offsets = {}) {
  const openings = [];
  buildings.forEach((a, i) => {
    for (let j = i + 1; j < buildings.length; j++) {
      const b = buildings[j];
      for (const [axis, size, normal, depth] of [
        ["x", "w", "z", "d"],
        ["z", "d", "x", "w"],
      ]) {
        const delta = b[normal] - a[normal];
        if (Math.abs(Math.abs(delta) - (a[depth] + b[depth]) / 2) > eps)
          continue;
        const min =
          Math.max(a[axis] - a[size] / 2, b[axis] - b[size] / 2) + 0.7;
        const max =
          Math.min(a[axis] + a[size] / 2, b[axis] + b[size] / 2) - 0.7;
        if (max < min) continue;
        const key = [a.id, b.id].sort().join(":") + ":" + axis;
        const center = Number.isFinite(offsets[key])
          ? offsets[key]
          : (min + max) / 2;
        openings.push({
          key,
          axis,
          min,
          max,
          a: a.id,
          b: b.id,
          [axis]: Math.min(max, Math.max(min, center)),
          [normal]: a[normal] + (Math.sign(delta) * a[depth]) / 2,
        });
      }
    }
  });
  return openings;
}

export const sizes = {
  bed: [1.55, 2.05],
  sofa: [2.05, 0.95],
  shelf: [1.5, 0.5],
  table: [1.35, 1.05],
  chair: [0.65, 0.65],
  chimney: [0.81, 0.81],
  woodstove: [0.96, 0.94],
  stove: [0.89, 0.76],
  counter: [1.55, 0.75],
  desk: [1.55, 0.75],
  plant: [0.65, 0.65],
  rug: [2.2, 1.7],
};
const plans = {
  cottage: ["lounge", "bedroom"],
  tower: ["library", "studio", "bedroom"],
  inn: ["dining", "bedroom"],
  shop: ["market", "studio", "bedroom"],
  bakery: ["bakery", "kitchen", "bedroom"],
};
export function furnish(room, floor = 0, blocked = []) {
  const turn = (room.r || 0) & 3;
  const w = turn % 2 ? room.d : room.w;
  const d = turn % 2 ? room.w : room.d;
  const plan = plans[room.type];
  const kind = plan
    ? plan[Math.min(room.roomLevels?.[floor] ?? floor, plan.length - 1)]
    : room.type;

  const items = [],
    occupied = [];
  // Allow for wall thickness and the baseboard.
  const X = w / 2 - 0.24,
    Z = d / 2 - 0.24;
  function place(key, type, x, z, r = 0) {
    const size = sizes[type];
    const u = size[r % 2] / 2,
      v = size[1 - (r % 2)] / 2;
    if (Math.abs(x) + u > X + eps || Math.abs(z) + v > Z + eps) return false;
    const wx = room.x + [x, -z, -x, z][turn],
      wz = room.z + [z, x, -z, -x][turn];
    if (
      blocked.some(
        (o) =>
          Math.abs(o.x - wx) < o.u + (turn % 2 ? v : u) &&
          Math.abs(o.z - wz) < o.v + (turn % 2 ? u : v),
      )
    )
      return false;
    if (type === "rug" && items.some((p) => p.type === "rug")) return false;
    if (type !== "rug") {
      if (
        occupied.some(
          (o) =>
            Math.abs(x - o.x) < u + o.u + 0.09 &&
            Math.abs(z - o.z) < v + o.v + 0.09,
        )
      )
        return false;
      occupied.push({ x, z, u, v });
    }
    const dx = [x, -z, -x, z][turn],
      dz = [z, x, -z, -x][turn];
    items.push({
      id: [room.id, floor, key].join(":"),
      type,
      x: room.x + dx,
      z: room.z + dz,
      r: (r + turn) % 4,
    });
    return true;
  }

  // A station is all or nothing. Rejected positions must not leave a chair
  // behind when its desk or table moves to a different wall.
  function attempt(build) {
    const n = items.length,
      m = occupied.length;
    if (build()) return true;
    items.length = n;
    occupied.length = m;
    return false;
  }
  function* shifts(limit) {
    if (limit < -eps) return;
    yield 0;
    for (let i = 0.25; i <= limit + eps; i += 0.25) {
      yield i;
      yield -i;
    }
  }
  // Local coordinates run along the wall and then inward from the baseboard.
  function wall(span, build, order = [0, 3, 1, 2]) {
    for (const r of order) {
      const extent = r % 2 ? Z : X;
      const depth = r % 2 ? X : Z;
      for (const shift of shifts(extent - span / 2)) {
        function put(
          key,
          type,
          along = 0,
          inset = sizes[type][1] / 2,
          facing = 0,
        ) {
          const x = along + shift,
            z = inset - depth;
          return place(
            key,
            type,
            [x, -z, -x, z][r],
            [z, x, -z, -x][r],
            (r + facing) % 4,
          );
        }
        if (attempt(() => build(put))) return true;
      }
    }
    return false;
  }
  function row(prefix, types, order) {
    const gap = 0.13;
    const span = types.reduce((n, t) => n + sizes[t][0] + gap, -gap);
    return wall(
      span,
      (put) => {
        let edge = -span / 2;
        return types.every((type, i) => {
          const center = edge + sizes[type][0] / 2;
          edge += sizes[type][0] + gap;
          return put(prefix + i, type, center);
        });
      },
      order,
    );
  }
  function office(order) {
    return wall(
      1.55,
      (put) => {
        if (!put("desk", "desk") || !put("seat", "chair", 0, 1.24, 2))
          return false;
        put("mat", "rug", 0, 1.35);
        return true;
      },
      order,
    );
  }
  function sitting(order) {
    return wall(
      2.05,
      (put) => {
        if (!put("sofa", "sofa")) return false;
        if (put("table", "table", 0, 1.95)) put("rug", "rug", 0, 1.9);
        return true;
      },
      order,
    );
  }
  function dining(key, center, chairs) {
    for (const dz of shifts(0.75)) {
      for (const x of shifts(Math.min(1.75, X - 0.675))) {
        const z = center + dz;
        if (
          attempt(() => {
            if (!place(key, "table", x, z)) return false;
            const sides = attempt(
              () =>
                place(key + "L", "chair", x - 1.12, z, 3) &&
                place(key + "R", "chair", x + 1.12, z, 1),
            );
            const ends =
              (!sides || chairs === 4) &&
              attempt(
                () =>
                  place(key + "N", "chair", x, z - 1.02, 0) &&
                  place(key + "S", "chair", x, z + 1.02, 2),
              );
            return sides || ends;
          })
        )
          return true;
      }
    }
    return false;
  }

  const area = w * d;
  const sides = [3, 1, 0, 2];
  const opposite = [2, 1, 3, 0];
  if (kind === "bedroom") {
    wall(1.55, (put) => {
      if (!put("bed", "bed")) return false;
      put("rug", "rug", 0, 2.4);
      return true;
    });
    if (area >= 28) office([1, 3, 2]);
    if (area >= 17) row("books", ["shelf"], sides);
  } else if (kind === "lounge") {
    sitting();
    if (area >= 36) dining("dine", Z - 1.85, area >= 55 ? 4 : 2);
    if (area >= 18) row("books", ["shelf"], sides);
  } else if (kind === "studio" || kind === "library") {
    office();
    const books =
      kind === "library" && area >= 24 ? ["shelf", "shelf"] : ["shelf"];
    row("books", books, sides) || row("books", ["shelf"], sides);
    if (area >= 36) sitting(opposite);
    if (kind === "library" && area >= 52) row("archive", books, [1, 3]);
  } else if (kind === "dining") {
    if (area >= 48 && d >= 7 && w >= 5) {
      dining("table", -d / 4, 4);
      dining("supper", d / 4, 4);
    } else if (area >= 48 && w >= 7 && d >= 5) {
      // Leave space for a buffet and a route from the entrance.
      row("buffet", ["counter", "counter"]);
      dining("table", 0.5, 4);
    } else dining("table", 0, 4);
    if (area >= 20) row("books", ["shelf"], sides);
  } else {
    const shop = kind === "market";
    const stock = shop ? "shelf" : "stove";
    const prep = shop ? "shelf" : "counter";
    (area >= 28 && row("prep", [prep, stock, prep])) ||
      row("prep", [stock, prep]) ||
      row("prep", [stock]);
    if (kind === "kitchen") {
      if (area >= 16) dining("table", 0.5, 4);
      if (area >= 35) row("pantry", ["shelf"], sides);
    } else {
      // Display counter faces the entry, separated from stock by a work aisle.
      const width = w >= 7 ? 3.25 : 1.55;
      wall(
        width,
        (put) =>
          put("counter", "counter", width > 2 ? -0.85 : 0, 2.25) &&
          (width < 2 || put("display", "counter", 0.85, 2.25)),
        [0, 3, 1],
      );
      if (area >= 27) row("supply", ["shelf"], sides);
      if (!shop && area >= 55) dining("tasting", Z - 1.9, 2);
    }
  }
  if (area >= 64 && kind === "lounge") office([1, 3, 2]);
  if (area >= 64 && kind === "bedroom") sitting(opposite);
  if (area >= 64 && kind === "kitchen")
    row("island", ["counter", "counter"], [1, 3]);
  if (area >= 64 && kind === "market") row("stock", ["shelf", "shelf"], [1, 3]);
  if (!items.length) row("compact", ["shelf"]);
  if (area >= 15 || !items.length) {
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      if (place("plant", "plant", sx * (X - 0.41), sz * (Z - 0.41))) break;
    }
  }
  return items;
}
