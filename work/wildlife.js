import { interactions } from "./interact.js";
import { workWalk } from "./workWalk.js";
import { createRoamer } from "./roam.js";
import { pivots as human } from "./villagerRig.js";
import { startPlayer } from "./player.js";
import {
  villagerPose,
  controlledPose,
  ladderPose,
  seatedPose,
} from "./villager.js";
import * as T from "three";
import { pivots } from "./wildlifeRig.js";
import { parts } from "./shape.js";
import { toLocal } from "./diagonal.js";
import { elevation } from "./terrainEdit.js";
import { footprintSize } from "./propBrush.js";
import { animalShadows } from "./climate.js";

const tau = Math.PI * 2,
  { sin, cos } = Math;
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const mix = T.MathUtils.lerp;
const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a));
const pulse = (a, b, c, t) => smooth(a, b, t) * (1 - smooth(b, c, t));

// Keep original Sculta rest matrices. Only the animation pivots move.
function puppet(kind, parts, batch) {
  const root = new T.Group(),
    joints = {},
    rest =
      kind === "villager"
        ? human.villager
        : pivots[kind === "hawk" ? "bird" : kind];
  for (const [key, point] of Object.entries(rest)) {
    const parent =
      key === "axe"
        ? "armR"
        : key.startsWith("tip")
          ? "wing" + key.at(-1)
          : key.startsWith("ear")
            ? "head"
            : (kind === "hare" && /fore|hind/.test(key)) ||
                key.startsWith("leg") ||
                key === "body"
              ? null
              : "body";
    const joint = (joints[key] = new T.Group());
    if (key === "axe") joint.visible = false;
    joint.position.fromArray(point);
    if (parent) joint.position.sub(new T.Vector3().fromArray(rest[parent]));
    (parent ? joints[parent] : root).add(joint);
  }
  const meshes = parts
    .filter((p) => p.kind === kind)
    .map(({ id, node, key, color, armor, tool }) => {
      const instance = batch.addInstance(id);
      batch.setColorAt(instance, color);
      const matrix =
        key === "axe"
          ? node.matrix
          : new T.Matrix4()
              .makeTranslation(...rest[key].map((x) => -x))
              .multiply(node.matrix);
      return { instance, matrix, joint: joints[key], armor, tool };
    });
  const tmp = new T.Matrix4();
  let visible = true;
  return {
    root,
    j: joints,
    show(value) {
      if (visible === value) return;
      visible = value;
      for (const p of meshes) batch.setVisibleAt(p.instance, value);
    },
    dispose() {
      for (const p of meshes) batch.deleteInstance(p.instance);
    },
    pose(equipped, carried) {
      // The chopping action animates its own axe. Restore the neutral grip for carrying.
      if (joints.axe && !joints.axe.visible) joints.axe.rotation.set(0, 0, 0);
      root.updateMatrixWorld();
      for (const p of meshes) {
        if (p.armor || p.joint === joints.axe) {
          const enabled = p.armor
            ? !!equipped?.[p.armor]
            : p.tool
              ? !p.joint.visible && carried === p.tool
              : p.joint.visible;
          batch.setVisibleAt(p.instance, visible && enabled);
          if (!enabled) continue;
        }
        batch.setMatrixAt(
          p.instance,
          tmp.multiplyMatrices(p.joint.matrixWorld, p.matrix),
        );
      }
    },
  };
}

export function habitat(m) {
  const water = new Set(
    (m.water || []).map((t) => Math.floor(t.x) + "," + Math.floor(t.z)),
  );
  const plots = m.b.map((b) => ({
    b,
    rects: Array.from({ length: b.floors }, (_, f) => parts(b, f)).flat(),
  }));
  const objects = m.p
    .filter((p) => !p.parent && p.type !== "path" && p.type !== "rug")
    .map((p) => {
      const [w, d] = footprintSize(p.type),
        width = p.spanX || w,
        depth = p.spanZ || d;
      return {
        id: p.id,
        fitting: p.fitting,
        type: p.type,
        x: p.x,
        z: p.z,
        w: p.r & 1 ? depth : width,
        d: p.r & 1 ? width : depth,
      };
    });
  function clear(x, z, r) {
    const y = elevation(m, x, z);
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++)
      for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++)
        if (water.has(i + "," + k) || elevation(m, i, k) !== y) return false;
    for (const { b, rects } of plots) {
      const q = toLocal(b, { x, z });
      if (
        rects.some(
          (t) =>
            Math.abs(q.x - t.x) < t.w / 2 + r + 0.38 &&
            Math.abs(q.z - t.z) < t.d / 2 + r + 0.38,
        )
      )
        return false;
    }
    return !objects.some(
      (p) =>
        Math.abs(p.x - x) < r + p.w * 0.5 && Math.abs(p.z - z) < r + p.d * 0.5,
    );
  }
  return {
    m,
    water,
    clear,
    plots,
    objects,
    paths: new Set(
      m.p
        .filter((p) => p.type === "path")
        .map((p) => Math.floor(p.x) + "," + Math.floor(p.z)),
    ),
  };
}
const limit = 24;
export function canSpawn(m, x, z, type) {
  const homes = m.npcs?.length
    ? [...m.npcs, ...(m.creatures || [])]
    : m.creatures || [];
  return (
    (type === "villager" ||
      type === "hare" ||
      type === "bird" ||
      type === "hawk") &&
    Number.isSafeInteger(x - 0.5) &&
    Number.isSafeInteger(z - 0.5) &&
    (type === "villager"
      ? (m.npcs?.length || 0) < 12
      : (m.creatures?.length || 0) < limit) &&
    !homes.some((p) => Math.hypot(p.x - x, p.z - z) < 1.3) &&
    habitat(m).clear(
      x,
      z,
      type === "villager" ? 0.39 : type !== "hare" ? 1.15 : 0.53,
    )
  );
}
function locate(env, x, z, r, other) {
  for (let i = 0; i < 4096; i++) {
    const radius = Math.sqrt(i) * 0.85,
      angle = i * 2.39996;
    const u = Math.floor(x + cos(angle) * radius) + 0.5,
      v = Math.floor(z + sin(angle) * radius) + 0.5;
    if (
      env.clear(u, v, r) &&
      !other.some((p) => p.ready && Math.hypot(p.x - u, p.z - v) < 2.1)
    )
      return [u, v];
  }
}
function settle(a, env, animals, x, z) {
  const r = a.npc ? 0.39 : a.bird ? 1.15 : 0.53;
  const target = env.clear(x, z, r) ? [x, z] : locate(env, x, z, r, animals);
  a.ready = !!target;
  if (!target) return;
  [a.x, a.z] = target;
  a.base = elevation(env.m, a.x, a.z);
  a.walk = null;
  a.homeX = a.x;
  a.homeZ = a.z;
  a.root.scale.setScalar(a.scale);
  a.flight = null;
  a.age = 0;
  a.pause = a.delay;
}

function harePose(a, t, dt, env, animals) {
  const { j, root } = a;
  a.age += dt;
  if (a.age >= a.pause && !a.flight) {
    const heading =
      Math.hypot(a.x - a.homeX, a.z - a.homeZ) > 1.5
        ? Math.atan2(a.homeX - a.x, a.homeZ - a.z)
        : a.heading + sin(a.seed + t * 1.83) * 1.35;
    for (let i = 0; i < 10; i++) {
      const angle = heading + (i % 2 ? -1 : 1) * i * 0.39;
      const length = 1.1 + 0.95 * (0.5 + 0.5 * cos(t * 1.31 + a.seed));
      const dx = sin(angle) * length,
        dz = cos(angle) * length;
      if (Math.hypot(a.x + dx - a.homeX, a.z + dz - a.homeZ) > 2.6) continue;
      let safe = true;
      for (let n = 1; n <= 10; n++) {
        const x = a.x + (n * dx) / 10,
          z = a.z + (n * dz) / 10;
        if (
          !env.clear(x, z, 0.53) ||
          animals.some(
            (b) => b !== a && b.ready && Math.hypot(b.x - x, b.z - z) < 1.3,
          )
        ) {
          safe = false;
          break;
        }
      }
      if (safe) {
        a.flight = {
          dx,
          dz,
          angle,
          turn: delta(a.heading, angle),
          count: length > 2.7 ? 3 : 2,
        };
        break;
      }
    }
    a.age = 0;
    a.pause = 2.3 + 1.6 * (1 + sin(t * 1.55 + a.seed));
  }
  const f = a.flight,
    u = t + a.seed;
  let h = 0,
    bend = 0,
    launch = 0,
    squash = 0;
  if (f) {
    const time = a.age,
      prep = 0.32 + Math.abs(f.turn) * 0.17;
    a.heading = f.angle - f.turn * (1 - smooth(0, prep, time));
    const strides = Math.max(0, (time - prep) / 0.46);
    const step = Math.min(f.count - 1, Math.floor(strides)),
      phase = Math.min(1, strides - step);
    const air = T.MathUtils.clamp((phase - 0.14) / 0.72, 0, 1);
    const travel = (step + air) / f.count;
    h = 4 * air * (1 - air) * (0.31 + 0.05 * cos(step));
    launch = sin(air * tau);
    bend = sin(air * Math.PI);
    squash = pulse(0, 0.12, 0.29, phase) + pulse(0.72, 0.88, 1, phase);

    f.startX ??= a.x;
    f.startZ ??= a.z;
    a.x = f.startX + travel * f.dx;
    a.z = f.startZ + travel * f.dz;
    if (strides >= f.count) {
      a.flight = null;
      a.age = 0;
    }
  }
  const graze = f
    ? 0
    : pulse(0.24, Math.min(0.89, a.pause * 0.55), a.pause - 0.1, a.age) *
      (0.85 + 0.15 * sin(u * 10));
  root.position.set(a.x, a.base + h, a.z);
  root.rotation.y = a.heading;
  j.body.position.y =
    0.26 - 0.053 * squash + 0.007 * sin(4.6 * u) - 0.018 * graze;
  j.body.rotation.x = -0.24 * launch + 0.12 * graze;
  j.head.rotation.set(
    0.49 * graze + 0.05 * sin(3 * u) - 0.12 * launch,
    0.35 * sin(u * 2.2) * (f ? 0 : 1),
    0.07 * sin(3 * u),
  );
  j.tail.rotation.x = 0.18 * sin(6 * u) + 0.35 * bend;
  for (const sign of [-1, 1]) {
    const k = sign === 1 ? "L" : "R";
    const twitch = pulse(0.05, 0.16, 0.43, (u + sign * 0.37) % 2.8);
    j["ear" + k].rotation.set(
      -0.46 * bend - 0.12 * graze - 0.19 * twitch,
      0.1 * sign,
      0.09 * sign + 0.065 * sin(u * 2 + sign) + sign * 0.26 * twitch,
    );
    j["hind" + k].rotation.x = 0.52 * launch - 0.22 * bend;
    j["fore" + k].rotation.x = 0.63 * launch + 0.26 * bend;
  }
}
function birdPose(a, t, dt, env) {
  a.age += dt;
  if (!a.flight && a.age > a.pause) {
    const r = a.radius;
    // The bird climbs over its clearing before crossing a roof. Sample the
    // full circuit once, so the altitude never snaps at a building boundary.
    let high = 4.8;
    for (const { b, rects } of env.plots) {
      const q = toLocal(b, { x: a.x + a.sign * r, z: a.z });
      for (const p of rects)
        if (Math.hypot(q.x - p.x, q.z - p.z) < r + Math.hypot(p.w, p.d) / 2 + 1)
          high = Math.max(
            high,
            b.floors * 3.15 +
              Math.max(4.4, b.d * 0.44 + 1.6) +
              Math.max(0, elevation(env.m, b.x, b.z)),
          );
    }
    a.flight = { duration: 5.5 + r * 0.95, high };
    a.age = 0;
  }
  const f = a.flight,
    { root, j } = a,
    u = t + a.seed;
  let height = 0.19 * a.scale,
    heading = a.heading,
    bank = 0,
    pitch = 0,
    open = 0,
    beat = 0,
    glide = 0,
    dx = 0,
    dz = 0;
  if (f) {
    const p = Math.min(1, a.age / f.duration);
    const edge = Math.min(p, 1 - p);
    const angle = tau * (p - (sin(tau * p) * 0.82) / tau);
    const climb = smooth(0.01, 0.24, edge);
    open = smooth(0.001, 0.052, edge);
    const fly = smooth(0.02, 0.16, edge);
    const r = a.radius;
    dx = a.sign * r * (1 - cos(angle));
    dz = r * sin(angle);
    heading = angle * a.sign;
    bank = -a.sign * 0.42 * fly * (0.77 + 0.23 * sin(3 * angle));
    pitch =
      -0.58 * pulse(0.005, 0.07, 0.23, p) +
      0.42 * pulse(0.77, 0.89, 0.965, p) -
      0.26 * pulse(0.94, 0.965, 0.998, p);
    glide = fly * pulse(0.08, 0.33, 0.89, (p * 3.1 + a.seed) % 1);
    beat = (1 - 0.94 * glide) * open;
    height +=
      climb *
        (f.high - a.base + 0.46 * sin(2 * angle) + 0.25 * sin(3 * angle)) +
      0.055 * beat * sin(15 * u);
    if (p >= 1) {
      a.age = 0;
      a.pause = 2.2 + 2 * (1 + cos(u));
      a.flight = null;
    }
  }
  root.position.set(a.x + dx, a.base + height, a.z + dz);
  root.rotation.set(pitch, heading, bank, "YXZ");
  const stroke = 15 * u + 0.8 * sin(3 * u);
  j.head.rotation.set(
    0.11 * sin(u * 3) + 0.4 * (1 - open) * pulse(0.1, 0.27, 0.56, u % 1.92),
    0.53 * sin(2 * u) * (1 - open),
    -bank * 0.58,
  );
  j.tail.rotation.x = 0.08 * sin(u * 4) + pitch * 0.47;
  for (const sign of [-1, 1]) {
    const side = sign > 0 ? "L" : "R";
    j["wing" + side].rotation.set(
      0.14 * beat * cos(stroke),
      sign * (1 - open) * 1.31,
      sign * (0.12 * open + 0.72 * beat * sin(stroke)),
      "YZX",
    );
    j["tip" + side].rotation.set(
      0,
      sign * (0.24 - 0.15 * open),
      sign * (0.38 * beat * sin(stroke - 0.92) - 0.17 * open),
    );
  }
}

export function createWildlife(
  world,
  scene,
  makeActions = (map) =>
    interactions(map, [], map.p, new Map(), () => 0, false),
  doorsChanged = () => {},
  visibleFloor = () => true,
) {
  const nodes = scene.children.filter((n) => n.isMesh);
  const geometries = [...new Set(nodes.map((n) => n.geometry))];
  const hares = nodes.filter((n) => n.name.startsWith("hare_")).length;
  const capacity =
    12 * nodes.filter((n) => n.name.startsWith("villager_")).length +
    limit *
      Math.max(
        hares,
        ...["bird", "hawk"].map(
          (k) => nodes.filter((n) => n.name.startsWith(k + "_")).length,
        ),
      );
  const batch = new T.BatchedMesh(
    capacity,
    geometries.reduce((n, g) => n + g.attributes.position.count, 0),
    geometries.reduce((n, g) => n + g.index.count, 0),
    new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true }),
  );
  const ids = new Map(geometries.map((g) => [g, batch.addGeometry(g)]));
  const pieces = nodes.map((node) => {
    const [kind, key, hex, slot] = node.name.split("_");
    return {
      kind,
      key,
      tool: key === "axe" && ["axe", "hoe", "bow"].includes(slot) ? slot : null,
      armor:
        kind === "villager" && /^(helmet|chest|legs|boots|gloves)$/.test(slot)
          ? slot
          : null,
      color: new T.Color(parseInt(hex, 16)),
      node,
      id: ids.get(node.geometry),
    };
  });
  batch.frustumCulled = false;
  batch.perObjectFrustumCulled = false;
  batch.sortObjects = false;
  batch.visible = false;
  batch.receiveShadow = true;
  world.add(batch);
  function thumbnail(type) {
    const group = new T.Group();
    for (const { kind, node, color, key, armor } of pieces) {
      if (kind !== type || key === "axe" || armor) continue;
      const mesh = node.clone();
      mesh.material = new T.MeshStandardMaterial({
        color,
        roughness: 0.93,
        flatShading: true,
      });
      group.add(mesh);
    }
    return group;
  }
  let env,
    dirty = true,
    last = 0,
    t = 0,
    placed = [];
  let revision = 0;
  function sameHome(h, p) {
    return (
      h.id === p.id &&
      h.type === p.type &&
      h.x === p.x &&
      h.z === p.z &&
      h.f === p.f &&
      h.stay === p.stay &&
      h.heading === p.heading &&
      h.rest?.id === p.rest?.id
    );
  }
  function sync(homes) {
    const keep = new Map();
    for (const a of placed) {
      const h = homes.find((h) => h.id === a.home.id);
      if (h && sameHome(h, a.home)) keep.set(h.id, a);
      else a.dispose();
    }
    placed = homes.map((h, i) => {
      const npc = h.type === "villager",
        bird = !npc && h.type !== "hare";
      return (
        keep.get(h.id) ?? {
          ...puppet(h.type, pieces, batch),
          home: { ...h },
          bird,
          npc,
          scale: h.type === "bird" ? 0.56 : 1,
          delay: 2 + (i % 5) * 0.37,
          seed: 0.67 + i * 1.34,
          heading: npc ? 0.35 : bird ? 0 : -0.9,
          sign: i % 2 ? -1 : 1,
          radius: h.type === "hawk" ? 4 : 1.65,
        }
      );
    });
  }
  let player;
  function prepare(a) {
    const h = a.home,
      first = !a.ready;
    if (first) {
      const pos = env.m.colony?.enabled && !h.stay && !h.f && h.sim?.position;
      a.homeX = h.x;
      a.homeZ = h.z;
      a.x = Number.isFinite(pos?.x) ? pos.x : h.x;
      a.z = Number.isFinite(pos?.z) ? pos.z : h.z;
      if (Number.isFinite(h.heading)) a.heading = h.heading;
      a.ready = true;
      a.root.scale.setScalar(a.scale);
      a.age = 0;
      a.pause = a.delay;
    }
    const level = first ? h.f : a.actions?.nav.floor;
    a.actions = makeActions(env.m);
    a.actions.restore(a, level, h.rest);
    if (!a.actions.nav.seat) {
      const ground = startPlayer(a, { ...env, ...a.actions.physics }).surface(
        a.x,
        a.z,
      );
      a.base = ground.base;
      a.swimming = ground.water && ground.base < -0.6;
    }
    a.work =
      env.m.colony?.enabled && !h.stay
        ? workWalk(a, env, a.actions, doorsChanged)
        : null;
    a.revision = revision;
    a.roam = h.stay ? null : createRoamer(a, env, a.actions, doorsChanged);
    a.walk = null;
  }
  function control(id, actions) {
    const a = placed.find((n) => n.home.id === id && n.npc && n.ready);
    if (!a) return null;
    a.walk = null;
    a.gait = a.phase = 0;
    a.inAir = false;
    a.actions?.nav.park(a);
    actions.restore(a, a.actions?.nav.floor ?? a.home.f, a.home.rest);
    a.actions = actions;
    player = startPlayer(a, { ...env, ...actions.physics });
    return a;
  }
  function drive(dt, right, forward, yaw, jump, actions = {}) {
    const a = player.actor,
      frame = player.step(
        dt,
        right,
        forward,
        yaw,
        jump,
        placed,
        actions.sprint,
        actions.guard,
      );
    animateFrame(a, frame, dt, actions);
    return frame;
  }
  function animateFrame(a, frame, dt, actions = {}) {
    a.j.axe.visible =
      !!actions.chopping &&
      frame.ladder == null &&
      !frame.sitting &&
      !(frame.swim > 0.1);
    if (frame.ladder != null) ladderPose(a, frame.clock, frame.ladder);
    else if (frame.sitting) seatedPose(a, frame.clock, frame.sitting);
    else
      controlledPose(a, frame.clock, dt, frame.speed, frame.height, frame.vy, {
        swing: actions.swing || 0,
        chopping: a.j.axe.visible,
        block: actions.block || 0,
        swim: frame.swim,
      });
  }
  function release() {
    const a = player.actor,
      nav = a.actions.nav;
    nav.park(a);
    const seat = nav.seat;
    const landing = {
      x: a.x,
      z: a.z,
      f: nav.floor,
      heading: a.heading,
      stay: true,
      rest: seat ? { id: seat.id, x: seat.from.x, z: seat.from.z } : undefined,
    };
    Object.assign(a.home, landing);
    a.homeX = a.x;
    a.homeZ = a.z;
    a.walk = null;
    a.roam = null;
    a.revision = -1;
    player = null;
    return landing;
  }
  function positions() {
    if (!batch.visible) return [];
    return placed
      .filter((a) => a.ready)
      .map((a) => {
        const { x, y, z } = a.root.position;
        return {
          id: a.home.id,
          f: a.actions?.nav.floor ?? 0,
          inside: a.actions?.inside(a.x, a.z),
          x,
          y: y + (a.npc ? 0.84 : a.bird ? 0 : 0.28),
          z,
        };
      });
  }
  let lastColony = 0;
  function draw(m, state, time, colony) {
    const live = colony && m.colony?.enabled;
    const simDt =
      live && m.colony.speed
        ? Math.min(0.75, Math.max(0, colony.elapsed - lastColony))
        : 0;
    lastColony = colony?.elapsed ?? 0;
    const { plan } = state;
    const elapsed = Math.max(0, Math.min(0.25, time - last));
    const dt = Math.min(0.085, elapsed);
    last = time;
    const homes = m.npcs?.length
      ? [...m.npcs, ...(m.creatures || [])]
      : m.creatures || [];
    for (const shadow of animalShadows.value) shadow.w = 0;
    batch.visible = !plan && homes.length > 0;
    if (!batch.visible) return;
    t += dt;
    if (
      dirty ||
      env?.m !== m ||
      homes.length !== placed.length ||
      placed.some(({ home: h }, i) => {
        const p = homes[i];
        return !sameHome(h, p);
      })
    ) {
      if (env?.m !== m) {
        revision++;
        if (env) for (const a of placed) a.ready = false;
      }
      env = habitat(m);
      dirty = false;
      sync(homes.slice(0, limit + 12));
      for (const a of placed) {
        if (a === player?.actor || !a.ready || a.npc) continue;
        if (
          !env.clear(a.x, a.z, a.npc ? 0.39 : a.bird ? 1.15 : 0.53) ||
          elevation(m, a.x, a.z) !== a.base
        )
          a.ready = false;
        if (!a.bird && a.flight) {
          const f = a.flight;
          if (!env.clear(f.startX + f.dx, f.startZ + f.dz, 0.53))
            a.ready = false;
        }
      }
    }
    const animals = player
      ? [player.actor, ...placed.filter((a) => a !== player.actor)]
      : placed;
    let slot = 0;
    for (const a of animals) {
      if (a.npc && a !== player?.actor && (!a.ready || a.revision !== revision))
        prepare(a);
      if (!a.ready) settle(a, env, animals, a.home.x, a.home.z);
      a.show(a.ready && (!a.npc || a === player?.actor || visibleFloor(a)));
      if (!a.ready) continue;
      if (a.npc) a.root.rotation.x = 0;
      if (a !== player?.actor) {
        if (a.npc) a.j.axe.visible = false;
        if (
          live &&
          a.npc &&
          !a.home.stay &&
          a.work &&
          !a.actions.nav.floor &&
          !a.actions.nav.route
        ) {
          const goal = colony.ctx.goals.get(a.home.id);
          if (goal) a.walk = null;
          const steps = Math.max(1, Math.ceil(simDt / 0.06));
          for (let i = 0; i < steps; i++) {
            const delta = simDt / steps;
            const frame = a.work(delta, animals, goal, colony.blocked);
            if (frame) {
              const task = frame.working?.action;
              const swing = ["plant", "harvest", "chop", "hunt"].includes(task)
                ? (colony.elapsed * 1.4) % 1
                : 0;
              animateFrame(a, frame, delta, {
                swing,
                chopping: task === "chop",
              });
              if (task === "rest" || task === "eat") {
                const seat = a.actions.targets.find(
                  (q) =>
                    q.x === goal.x &&
                    q.z === goal.z &&
                    q.f === 0 &&
                    a.actions.nav.isSeat(q.type),
                );
                if (seat) {
                  const facing =
                    (-((seat.local.r || 0) + (seat.b?.diagonal ? 0.5 : 0)) *
                      Math.PI) /
                    2;
                  if (task === "rest" && seat.type === "bed") {
                    a.root.rotation.order = "YXZ";
                    a.root.rotation.set(-Math.PI / 2, facing, 0);
                    a.root.position.set(
                      seat.x + 0.8 * Math.sin(facing),
                      seat.base + 0.92,
                      seat.z + 0.8 * Math.cos(facing),
                    );
                  } else {
                    seatedPose(
                      {
                        ...a,
                        x: seat.x,
                        z: seat.z,
                        base: seat.base + (seat.type === "sofa" ? 0.65 : 0.5),
                        heading: facing,
                      },
                      colony.elapsed,
                      1,
                    );
                  }
                }
              }
            } else if (!a.actions.inside(a.x, a.z) && env.clear(a.x, a.z, 0.39))
              villagerPose(a, colony.elapsed, delta, env, animals);
            else controlledPose(a, colony.elapsed, delta, 0, 0, 0);
          }
        } else {
          const frame =
            a.npc && !a.home.stay
              ? a.roam?.(live ? Math.min(0.085, simDt) : dt, animals)
              : null;
          if (frame) animateFrame(a, frame, dt);
          else if (a.npc && a.home.stay) {
            if (a.actions.nav.seat) seatedPose(a, t, 1);
            else
              controlledPose(a, t, dt, 0, 0, 0, { swim: a.swimming ? 1 : 0 });
          } else if (a.npc) {
            const substeps = Math.max(1, Math.ceil(elapsed / 0.05));
            for (let i = 0; i < substeps; i++)
              villagerPose(
                a,
                time - ((substeps - i - 1) * elapsed) / substeps,
                elapsed / substeps,
                env,
                animals,
              );
          } else if (a.bird) birdPose(a, t, dt, env);
          else harePose(a, t, dt, env, animals);
        }
      }
      // A sim can be initialized after its actor was spawned.
      if (a.npc) a.home.sim = m.npcs?.find((n) => n.id === a.home.id)?.sim;
      a.pose(a.home.sim?.armor, a.home.sim?.equipment);
      const pos = a.root.position,
        shadow = animalShadows.value[slot++];
      shadow?.set(
        pos.x,
        pos.z,
        a.bird ? 0.36 * a.scale : 0.41,
        a.bird
          ? 0.48 / (1 + Math.max(0, pos.y - a.base) * 0.78)
          : 0.58 - (pos.y - a.base) * 0.67,
      );
    }
  }
  return {
    control,
    drive,
    release,
    draw,
    thumbnail,
    positions,
    invalidateRoutes() {
      revision++;
    },
    invalidate() {
      dirty = true;
    },
  };
}
