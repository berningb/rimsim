import { startPlayer } from "./player.js";
import { path } from "./roam.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Workers use the same collision surfaces as direct control. The search may
// cross a closed door, but movement through it still requires opening it.
export function workWalk(a, env, actions, changed) {
  const { physics, inside, targets } = actions;
  const player = startPlayer(a, { ...env, ...physics, traverse: undefined });
  const doors = targets.filter((q) => q.type === "door" && !q.f);
  const opened = new Set();
  let steps,
    last,
    delay = 0,
    stuck = 0,
    failures = 0;
  function free(x, z) {
    const ground = player.surface(x, z);
    return (
      !ground.water &&
      Math.abs(ground.base - a.base) < 0.55 &&
      !env.objects.some(
        (p) =>
          p.type !== "bridge" &&
          p.type !== "lily" &&
          Math.abs(x - p.x) < 0.29 + p.w / 2 &&
          Math.abs(z - p.z) < 0.29 + p.d / 2 &&
          p.fitting !== "door" &&
          !physics.canWalkObject(p, x, z),
      ) &&
      env.m.b.every((b) =>
        physics.canWalkBuilding(b, x, z, 0.32, 0, false, true),
      )
    );
  }
  return (dt, others, goal, blocked) => {
    const move = (x = 0, z = 0) => player.step(dt, x, -z, 0, false, others);
    for (const d of opened)
      if (
        distance(d, a) > 1.35 &&
        !others.some((p) => p.ready && p.npc && distance(p, d) < 0.92)
      ) {
        opened.delete(d);
        if (env.m.switches?.[d.id]) {
          env.m.switches[d.id] = false;
          changed();
        }
      }
    if (!goal) {
      steps = last = null;
      return null;
    }
    const r = goal.range ?? 1.2;
    const arrived = (p) =>
      distance(p, goal) <= r - 0.04 &&
      (goal.parent ?? null) === (inside(p.x, p.z) ?? null);
    if (arrived(a)) {
      steps = null;
      failures = stuck = 0;
      const frame = move();
      a.heading = Math.atan2(goal.x - a.x, goal.z - a.z);
      frame.working = goal;
      return frame;
    }
    delay -= dt;
    if (!last || last.action !== goal.action || distance(last, goal) > 0.65) {
      last = { ...goal };
      steps = null;
      delay = stuck = failures = 0;
    }
    if (!steps && delay <= 0) {
      steps = path(a, goal, free, arrived, 700);
      delay = 0.65;
      if (!steps) failures++;
    }
    if (failures >= 3) {
      blocked(a.home.id, goal);
      failures = 0;
      return move();
    }
    if (!steps) return move();
    while (steps.length && distance(a, steps.at(-1)) < 0.17) steps.pop();
    const p = steps.at(-1) ?? goal,
      d = distance(a, p);
    for (const door of doors) {
      if (
        distance(door, a) < 1.08 &&
        distance(door, p) < distance(door, a) &&
        !env.m.switches?.[door.id]
      ) {
        (env.m.switches ??= {})[door.id] = true;
        opened.add(door);
        changed();
      }
    }
    const speed = Math.min(0.68, d * 3) / Math.max(0.01, d);
    const frame = move((p.x - a.x) * speed, (p.z - a.z) * speed);
    stuck = distance(a, p) >= d - 0.001 ? stuck + dt : 0;
    if (stuck > 0.85) {
      steps = null;
      failures++;
      stuck = 0;
    }
    return frame;
  };
}
