import { bodyHealth, recover } from "./health.js";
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
const gear = Object.values(tools);
export const armorKeys = ["helmet", "chest", "legs", "boots", "gloves"];
const items = [...gear, ...armorKeys, "wood", "grain", "meat"];

export function dropItem(m, n, ctx, { key, held }, id, clear) {
  const s = n?.sim;
  if (
    !s ||
    !items.includes(key) ||
    id == null ||
    m.drops?.some((d) => d.id === id)
  )
    return false;
  const armor = armorKeys.includes(key);
  if (
    held
      ? !(armor
          ? s.armor?.[key] === true
          : gear.includes(key) && s.equipment === key)
      : !Number.isSafeInteger(s.inventory[key]) || s.inventory[key] < 1
  )
    return false;
  const pos = ctx.positions.get(n.id) ?? n;
  if (
    pos.inside ||
    pos.f ||
    pos.parent ||
    !Number.isFinite(pos.x) ||
    !Number.isFinite(pos.z)
  )
    return false;
  let spot;
  // Keep the pickup visible beside the villager. Use their tile only as a fallback.
  let nearest = Infinity;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const x = Math.floor(pos.x) + dx + 0.5;
      const z = Math.floor(pos.z) + dz + 0.5;
      const d = Math.hypot(x - pos.x, z - pos.z);
      const score = d < 0.65 ? d + 2 : d;
      if (
        d > 1.45 ||
        score >= nearest ||
        m.drops?.some((item) => item.x === x && item.z === z) ||
        !clear(x, z)
      )
        continue;
      nearest = score;
      spot = { id, key, x, z };
    }
  }
  if (!spot) return false;
  (m.drops ??= []).push(spot);
  if (held && armor) s.armor[key] = false;
  else if (held) {
    s.equipment = null;
    s.quickIndex = -1;
  } else s.inventory[key]--;
  return true;
}

export function moveItem(from, to, key) {
  if (
    !items.includes(key) ||
    (from && !(from[key] > 0)) ||
    !Number.isSafeInteger(to[key] + 1)
  )
    return false;
  if (from) from[key]--;
  to[key]++;
  return true;
}

export function equip(s, key) {
  if (armorKeys.includes(key)) {
    const worn = s.armor?.[key] === true;
    if (worn) {
      if (!moveItem(null, s.inventory, key)) return false;
    } else {
      if (!(s.inventory[key] > 0)) return false;
      s.inventory[key]--;
    }
    (s.armor ??= {})[key] = !worn;
    return true;
  }
  if (!gear.includes(key)) return false;
  const old = s.equipment;
  if (key !== old && !(s.inventory[key] > 0)) return false;
  if (old && !moveItem(null, s.inventory, old)) return false;
  s.equipment = key === old ? null : key;
  s.quickIndex = -1;
  if (s.equipment) s.inventory[key]--;
  return true;
}

function migrate(bag, initial = 0, armor = 0) {
  for (const k of gear)
    if (!Number.isSafeInteger(bag[k]) || bag[k] < 0) bag[k] = initial;
  for (const k of armorKeys)
    if (!Number.isSafeInteger(bag[k]) || bag[k] < 0) bag[k] = armor;
}

const skills = ["chop", "farm", "hunt", "haul"];
const work = {
  chop: ["Chop tree", "Chopping", 3.2],
  hunt: ["Hunt hare", "Hunting", 1.6],
  plant: ["Plant grain", "Planting", 2],
  harvest: ["Harvest grain", "Harvesting", 2],
  pickup: ["Pick up", "Picking up", 0.5],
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
  const newStock = c.stock == null;
  c.stock ??= supplies(8);
  c.store ??= { x: 0, z: 0 };
  c.plots ??= [];
  c.chop ??= [];
  c.hunt ??= [];
  migrate(c.stock, 1, newStock ? 1 : 0);
  for (const n of m.npcs ?? []) initPerson(m, n);
  return c;
}

export function initPerson(m, n) {
  if (!n.sim) {
    const i = m.npcs.indexOf(n);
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
      // A starting routine for new villagers only. Retain saved schedules.
      schedule: Array.from({ length: 24 }, (_, hour) =>
        hour < 6 || hour >= 22
          ? "sleep"
          : hour >= 18 && hour < 20
            ? "free"
            : (hour >= 9 && hour < 12) || (hour >= 14 && hour < 17)
              ? "work"
              : "any",
      ),
      inventory: supplies(),
      equipment: tools[specialty],
      task: "Idle",
      job: null,
    };
  }
  const s = n.sim;
  if (!s.health) bodyHealth(s);
  if (!Array.isArray(s.schedule) || s.schedule.length !== 24)
    s.schedule = Array(24).fill("any");
  migrate((s.inventory ??= supplies()));
  if (!s.armor || typeof s.armor !== "object" || Array.isArray(s.armor))
    s.armor = {};
  for (const key of armorKeys) s.armor[key] = s.armor[key] === true;
  if (!gear.includes(s.equipment)) s.equipment = null;
  return s;
}

function targets(m, ctx, manual, c = m.colony) {
  const list = [];
  for (const drop of m.drops ?? [])
    if (items.includes(drop.key))
      list.push({ action: "pickup", skill: "haul", at: drop, id: drop.id });
  if (manual || c.chop.length) {
    for (const p of m.p ?? [])
      if (
        ["tree", "pine", "fir", "maple"].includes(p.type) &&
        (manual || c.chop.includes(p.id))
      )
        list.push({ action: "chop", skill: "chop", at: p, id: p.id });
  }
  if (!c) return list;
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
    if (t.action === "chop" && s.equipment !== "axe" && !bag.axe) return;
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
    const pickup = action === "pickup";
    const needed =
      pickup && gear.includes(at.key) && s.equipment !== at.key && !bag[at.key];
    // Keep nearby items reachable even when standing on another manual target.
    const rank = manual
      ? d - (pickup ? 4 : 0)
      : priority * 1000 + (same ? -1 : d) - (needed ? 100 : 0);
    if (rank >= score) return;
    score = rank;
    best = { ...t, manual, range, key, near, same };
  }
  const load = bag.wood + bag.grain + bag.meat;
  if (!c) {
    for (const t of list) offer(t, s.priority[t.skill]);
    return best;
  }
  if (manual && c.store && load)
    offer({ action: "haul", skill: "haul", at: c.store }, 1);
  const routine = manual ? "any" : s.schedule[Math.floor(c.minutes / 60) % 24];
  const working = routine === "work";
  if (s.hunger < (manual ? 80 : working ? 15 : 30)) {
    if (food(bag)) {
      if (!manual)
        for (const at of ctx.chairs ?? [])
          offer({ action: "eat", at, id: at.id, carried: true }, -3);
      if (!best) offer({ action: "eat", at: pos, carried: true }, -3);
    } else if (food(c.stock)) offer({ action: "eat", at: c.store }, -3);
    if (best && !manual) return best;
  }
  if (routine === "sleep" || s.energy < (manual ? 95 : working ? 10 : 22)) {
    for (const at of ctx.beds ?? [])
      offer({ action: "rest", id: at.id, at }, -2);
    if (!manual) {
      if (!best) offer({ action: "rest", at: pos }, -2);
      return best;
    }
  }
  if (routine === "free") return;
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
    case "pickup": {
      const index = m.drops.indexOf(t.at);
      if (index < 0 || !moveItem(null, bag, t.at.key)) return;
      m.drops.splice(index, 1);
      rebuild = true;
      break;
    }
    case "chop":
      ctx.onFell?.(t.at);
      m.p = m.p.filter((p) => p.id !== t.id);
      if (c) c.chop = c.chop.filter((id) => id !== t.id);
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
      recover(s);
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
    if (t.action === "chop" && s.equipment !== "axe" && !equip(s, "axe"))
      continue;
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
  const c = m.colony?.enabled === false ? null : m.colony;
  const t = choose(c, n, ctx, targets(m, ctx, true, c), new Set(), true);
  if (!t) return null;
  if (execute) {
    if (t.action === "chop") {
      if (n.sim.equipment !== "axe" && !equip(n.sim, "axe")) return null;
      ctx.chopping = { id: n.id, tree: t.id, remaining: work.chop[2] / 1.6 };
    } else finish(m, n.sim, t, ctx);
  }
  return t.action === "pickup" ? "Pick up " + t.at.key : work[t.action][0];
}

export function advanceChop(m, ctx, dt) {
  const job = ctx.chopping;
  if (!job) return false;
  const n = m.npcs.find((n) => n.id === job.id);
  const tree = m.p?.find((p) => p.id === job.tree);
  const pos = ctx.positions.get(job.id);
  if (
    ctx.controlled === job.id &&
    n?.sim?.equipment === "axe" &&
    tree &&
    pos &&
    !pos.f &&
    !pos.inside &&
    distance(pos, tree) <= 1.45
  ) {
    job.remaining -= dt;
    if (job.remaining > 0) return true;
    finish(
      m,
      n.sim,
      { action: "chop", skill: "chop", at: tree, id: tree.id },
      ctx,
    );
  }
  ctx.chopping = null;
  return false;
}
