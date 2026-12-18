const names = [
  "Rowan",
  "Mira",
  "Aster",
  "Bryn",
  "Fenn",
  "Iris",
  "Lark",
  "Oren",
  "Pip",
  "Reed",
  "Sage",
  "Wren",
];
const supplies = (grain = 0) => ({ wood: 0, grain, meat: 0 });
const tools = { chop: "axe", farm: "hoe", hunt: "bow" };
const skills = ["chop", "farm", "hunt", "haul"];
const work = {
  chop: ["Chop tree", "Chopping", 3.2],
  hunt: ["Hunt hare", "Hunting", 1.6],
  plant: ["Plant grain", "Planting", 2],
  harvest: ["Harvest grain", "Harvesting", 2],
  haul: ["Deposit supplies", "Hauling", 0.7],
  eat: ["Eat meal", "Eating", 1.4],
  rest: ["Rest", "Resting", 9],
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const food = (bag) => bag.grain || bag.meat;

export function initColony(m) {
  const c = (m.colony ??= {});
  c.minutes ??= 480;
  c.speed ??= 1;
  c.stock ??= supplies(8);
  c.store ??= { x: 0, z: 0 };
  c.plots ??= [];
  c.chop ??= [];
  c.hunt ??= [];
  for (const [i, n] of (m.npcs ?? []).entries()) {
    if (n.sim) continue;
    const specialty = skills[i % 3];
    n.sim = {
      name:
        names.find(
          (name) => !m.npcs.some((other) => other.sim?.name === name),
        ) ?? "Villager",
      hunger: 85,
      energy: 90,
      skills: { chop: 1, farm: 1, hunt: 1, haul: 1, [specialty]: 3 },
      priority: { chop: 3, farm: 3, hunt: 3, haul: 1, [specialty]: 2 },
      inventory: supplies(),
      equipment: tools[specialty],
      task: "Idle",
      job: null,
    };
  }
  return c;
}

function targets(m, ctx, manual) {
  const c = m.colony,
    list = [];
  if (manual || c.chop.length) {
    for (const p of m.p ?? [])
      if (
        (p.type === "tree" || p.type === "pine") &&
        (manual || c.chop.includes(p.id))
      )
        list.push({ action: "chop", skill: "chop", at: p, id: p.id });
  }
  for (const h of m.creatures ?? [])
    if (h.type === "hare" && (manual || c.hunt.includes(h.id)))
      list.push({
        action: "hunt",
        skill: "hunt",
        at: ctx.positions.get(h.id) ?? h,
        id: h.id,
      });
  for (const p of c.plots)
    if (!p.growth || p.growth >= 1)
      list.push({
        action: p.growth ? "harvest" : "plant",
        skill: "farm",
        at: p,
        id: p.id,
      });
  return list;
}

// Keep existing assignments on ties. A new higher priority can interrupt them.
function choose(c, n, ctx, list, reserved, manual) {
  const s = n.sim,
    bag = s.inventory,
    pos = ctx.positions.get(n.id) ?? n;
  let best,
    score = Infinity;
  function offer(t, priority) {
    if (!manual && priority === 0) return;
    const { action, id, at } = t;
    if (!manual && at !== pos && ctx.blocked?.(n.id, action, at)) return;
    const key = id == null ? null : (t.skill ?? "seat") + ":" + id;
    if (key && reserved.has(key)) return;
    const d = distance(pos, at),
      range = action === "hunt" ? 3.5 : 1.45;
    const near =
      d <= range &&
      (at === pos || (!pos.f && (at.parent ?? null) === (pos.inside ?? null)));
    if (manual && !near) return;
    const same = s.job?.action === action && s.job.id === (id ?? null);
    const rank = manual ? d : priority * 1000 + (same ? -1 : d);
    if (rank >= score) return;
    score = rank;
    best = { ...t, manual, range, key, near, same };
  }
  const load = bag.wood + bag.grain + bag.meat;
  if (manual && load) offer({ action: "haul", skill: "haul", at: c.store }, 1);
  if (s.hunger < (manual ? 80 : 30)) {
    if (food(bag)) {
      if (!manual)
        for (const at of ctx.chairs ?? [])
          offer({ action: "eat", at, id: at.id, carried: true }, -3);
      if (!best) offer({ action: "eat", at: pos, carried: true }, -3);
    } else if (food(c.stock)) offer({ action: "eat", at: c.store }, -3);
    if (best && !manual) return best;
  }
  if (s.energy < (manual ? 95 : 22)) {
    for (const at of ctx.beds ?? [])
      offer({ action: "rest", id: at.id, at }, -2);
    if (!manual) {
      if (!best) offer({ action: "rest", at: pos }, -2);
      return best;
    }
  }
  if (!manual && load)
    offer({ action: "haul", skill: "haul", at: c.store }, s.priority.haul);
  if (manual || load < 10) for (const t of list) offer(t, s.priority[t.skill]);
  return best;
}

function finish(m, s, t, ctx) {
  const c = m.colony,
    bag = s.inventory;
  let rebuild = false;
  switch (t.action) {
    case "chop":
      m.p = m.p.filter((p) => p.id !== t.id);
      c.chop = c.chop.filter((id) => id !== t.id);
      bag.wood += 4;
      rebuild = true;
      break;
    case "hunt":
      m.creatures = m.creatures.filter((h) => h.id !== t.id);
      c.hunt = c.hunt.filter((id) => id !== t.id);
      bag.meat += 3;
      rebuild = true;
      break;
    case "plant":
      t.at.growth = 0.001;
      break;
    case "harvest":
      t.at.growth = 0;
      bag.grain += 5;
      break;
    case "haul":
      for (const k of ["wood", "grain", "meat"]) {
        c.stock[k] += bag[k];
        bag[k] = 0;
      }
      break;
    case "eat": {
      const source = t.carried ? bag : c.stock;
      const item = source.grain ? "grain" : "meat";
      source[item]--;
      if (!t.carried && !t.manual && ctx.chairs?.length) {
        bag[item]++;
        break;
      }
      s.hunger = Math.min(100, s.hunger + 65);
      break;
    }
    case "rest":
      s.energy = 100;
      break;
  }
  if (t.skill) s.skills[t.skill] = Math.min(20, s.skills[t.skill] + 1);
  s.job = null;
  s.task = "Idle";
  if (rebuild) ctx.changed();
}

export function tickColony(m, dt, ctx) {
  const c = initColony(m);
  ctx.goals.clear();
  if (!(dt > 0)) return;
  c.minutes += 4 * dt;
  for (const p of c.plots)
    if (p.growth > 0) p.growth = Math.min(1, p.growth + dt / 45);
  const list = targets(m, ctx, false),
    reserved = new Set();
  const people = [...(m.npcs ?? [])].sort(
    (a, b) => Number(!!b.sim.job) - Number(!!a.sim.job),
  );
  for (const n of people) {
    const s = n.sim;
    s.hunger = Math.max(0, s.hunger - dt * 0.48);
    s.energy = Math.max(0, s.energy - dt * 0.35);
    const controlled = n.id === ctx.controlled;
    const t =
      !controlled && !n.stay && choose(c, n, ctx, list, reserved, false);
    if (!t) {
      s.task = controlled ? "Controlled" : n.stay ? "Staying" : "Idle";
      s.job = null;
      continue;
    }
    if (t.key) reserved.add(t.key);
    const { action, at, range, skill } = t;
    if (!t.same) s.job = { action, id: t.id ?? null, progress: 0 };
    s.task = work[action][1];
    ctx.goals.set(n.id, { x: at.x, z: at.z, parent: at.parent, range, action });
    if (!t.near) continue;
    const rate = skill
      ? (1 + s.skills[skill] * 0.04) *
        (s.equipment && tools[skill] === s.equipment ? 1.6 : 1)
      : 1;
    s.job.progress += (dt * rate) / work[action][2];
    if (s.job.progress >= 1) {
      ctx.goals.delete(n.id);
      finish(m, s, t, ctx);
    }
  }
}

export function manualJob(m, n, ctx, execute = false) {
  if (!n?.sim) return null;
  const t = choose(m.colony, n, ctx, targets(m, ctx, true), new Set(), true);
  if (!t) return null;
  if (execute) finish(m, n.sim, t, ctx);
  return work[t.action][0];
}
