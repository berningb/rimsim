import { access } from "./access.js";
import { toWorld } from "./diagonal.js";
const { hypot, sin, cos, abs } = Math;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const seats = {
  chair: [0.5, 0.08],
  bench: [0.5, 0.08],
  sofa: [0.65, 0.2],
  bed: [0.705, 0.82],
};

export function navigation(m, baseY) {
  const links = [];
  let floor = 0,
    route = null,
    seat = null;
  for (const b of m.b)
    for (let f = 0; f < b.floors - 1; f++) {
      const a = access(b, f);
      const at = (v, u = 0) => {
        const [x, z] = a.point(a.left + a.wide / 2 + u, a.back + v);
        return toWorld(b, { x, z });
      };
      const start = at(0),
        end = at(1);
      const dx = end.x - start.x,
        dz = end.z - start.z;
      const local = (p) => ({
        v: (p.x - start.x) * dx + (p.z - start.z) * dz,
        u: (p.x - start.x) * dz - (p.z - start.z) * dx,
      });
      links.push({
        b,
        f,
        at,
        local,
        dx,
        dz,
        stair: a.stair,
        base: baseY(b) + 0.24 + 3.15 * f,
      });
    }
  function stairs(a, dx, dz, id) {
    if (!id) return;
    for (const l of links) {
      if (!l.stair || l.b.id !== id || !(l.f === floor || l.f + 1 === floor))
        continue;
      const { u, v } = l.local(a),
        dot = l.dx * dx + l.dz * dz;
      if (abs(u) > 0.57) continue;
      const up = l.f === floor;
      if (
        up
          ? v >= 2.85 && v <= 3.56 && dot < -0.42
          : v >= -0.2 && v <= 0.22 && dot > 0.42
      ) {
        route = { l, up, t: 0, from: { x: a.x, z: a.z }, v };
        return;
      }
    }
  }
  function blocked(b, p) {
    for (const l of links) {
      if (l.b !== b || !l.stair) continue;
      const { u, v } = l.local(p);
      if (
        abs(u) < 0.61 &&
        ((floor === l.f && v > -0.2 && v < 3.08) ||
          (floor === l.f + 1 && v > 0.08 && v < 2.53))
      )
        return true;
    }
    return false;
  }
  function ladder(a, id, reverse) {
    const choices = [];
    for (const l of links) {
      if (l.stair || l.b.id !== id || !(l.f === floor || l.f + 1 === floor))
        continue;
      const { u, v } = l.local(a),
        d = hypot(u, v - 0.62);
      if (d > 1.36) continue;
      choices.push({ l, up: floor === l.f, distance: d });
    }
    choices.sort(
      (a, b) => a.distance - b.distance || Number(b.up) - Number(a.up),
    );
    if (!choices.length) return;
    const both =
      choices.length > 1 && choices[1].distance - choices[0].distance < 0.15;
    const q = both
      ? choices.find((q) => q.up !== reverse) || choices[0]
      : choices[0];
    return {
      ...q,
      label: both
        ? "Climb up · Shift+E down"
        : q.up
          ? "Climb up"
          : "Climb down",
      type: "ladder",
    };
  }
  function sit(a, q) {
    const v = q.local;
    const [h, z] = seats[v.type],
      angle = (-((v.r || 0) + (v.diagonal ? 0.5 : 0)) * Math.PI) / 2;
    const pt = toWorld(q.b, {
      x: v.x + sin(angle) * z,
      z: v.z + cos(angle) * z,
    });
    seat = {
      from: { x: a.x, z: a.z, base: a.base, heading: a.heading },
      id: q.id,
      to: {
        ...pt,
        heading: angle - (q.b?.diagonal ? Math.PI / 4 : 0),
        base: q.base + h,
      },
      t: 0,
    };
  }
  function use(a, q) {
    if (route) return false;
    if (seat) {
      seat.leaving = true;
      return true;
    }
    if (q.type === "ladder") {
      route = { l: q.l, up: q.up, t: 0, from: { x: a.x, z: a.z } };
      return true;
    }
    if (seats[q.type]) {
      sit(a, q);
      return true;
    }
    return false;
  }
  function special(a, dt, dx, dz, id, valid) {
    if (seat) {
      if (dx || dz) seat.leaving = true;
      seat.t = clamp(seat.t + dt * (seat.leaving ? -4 : 4));
      const w = ease(seat.t);
      const { from, to } = seat;
      a.x = mix(from.x, to.x, w);
      a.z = mix(from.z, to.z, w);
      a.heading =
        from.heading +
        Math.atan2(
          sin(to.heading - from.heading),
          cos(to.heading - from.heading),
        ) *
          w;
      a.base = mix(from.base, to.base, w);
      if (seat.t === 0) {
        Object.assign(a, from);
        seat = null;
        return { speed: 0 };
      }
      return { sitting: w, speed: 0 };
    }
    if (!route) stairs(a, dx, dz, id);
    if (!route) return;
    const r = route,
      { l, up, from } = r;
    r.t = clamp(r.t + dt / (l.stair ? 1.53 : 1.98));
    let t = r.t;
    const along = up ? t : 1 - t;
    const climb = l.stair
      ? clamp((along - 0.06) / 0.83)
      : ease((along - 0.16) / 0.68);
    floor = l.f + Number(climb >= 0.68);
    const foot = l.stair ? (up ? 3.58 : -0.37) : 0.58;
    const dest = l.stair ? (up ? -0.48 : 3.65) : 1.19;
    const targetLevel = l.f + (up ? 1 : 0);
    if (!r.end) {
      const options = l.stair
        ? [l.at(dest), l.at(up ? -0.25 : 3.46)]
        : [
            l.at(dest),
            l.at(0.94),
            l.at(0.7),
            l.at(0.8, 0.72),
            l.at(0.8, -0.72),
          ];
      r.end = options.find((pt) => valid(l.b, targetLevel, pt)) || options[0];
    }
    const pt = l.stair ? l.at(mix(r.v, dest, t)) : l.at(foot);
    const approach = ease(t / (l.stair ? 0.13 : 0.16)),
      exit = ease((t - (l.stair ? 0.91 : 0.84)) / (l.stair ? 0.09 : 0.16));
    a.x = mix(mix(from.x, pt.x, approach), r.end.x, exit);
    a.z = mix(mix(from.z, pt.z, approach), r.end.z, exit);
    a.base = l.base + 3.15 * climb;
    const sign = l.stair && !up ? 1 : -1;
    a.heading = Math.atan2(sign * l.dx, sign * l.dz);
    if (t === 1) {
      route = null;
      floor = targetLevel;
    }
    return l.stair
      ? { speed: t === 1 ? 0 : 2.55 }
      : { ladder: climb, speed: 0 };
  }
  return {
    links,
    restore(f) {
      floor = f;
      route = seat = null;
    },
    // Never leave an uncontrolled character suspended halfway through a hatch.
    park(a) {
      if (route) {
        const { l, up, t, from, end } = route;
        const finish = t >= 0.5 && !!end;
        Object.assign(a, finish ? end : from);
        floor = l.f + Number(finish ? up : !up);
        a.base = l.base + (floor - l.f) * 3.15;
        route = null;
      }
      if (seat) {
        Object.assign(a, seat.leaving ? seat.from : seat.to);
        if (seat.leaving) seat = null;
        else seat.t = 1;
      }
    },
    get floor() {
      return floor;
    },
    get seat() {
      return seat;
    },
    get route() {
      return route;
    },
    special,
    blocked,
    ladder,
    use,
    isSeat: (t) => !!seats[t],
  };
}
