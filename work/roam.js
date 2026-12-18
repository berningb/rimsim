import { startPlayer } from "./player.js";
import { toWorld } from "./diagonal.js";
import { elevation } from "./terrainEdit.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Search only when choosing a destination. Player physics remains authoritative
// between waypoints, including when a door closes or someone blocks the way.
export function path(start, end, free, arrived, limit = 240) {
  const queue = [{ x: start.x, z: start.z, i: 0, j: 0, cost: 0 }],
    seen = new Set(["0,0"]);
  for (let n = 0; queue.length && n < limit; n++) {
    const p = queue.pop();
    if (arrived ? arrived(p) : distance(p, end) < 0.52) {
      const result = [end];
      for (let q = p; q.prev; q = q.prev) result.push(q);
      return result;
    }
    for (let i = p.i - 1; i <= p.i + 1; i++)
      for (let j = p.j - 1; j <= p.j + 1; j++) {
        const key = i + "," + j;
        if (seen.has(key)) continue;
        seen.add(key);
        const x = start.x + i * 0.4,
          z = start.z + j * 0.4;
        if (!free(x, z)) continue;
        const cost = p.cost + Math.hypot(x - p.x, z - p.z);
        queue.push({
          x,
          z,
          i,
          j,
          prev: p,
          cost,
          score: cost + 1.3 * distance({ x, z }, end),
        });
      }
    queue.sort((a, b) => b.score - a.score);
  }
}

export function createRoamer(a, env, actions, onChange) {
  const { nav, physics, inside, targets } = actions;
  const doors = targets.filter(
    (q) => q.type === "door" && q.b && !q.f && q.axis,
  );
  let player,
    goal,
    descending = nav.floor > 0,
    delay = 0,
    stuck = 0,
    attempt = 0;
  function plan() {
    const room = inside(a.x, a.z);
    const link = nav.links.find(
      (l) => l.b.id === room && l.f === nav.floor - Number(descending),
    );
    if (link) {
      const point = link.at(link.stair ? (descending ? -0.1 : 3.32) : 0.92);
      return { point, link };
    }
    if (nav.floor && !descending) {
      descending = true;
      return plan();
    }
    if (nav.floor) return;
    const choices = doors
      .filter((d) => (room ? room === d.parent : distance(d, a) < 10))
      .sort((u, v) => distance(u, a) - distance(v, a));
    if (!choices.length) return;
    const door = choices[attempt % choices.length];
    const k = door.axis === "x" ? "z" : "x";
    const side = (d) =>
      toWorld(door.b, { ...door.local, [k]: door.local[k] + d });
    const p = side(0.79);
    const sign = (inside(p.x, p.z) === door.parent) === !!room ? 1 : -1;
    return {
      door,
      point: side(sign * 0.79),
      exit: side(-sign * 1.14),
      leaving: !!room,
    };
  }
  function free(x, z) {
    if (!nav.floor) {
      if (env.water.has(Math.floor(x) + "," + Math.floor(z))) return false;
      if (
        Math.abs(
          (physics.indoorHeight(x, z) ?? elevation(env.m, x, z)) - a.base,
        ) > 0.26
      )
        return false;
      if (
        env.objects.some(
          (p) =>
            Math.abs(x - p.x) < 0.28 + p.w / 2 &&
            Math.abs(z - p.z) < 0.28 + p.d / 2 &&
            !physics.canWalkObject(p, x, z),
        )
      )
        return false;
    } else if (!inside(x, z)) return false;
    return env.m.b.every((b) => physics.canWalkBuilding(b, x, z, 0.34));
  }
  function reset(seconds) {
    goal = null;
    delay = seconds;
    stuck = 0;
  }
  return function roam(dt, others) {
    const move = (dx = 0, dz = 0) => player.step(dt, dx, -dz, 0, false, others);
    if (nav.route) {
      const frame = move();
      if (!nav.route) reset(1.25);
      return frame;
    }
    delay -= dt;
    if (!goal && delay <= 0) {
      goal = plan();
      if (goal) goal.steps = path(a, goal.point, free);
      if (!goal?.steps) {
        attempt++;
        if (goal?.link) descending = true;
        reset(2.5);
      }
    }
    if (!goal && !nav.floor && !inside(a.x, a.z)) {
      player = null;
      descending = false;
      return null;
    }
    if (!player) {
      player = startPlayer(a, { ...env, ...physics });
      a.walk = null;
      a.age = 0;
    }
    if (!goal) return move();
    const { steps, link, door, leaving } = goal;
    while (steps.length && distance(a, steps.at(-1)) < 0.14) steps.pop();
    if (steps.length) {
      const p = steps.at(-1),
        d = distance(a, p);
      const speed = Math.min(0.58, d * 3);
      const frame = move(((p.x - a.x) * speed) / d, ((p.z - a.z) * speed) / d);
      stuck = distance(a, p) >= d - 0.001 ? stuck + dt : 0;
      if (stuck > 1) {
        attempt++;
        reset(1.5);
      }
      return frame;
    }
    if (link) {
      if (link.stair) {
        const sign = descending ? 1 : -1;
        const frame = move(sign * link.dx, sign * link.dz);
        if (!nav.route) reset(0.5);
        return frame;
      }
      const q = nav.ladder(a, link.b.id, descending);
      if (q?.l === link) nav.use(a, q);
      else reset(1);
      return move();
    }
    const q = actions.nearby(a);
    if (!goal.crossing) {
      if (!env.m.switches?.[door.id]) {
        if (q?.id !== door.id || !actions.use(a)) {
          reset(1);
          return move();
        }
        goal.opened = true;
        onChange();
      }
      goal.crossing = true;
      steps.push(goal.exit);
    } else {
      if (
        goal.opened &&
        !others.some(
          (o) => o !== a && o.npc && o.ready && distance(o, door) < 0.85,
        ) &&
        q?.id === door.id &&
        q.active &&
        actions.use(a)
      )
        onChange();
      descending = false;
      attempt = 0;
      reset(leaving ? 12 : 1);
    }
    return move();
  };
}
