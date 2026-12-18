import { slots, moveSlot, createQuickbar } from "./quickbar.js";
import { land, bodyHealth } from "./health.js";
import { createCharacterSheet } from "./characterSheet.js";
import { createColonyUI } from "./colonyUI.js";
import { createFields } from "./fields.js";
import {
  armorKeys,
  initColony,
  tickColony,
  manualJob,
  initPerson,
  moveItem,
  equip,
  advanceChop,
  dropItem,
} from "./colonySim.js";
import { elevation } from "./terrainEdit.js";
import { waterCell } from "./waterBrush.js";
const trees = new Set(["pine", "tree", "fir", "maple"]);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function colonyManager(api) {
  const {
    canvas,
    world,
    uid,
    view,
    render,
    draw,
    project,
    icon,
    save,
    state,
    storageKey,
    ground,
    pick,
  } = api;
  const syncFields = createFields(world);
  let tool = null,
    stroke = null,
    lastMap,
    notice = "",
    until = 0,
    dirty = false,
    lastSave = 0,
    prev = 0,
    elapsed = 0,
    active = false;
  const skips = new Map();
  const ctx = {
    onFell: api.onFell,
    positions: new Map(),
    goals: new Map(),
    beds: [],
    chairs: [],
    controlled: null,
    changed() {
      dirty = true;
    },
    blocked(id, action, at) {
      return (
        (skips.get(id + action + Math.round(at.x) + "," + Math.round(at.z)) ??
          0) > performance.now()
      );
    },
  };
  function blocked(id, g) {
    skips.set(
      id + g.action + Math.round(g.x) + "," + Math.round(g.z),
      performance.now() + 12000,
    );
  }
  function notify(s) {
    notice = s;
    until = performance.now() + 3200;
    api.msg(s);
  }
  function persist() {
    const { m } = view();
    try {
      localStorage.setItem(storageKey, JSON.stringify(m));
      lastSave = performance.now();
    } catch {
      lastSave = performance.now();
      notify("Storage full Â· export your map");
    }
  }
  function context() {
    const { m, pilot, wildlife } = view();
    ctx.controlled = pilot?.id ?? null;
    ctx.positions = new Map(wildlife.positions().map((q) => [q.id, q]));
    if (pilot)
      ctx.positions.set(pilot.id, {
        x: pilot.actor.x,
        z: pilot.actor.z,
        f: pilot.floor,
        inside: pilot.inside,
      });
  }
  function furnishings() {
    const { m } = view();
    if (!m.colony?.enabled) return;
    const targets = api
      .actions()
      .targets.filter((q) => !q.f)
      .map(({ id, x, z, parent, type }) => ({ id, x, z, parent, type }));
    ctx.beds = targets.filter((q) => q.type === "bed");
    ctx.chairs = targets.filter((q) =>
      ["chair", "bench", "sofa"].includes(q.type),
    );
  }
  function marks() {
    const { m, plan } = view(),
      c = m.colony;
    if (plan || !c?.enabled) return syncFields(m, []);
    const list = [];
    const add = (type, id, p, growth = 0) => {
      if (p)
        list.push({
          id,
          x: p.x,
          z: p.z,
          y: elevation(m, p.x, p.z),
          type,
          growth,
        });
    };
    add("stockpile", "store", c.store);
    for (const p of c.plots) add("crop", p.id, p, p.growth);
    for (const id of c.chop)
      add(
        "chop",
        id,
        m.p.find((p) => p.id === id),
      );
    for (const id of c.hunt)
      add(
        "hunt",
        id,
        ctx.positions.get(id) ?? m.creatures?.find((p) => p.id === id),
      );
    syncFields(m, list);
  }
  let sheetOwner;
  const sheet = createCharacterSheet(dispatch);
  const bar = createQuickbar((index) => chooseSlot(index));
  document
    .getElementById("characterSheet")
    .addEventListener("close", updateBar);
  function selectedPerson() {
    const { m, pilot } = view();
    const id = pilot?.id ?? api.selected();
    if (!id) return;
    const n = m.npcs?.find((v) => v.id === id);
    if (n) initPerson(m, n);
    return n;
  }
  function updateBar() {
    const n = selectedPerson();
    if (n) slots(n.sim);
    bar(sheet.isOpen() ? null : n);
  }
  function chooseSlot(index, cycle = false) {
    const n = selectedPerson();
    if (!n) return false;
    const s = n.sim,
      key = slots(s)[index];
    if (!key) return true;
    if (armorKeys.includes(key)) {
      if (!cycle) equip(s, key);
    } else if (["axe", "bow", "hoe"].includes(key)) {
      if (!cycle || s.equipment !== key) equip(s, key);
    } else {
      if (s.equipment) equip(s, s.equipment);
      if (!cycle && s.quickIndex === index && ["meat", "grain"].includes(key)) {
        dispatch("eat", key, n.id);
        return true;
      }
      s.quickIndex = index;
    }
    refresh();
    persist();
    return true;
  }
  function cycleSlot(delta) {
    const n = selectedPerson();
    if (!n || sheet.isOpen() || !delta) return false;
    const s = n.sim,
      row = slots(s).slice(0, 5);
    let i = s.equipment ? row.indexOf(s.equipment) : s.quickIndex;
    if (!(i >= 0 && i < 5)) i = delta > 0 ? -1 : 0;
    for (let k = 0; k < 5; k++) {
      i = (i + Math.sign(delta) + 5) % 5;
      if (row[i] && !armorKeys.includes(row[i])) return chooseSlot(i, true);
    }
    return true;
  }
  function refresh() {
    const { m, pilot } = view();
    const n = pilot && m.npcs?.find((n) => n.id === pilot.id);
    if (n) initPerson(m, n);
    updateBar();
    if (sheet.isOpen()) {
      if (!m.npcs?.includes(sheetOwner)) sheet.close();
      else
        sheet.update(
          sheetOwner,
          m.colony,
          performance.now() < until ? notice : "",
          m.npcs,
        );
    }
    ui(m, {
      controlled: pilot?.id ?? null,
      tool,
      notice: performance.now() < until ? notice : "",
    });
  }
  function start() {
    const { m, cx, cz } = view(),
      newGame = !m.colony;
    const before = state();
    m.npcs ??= [];
    const c = newGame ? (m.colony = { store: { x: 0, z: 0 } }) : initColony(m);
    c.enabled = true;
    c.speed ||= 1;
    const terrain = api.habitat();
    const open = (offset = 0) => {
      for (let i = 0; i < 1400; i++) {
        const a = i * 2.39996,
          r = offset + Math.sqrt(i) * 0.74;
        const p = waterCell({
          x: cx + Math.cos(a) * r,
          z: cz + Math.sin(a) * r,
        });
        if (
          terrain.clear(p.x, p.z, 0.39) &&
          distance(c.store, p) > 1 &&
          !m.npcs.some((n) => distance(n, p) < 1.45) &&
          !(m.creatures || []).some((n) => distance(n, p) < 1.35)
        )
          return p;
      }
    };
    if (newGame) {
      const site = open();
      if (!site) {
        delete m.colony;

        notify("Pan to open, level ground to start a colony");
        return;
      }
      c.store = site;
    }
    if (newGame) {
      while (m.npcs.length < 5) {
        const p = open(2);
        if (!p) break;
        m.npcs.push({ type: "villager", id: uid(), ...p });
      }
      m.creatures ??= [];
      const count = Math.min(
        3,
        24 -
          m.creatures.length +
          m.creatures.filter((v) => v.type === "hare").length,
      );
      for (
        let i = m.creatures.filter((v) => v.type === "hare").length;
        i < count;
        i++
      ) {
        const p = open(6);
        if (p) m.creatures.push({ id: uid(), type: "hare", ...p });
      }
    }
    initColony(m);
    save(before, false);
    furnishings();
    marks();
    refresh();
  }
  function inventory(id) {
    const { m } = view();
    const n = m.npcs?.find((n) => n.id === id);
    if (!n) return false;
    for (const member of m.npcs) bodyHealth(initPerson(m, member));
    api.beforeSheet();
    sheetOwner = n;
    until = 0;
    sheet.show(n);
    refresh();
    return true;
  }
  function dispatch(action, value, id) {
    const { m, pilot } = view(),
      c = m.colony;
    if (action === "start") return start();
    if (action === "pack") return inventory(id);
    if (
      !c?.enabled &&
      !["equip", "eat", "schedule", "priority", "drop", "moveSlot"].includes(
        action,
      )
    )
      return;
    const n = m.npcs.find((v) => v.id === id),
      s = n?.sim;
    if (action === "stop") {
      c.enabled = false;
      tool = null;
      ctx.goals.clear();
      api.reset();
      marks();
      render();
    }
    if (action === "speed") c.speed = value;
    if (action === "tool") {
      tool = value;
      if (tool) api.reset();
    }
    if (action === "control" && n) {
      tool = null;
      if (pilot) api.leave();
      api.enter(id);
    }
    if (action === "resume" && n) {
      const before = state();
      delete n.sim.position;
      delete n.stay;
      if (n.rest) {
        n.x = n.rest.x;
        n.z = n.rest.z;
        delete n.rest;
      }
      save(before, false);
    }
    if (sheet.isOpen()) until = 0;
    if (action === "moveSlot" && s) {
      if (value.stow && (s.equipment === value.key || s.armor?.[value.key]))
        equip(s, value.key);
      if (value.index >= 0) moveSlot(s, value.key, value.index);
    }
    if (action === "drop" && s) {
      context();
      if (dropItem(m, n, ctx, value, uid(), api.clearDrop)) {
        render();
        notify("Dropped " + value.key + " nearby");
      } else notify("Move to open ground to drop an item");
    }
    if (
      action === "schedule" &&
      s &&
      Number.isInteger(value.hour) &&
      value.hour >= 0 &&
      value.hour < 24 &&
      ["any", "work", "free", "sleep"].includes(value.mode)
    ) {
      s.schedule[value.hour] = value.mode;
    }
    if (action === "priority" && s) s.priority[value.job] = value.level;
    if (action === "equip" && s && !equip(s, value))
      notify("Item missing from pack");
    if (action === "eat" && s) {
      const k = ["meat", "grain"].includes(value)
        ? s.inventory[value]
          ? value
          : null
        : s.inventory.meat
          ? "meat"
          : s.inventory.grain
            ? "grain"
            : null;
      if (!k) notify("No food in this pack");
      else if (s.hunger >= 100) notify("Already full");
      else {
        s.inventory[k]--;
        s.hunger = Math.min(100, s.hunger + 45);
      }
    }
    if (["deposit", "take", "storeItem"].includes(action) && s) {
      context();
      const p = ctx.positions.get(id) ?? n;
      if (distance(p, c.store) > 1.5 || p.f)
        notify("Move closer to the stockpile");
      else if (action === "take") {
        if (!moveItem(c.stock, s.inventory, value)) notify("Out of stock");
      } else if (action === "storeItem") {
        if (!moveItem(s.inventory, c.stock, value))
          notify("Item missing from pack");
      } else
        for (const k of ["wood", "grain", "meat"]) {
          c.stock[k] += s.inventory[k];
          s.inventory[k] = 0;
        }
    }
    persist();
    refresh();
    marks();
  }
  const ui = createColonyUI(api.mount, dispatch, icon);
  function order(e) {
    const { m } = view(),
      c = m.colony;
    const p = waterCell(ground(e)),
      at = (o) => o.x === p.x && o.z === p.z;
    let hit = tool === "farm" || tool === "store" ? null : pick(e);
    if (tool === "hunt" || tool === "cancel") {
      let best = 32;
      for (const h of m.creatures ?? [])
        if (h.type === "hare") {
          const a = ctx.positions.get(h.id) ?? h,
            q = project(a.x, a.y ?? 0, a.z);
          const d = Math.hypot(e.clientX - q.x, e.clientY - q.y);
          if (d < best) {
            hit = h;
            best = d;
          }
        }
    }
    const key = hit?.id ?? p.x + ":" + p.z;
    if (stroke.last === key) return;
    stroke.last = key;
    if (tool === "cancel") {
      c.plots = c.plots.filter((t) => !at(t));
      for (const k of ["hunt", "chop"])
        c[k] = c[k].filter((id) => id !== hit?.id);
    } else if (tool === "chop" || tool === "hunt") {
      if (tool === "hunt" ? hit?.type !== "hare" : !trees.has(hit?.type))
        return;
      if (!c[tool].includes(hit.id)) c[tool].push(hit.id);
    } else {
      if (
        !api.habitat().clear(p.x, p.z, 0.36) ||
        c.plots.some(at) ||
        at(c.store)
      )
        return;
      if (tool === "farm") c.plots.push({ ...p, id: uid(), growth: 0 });
      if (tool === "store") c.store = p;
    }
    stroke.ok = true;
    marks();
    draw();
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!tool || view().pilot || !view().m.colony?.enabled) return;
      if (e.button === 2) {
        tool = null;
        refresh();
        e.stopImmediatePropagation();
        return;
      }
      if (e.button !== 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      stroke = { before: state() };
      canvas.setPointerCapture(e.pointerId);
      order(e);
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (stroke) {
        e.stopImmediatePropagation();
        order(e);
      }
    },
    true,
  );
  const finish = (e) => {
    if (!stroke) return;
    e.stopImmediatePropagation();
    const s = stroke;
    stroke = null;
    if (s.ok) save(s.before, false);
    else
      notify(
        tool === "hunt"
          ? "Click a rabbit"
          : tool === "chop"
            ? "Click a tree"
            : "Choose clear land",
      );
    refresh();
  };
  for (const event of ["pointerup", "pointercancel"])
    canvas.addEventListener(event, finish, true);
  canvas.addEventListener(
    "dblclick",
    (e) => {
      if (tool) e.stopImmediatePropagation();
    },
    true,
  );
  function keyboard(e) {
    const { m, pilot } = view();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (e.code === "Escape" && tool) {
      tool = null;
      refresh();
      return true;
    }
    if (e.code === "Tab" && !e.shiftKey) {
      const id = pilot?.id ?? api.selected();
      if (id == null || !inventory(id)) return false;
      e.preventDefault();
      return true;
    }
    if (e.code === "KeyI") {
      return inventory(
        pilot?.id ??
          api.selected() ??
          (m.colony?.enabled ? m.npcs[0]?.id : null),
      );
    }
    if (/^Digit[1-5]$/.test(e.code) && !e.shiftKey)
      return chooseSlot(Number(e.code.slice(-1)) - 1);
    return false;
  }
  function manual(execute = false) {
    const { m, pilot } = view();
    if (
      !pilot ||
      pilot.actions.nav.floor ||
      pilot.actions.nav.route ||
      pilot.actions.nav.seat
    )
      return;
    const n = m.npcs.find((n) => n.id === pilot.id);
    if (!n?.sim) return;
    ctx.controlled = n.id;
    ctx.positions.set(n.id, {
      x: pilot.actor.x,
      z: pilot.actor.z,
      inside: pilot.inside,
    });
    if (ctx.chopping?.id === pilot.id) return "Chopping";
    const result = manualJob(m, n, ctx, execute);
    if (result && execute) {
      if (dirty) {
        dirty = false;
        view().wildlife.invalidateRoutes();
        render();
      }
      pilot.chopping = !!ctx.chopping;
      pilot.swing = 0.001;
      persist();
      marks();
      refresh();
    }
    return result;
  }
  function tick() {
    const { m, pilot, plan, busy, wildlife } = view();
    const now = performance.now(),
      dt = Math.min(0.25, (now - prev) / 1000);
    prev = now;
    if (!wildlife || document.hidden || busy || stroke) return;
    if (m !== lastMap) {
      if (lastMap) ctx.chopping = null;
      lastMap = m;
      tool = null;
      skips.clear();
      ctx.goals.clear();
      if (m.colony?.enabled) {
        initColony(m);
        furnishings();
      }
      marks();
      refresh();
    }
    if (ctx.chopping) {
      context();
      if (pilot?.actions.nav.route || pilot?.actions.nav.seat)
        ctx.chopping = null;
      const swinging = advanceChop(m, ctx, dt);
      if (pilot) {
        pilot.chopping = swinging;
        if (swinging && !pilot.swing) pilot.swing = 0.001;
      }
      if (dirty && !m.colony?.enabled) {
        dirty = false;
        wildlife.invalidateRoutes();
        render();
        persist();
        refresh();
      }
    }
    if (!m.colony?.enabled) {
      if (active) refresh();
      active = false;
      return;
    }
    active = true;
    context();
    if (m.npcs.some((n) => !n.sim)) initColony(m);
    for (const n of m.npcs) {
      const p = ctx.positions.get(n.id);
      if (p && !n.stay && p.f === 0 && n.id !== ctx.controlled)
        n.sim.position = { x: p.x, z: p.z };
    }
    if (!plan && m.colony.speed) {
      const t = dt * Math.min(3, Math.max(0, m.colony.speed));
      for (let i = 0; i < Math.ceil(t / 0.1); i++)
        tickColony(m, t / Math.ceil(t / 0.1), ctx);
      elapsed += t;
    }
    if (dirty) {
      dirty = false;
      wildlife.invalidateRoutes();
      render();
      persist();
    }
    marks();
    refresh();
    if (
      !document.getElementById("weatherMotion")?.checked &&
      !pilot &&
      m.colony.speed
    )
      draw();
    if (now - lastSave > 3500) persist();
  }
  setInterval(tick, 125);
  window.addEventListener("pagehide", () => {
    if (view().m.colony?.enabled && (!view().busy || sheet.isOpen())) persist();
  });
  return {
    inventory,
    updateBar,
    cycleSlot,
    landing(impact) {
      const n = selectedPerson();
      if (n && land(n.sim, impact)) {
        persist();
        refresh();
      }
    },
    get sheetOpen() {
      return sheet.isOpen();
    },
    closeSheet() {
      sheet.close();
    },
    keyboard,
    manual,
    furnishings,
    ctx,
    blocked,
    refresh,
    get elapsed() {
      const { m, plan, busy } = view();
      if (
        !prev ||
        !m.colony?.enabled ||
        plan ||
        busy ||
        stroke ||
        document.hidden
      )
        return elapsed;
      // Interpolate movement between the coarser colony decisions.
      return (
        elapsed +
        Math.max(0, Math.min(0.125, (performance.now() - prev) / 1000)) *
          Math.min(3, m.colony.speed)
      );
    },
    get tool() {
      return tool;
    },
  };
}
