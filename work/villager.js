import { elevation } from "./terrainEdit.js";
const { sin, cos, hypot, PI } = Math;
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
export function walkable(a, env, others, x, z) {
  return (
    elevation(env.m, x, z) === a.base &&
    env.clear(x, z, 0.39) &&
    !others.some(
      (b) => b !== a && b.ready && !b.bird && hypot(x - b.x, z - b.z) < 0.83,
    )
  );
}
function plan(a, t, env, others) {
  const returning = hypot(a.x - a.homeX, a.z - a.homeZ) > 3.8;
  const start = returning
    ? Math.atan2(a.homeX - a.x, a.homeZ - a.z)
    : a.heading + 1.55 * sin(a.seed + t);
  let best = null,
    score = -Infinity;
  for (let i = 0; i < 12; i++) {
    const angle = start + Math.ceil(i / 2) * (i % 2 ? -0.52 : 0.52),
      ux = sin(angle),
      uz = cos(angle);
    const steps = 4 + Math.round(2.5 * (1 + sin(a.seed + t * 0.71 + i)));
    let n = 0;
    for (let k = 1; k <= steps * 2; k++) {
      const x = a.x + ux * k * 0.245,
        z = a.z + uz * k * 0.245;
      if (
        hypot(x - a.homeX, z - a.homeZ) > 5.8 ||
        !walkable(a, env, others, x, z)
      )
        break;
      n = k;
    }
    n = Math.floor(n / 4) * 2;
    if (n < 2) continue;
    const len = n * 0.49,
      x = a.x + ux * len,
      z = a.z + uz * len;
    const path = env.paths.has(Math.floor(x) + "," + Math.floor(z));
    const value =
      (path ? 3 : 0) +
      len -
      0.25 * i -
      (returning ? hypot(x - a.homeX, z - a.homeZ) : 0);
    if (value <= score) continue;
    const turn = Math.atan2(sin(angle - a.heading), cos(angle - a.heading));
    best = {
      x: a.x,
      z: a.z,
      ux,
      uz,
      heading: a.heading,
      turn,
      prep: 0.085 + 0.146 * Math.abs(turn),
      stepTime: 0.332 + 0.027 * sin(t + a.seed),
      n,
    };
    score = value;
  }
  return best;
}
// Boots extend farther in front of the ankle. Match the lowest corner
// to the ground during support, then clear the toe on the return stroke.
function boot(angle) {
  return (
    0.62 * (cos(angle) - 1) + 0.046 * sin(angle) + 0.172 * Math.abs(sin(angle))
  );
}
function pose(a, t, phase, pace, run, look, turn, height, air, rise, land) {
  const { root, j } = a,
    u = t + (a.seed ?? 0);
  const stride = Math.asin(0.98 * sin(phase)) / Math.asin(0.98),
    cross = cos(phase),
    walking = pace * (1 - air);
  const swing = stride * walking,
    idle = (1 - pace) * (1 - air);
  const left = -swing * (0.41 + 0.24 * run) - air * (0.33 + 0.29 * rise);
  const right = swing * (0.41 + 0.24 * run) + air * (0.24 + 0.43 * rise);
  const soleL = boot(left),
    soleR = boot(right);
  const support = (soleL + soleR) * 0.5;
  const bob = support * (1 - air) + run * walking * 0.055 * cross * cross;
  root.position.set(a.x, a.base + height + bob, a.z);
  root.rotation.y = a.heading;
  j.legL.rotation.x = left;
  j.legR.rotation.x = right;
  const lift = walking * (0.074 + 0.053 * run);
  j.legL.position.y =
    0.62 + (1 - air) * (soleL - support) + lift * Math.max(0, cross) ** 2;
  j.legR.position.y =
    0.62 + (1 - air) * (soleR - support) + lift * Math.max(0, -cross) ** 2;
  const arm = (0.39 + 0.3 * run) * swing + 0.035 * sin(2.6 * u) * idle;
  const spread = 0.05 + 0.032 * pace + air * (0.58 - 0.29 * rise) + land * 0.18;
  j.armL.rotation.set(arm + air * 0.46 + 0.26 * land, 0, spread);
  // A load in the hand dampens the backswing and clears the hip.
  const carrying = a.home?.sim?.equipment && !j.axe?.visible;
  j.armR.rotation.set(
    -(carrying ? 0.44 : 1) * arm -
      air * 0.64 +
      0.26 * land -
      (carrying ? 0.31 : 0),
    0,
    -spread - (carrying ? 0.18 : 0),
  );
  j.body.position.y = 0.62 + 0.008 * sin(3 * u) * idle - 0.078 * land;
  j.body.rotation.set(
    (0.056 + 0.12 * run) * walking + 0.14 * air + 0.24 * land,
    0.105 * swing + 0.12 * turn,
    0.028 * cross * walking - 0.065 * turn,
  );
  j.head.rotation.set(
    0.037 * sin(2.17 * u) * idle -
      0.09 * walking -
      0.24 * air * rise +
      0.11 * land,
    0.36 * sin(1.36 * u) * idle * (1 - Math.abs(turn)) - 0.095 * swing + look,
    0.035 * sin(1.83 * u) * idle - 0.024 * cross * walking,
  );
}

function blend(rotation, weight, x, y, z) {
  rotation.set(
    rotation.x + (x - rotation.x) * weight,
    rotation.y + (y - rotation.y) * weight,
    rotation.z + (z - rotation.z) * weight,
  );
}

// The attack winds back, reaches full extension around 42%, then recovers.
// Arm rotations use the existing rigid shoulders, with no elbow controls.
function combat(j, swing, block) {
  if (block) {
    blend(j.body.rotation, block, 0.13, -0.13, 0);
    blend(j.head.rotation, block, 0.035, 0.13, 0);
    blend(j.armL.rotation, block, -2.19, 0, -0.36);
    blend(j.armR.rotation, block, -2.09, 0, 0.35);
    j.body.position.y -= 0.04 * block;
  }
  if (swing > 0 && swing < 1) {
    const weight = smooth(swing / 0.18) * (1 - smooth((swing - 0.57) / 0.43));
    const hit = smooth((swing - 0.19) / 0.23);
    blend(
      j.body.rotation,
      weight,
      0.025 + 0.17 * hit,
      -0.35 + 0.87 * hit,
      -0.055 * hit,
    );
    blend(j.head.rotation, weight, -0.1, 0.31 - 0.73 * hit, 0);
    blend(j.armR.rotation, weight, 0.49 - 2.34 * hit, 0, -0.48 + 0.71 * hit);
    blend(j.armL.rotation, weight, -1.27 + 1.63 * hit, 0, 0.18);
  }
}

// Keep the grip fixed as the wrist turns the cutting edge into the trunk.
function chop(j, swing) {
  const lift = smooth(swing / 0.27);
  const strike = smooth((swing - 0.27) / 0.18);
  const settle = smooth((swing - 0.52) / 0.48);
  const raised = lift - strike;
  const reach = strike - settle;
  j.armR.rotation.set(
    -0.48 - 2.45 * raised - 1.27 * reach,
    0,
    -0.13 - 0.1 * raised + 0.15 * reach,
  );
  j.axe.rotation.x = 2.22 + 0.14 * raised + 0.36 * reach;
  j.armL.rotation.set(-0.35 - 0.72 * raised + 0.76 * reach, 0, 0.22);
  j.body.rotation.set(
    -0.09 * raised + 0.23 * reach,
    -0.27 * raised + 0.26 * reach,
    0,
  );
  j.head.rotation.set(0.08 * raised - 0.17 * reach, -j.body.rotation.y, 0);
  j.body.position.y -= 0.035 * reach;
}

function swimming(a, t, dt, speed, height, weight) {
  const { j, root } = a;
  const pace = smooth(speed / 1.65);
  a.stroke = ((a.stroke ?? 0) + dt * (3.55 + 2.25 * pace)) % (2 * PI);
  const cycle = a.stroke,
    reach = cos(cycle),
    kick = sin(2 * cycle - 0.7);
  const pitch = 0.14 + pace * (0.56 + 0.055 * reach);
  const bob = 0.034 * sin(cycle - 0.6) + pace * 0.045;
  root.position.y += weight * (a.base + height + bob - root.position.y);
  j.body.position.y += weight * (0.62 - j.body.position.y);
  blend(j.body.rotation, weight, pitch, 0.05 * sin(cycle), 0.044 * kick);
  blend(
    j.head.rotation,
    weight,
    -pitch - 0.055,
    0.13 * sin(t * 1.56) * (1 - pace),
    -0.035 * kick,
  );
  // Sweep out on the pull and tuck close to the chest on recovery.
  const spread = 0.81 - 0.34 * pace + (0.38 + 0.07 * pace) * sin(cycle);
  const pull = -0.89 - 0.36 * reach - pace * (0.33 + 0.59 * reach);
  blend(j.armL.rotation, weight, pull, 0, spread);
  blend(j.armR.rotation, weight, pull, 0, -spread);
  for (const leg of [j.legL, j.legR]) {
    leg.position.y += weight * (0.62 - leg.position.y);
    leg.rotation.x +=
      weight *
      (0.12 +
        0.78 * pace +
        (leg === j.legL ? 1 : -1) * 0.32 * kick -
        leg.rotation.x);
  }
}

export function controlledPose(
  a,
  t,
  dt,
  speed,
  height,
  verticalSpeed,
  { swing = 0, block = 0, swim = 0, chopping = false } = {},
) {
  const flying = height > 0.001 || verticalSpeed > 0.1;
  const run = smooth((speed - 1.65) / 2.75);
  const move = smooth(speed / 0.75);
  a.gait = (a.gait ?? 0) + (move - (a.gait ?? 0)) * (1 - Math.exp(-25 * dt));
  a.phase =
    ((a.phase ?? 0) + (PI * dt * speed) / (0.49 + 0.48 * run)) % (2 * PI);
  if (a.gait < 0.01) a.phase = 0;
  if (!flying && a.inAir) a.landing = 0;
  else a.landing = (a.landing ?? 1) + dt;
  a.inAir = flying;
  const land = flying
    ? 0
    : smooth(a.landing / 0.065) * (1 - smooth((a.landing - 0.065) / 0.16));
  const air = flying ? smooth(height / 0.24) : 0;
  const rise = Math.tanh(verticalSpeed * 0.43);
  pose(a, t, a.phase, a.gait, run, 0, 0, height, air, rise, land);
  if (chopping) chop(a.j, swing);
  else if (swing || block) combat(a.j, swing, block);
  if (swim) swimming(a, t, dt, speed, height, swim);
}

// Ten alternating contacts per 3.15 m storey. Drive both directions from
// height so reversing midway keeps the same hand on the rung.
export function ladderPose(a, t, progress) {
  const p = Math.max(0, Math.min(1, progress));
  const weight = smooth(Math.min(p, 1 - p) / 0.085);
  const phase = 10 * PI * p;
  const reach = Math.asin(0.98 * sin(phase)) / Math.asin(0.98);
  const { j } = a;
  pose(a, t, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  blend(j.body.rotation, weight, 0.046, 0.045 * reach, 0.034 * reach);
  blend(j.head.rotation, weight, -0.26, -0.095 * reach, 0);
  for (const sign of [1, -1]) {
    const arm = sign > 0 ? j.armL : j.armR;
    const leg = sign > 0 ? j.legL : j.legR;
    const lift = sign * reach;
    const release = Math.max(0, -sign * cos(phase)) ** 2;
    blend(arm.rotation, weight, -2.05 - 0.39 * lift, 0, -0.14 * sign);
    leg.rotation.x = -weight * (0.31 - 0.09 * lift - 0.105 * release);
    leg.position.y += weight * (0.048 - 0.081 * lift);
  }
}

// Here base is the cushion surface. The rigid legs extend from the hips
// with their rear faces resting on the seat, 0.1175 m below the pivots.
export function seatedPose(a, t, weight = 1) {
  const { j } = a;
  const u = t + (a.seed ?? 0);
  pose(a, t, 0, 0, 0, 0, 0, -0.5025 * weight, 0, 0, 0);
  j.legL.rotation.x = j.legR.rotation.x = (-PI / 2) * weight;
  j.body.position.y -= 0.079 * weight;
  blend(j.body.rotation, weight, 0.056 + 0.009 * sin(3 * u), 0, 0);
  blend(
    j.head.rotation,
    weight,
    -0.064 + 0.03 * sin(2 * u),
    0.23 * sin(0.86 * u),
    0,
  );
  blend(j.armL.rotation, weight, -1.25, 0, -0.31);
  blend(j.armR.rotation, weight, -1.25, 0, 0.31);
}

export function villagerPose(a, t, dt, env, others) {
  a.age += dt;
  if (!a.walk && a.age >= Math.min(a.pause, 1.95)) {
    a.walk = plan(a, t, env, others);
    a.age = 0;
    a.pause = a.walk ? 1.22 + 0.67 * sin((t + a.seed) * 1.37) : 0.47;
  }
  const w = a.walk;
  let phase = 0,
    pace = 0,
    look = 0,
    turn = 0;
  if (w) {
    const f = a.age / w.prep;
    a.heading = w.heading + w.turn * smooth(f);
    turn = Math.tanh(w.turn) * sin(PI * Math.min(1, f));
    look = 0.56 * Math.tanh(w.turn) * smooth(f * 4) * (1 - smooth(f));
    // Short fixed acceleration ramps keep the middle of each path at a steady pace.
    const ramp = 0.36,
      duration = w.n + ramp;
    const step = Math.max(0, Math.min(duration, (a.age - w.prep) / w.stepTime));
    const edge = Math.min(step, duration - step);
    const distance = edge < ramp ? (edge * edge) / (2 * ramp) : edge - ramp / 2;
    const travel = 0.49 * (step > duration / 2 ? w.n - distance : distance);
    const x = w.x + travel * w.ux,
      z = w.z + travel * w.uz;
    const clear = walkable(a, env, others, x, z);
    if (clear) {
      a.x = x;
      a.z = z;
      pace = smooth(edge / ramp);
      phase = (PI * travel) / 0.49;
    }
    if (!clear || step >= duration) {
      a.walk = null;
      a.age = 0;
      if (!clear) a.pause = 0.26;
    }
  }
  pose(a, t, phase, pace, 0, look, turn, 0, 0, 0, 0);
}
