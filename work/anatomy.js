import { armorModel, dress } from "./wearKit.js";
import { coveredBy, protection } from "./health.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import villager from "./villager.glb";

const labels = {
  head: "Head",
  torso: "Torso",
  armL: "Left arm",
  armR: "Right arm",
  handL: "Left hand",
  handR: "Right hand",
  legL: "Left leg",
  legR: "Right leg",
  footL: "Left foot",
  footR: "Right foot",
};
const parts = Object.keys(labels);
const jobs = {
  chop: "Woodcutting",
  farm: "Farming",
  hunt: "Hunting",
  haul: "Hauling",
};
const color = (hp) =>
  hp < 40 ? "#f27360" : hp < 75 ? "#efb459" : hp < 100 ? "#e6d16c" : "#88c79c";
const state = (hp) =>
  hp < 40 ? "Critical" : hp < 75 ? "Injured" : hp < 100 ? "Hurt" : "Healthy";

// Sculta names include the limb and a colour suffix. The fist and the
// boot toe/sole are separate meshes in villager.glb (metres, Y up).
function region(mesh) {
  const [, key] = mesh.name.split("_");
  if (key === "body") return "torso";
  mesh.geometry.computeBoundingBox();
  const top = mesh.geometry.boundingBox.max.y;
  if (key.startsWith("arm") && top < 0.71) return "hand" + key.at(-1);
  if (key.startsWith("leg") && top < 0.2) return "foot" + key.at(-1);
  return key;
}

const css = `
#characterSheet .anatomy{display:grid;grid-template-columns:27fr 39fr 34fr;gap:6px}
#characterSheet .anatomy .parts{gap:5px}
#characterSheet .anatomy [data-part]{display:grid;grid-template-columns:1fr 28% 43px;gap:6px;align-items:center;flex:1;text-align:left;padding:5px 7px;font-size:14px}
#characterSheet .anatomy .cs-bar{margin:0}
#characterSheet .anatomy b{text-align:right;font-variant-numeric:tabular-nums}
#characterSheet .anatomy .figure{background:radial-gradient(ellipse at 50% 40%,#585966,#313341 56%,#21212c);text-align:center;gap:4px}
#characterSheet .anatomy canvas{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:auto;touch-action:none;cursor:grab;image-rendering:auto;filter:drop-shadow(0 5px 3px #10101a66)}
#characterSheet .anatomy canvas:active{cursor:grabbing}
#characterSheet .anatomy .stage{position:relative;min-height:310px;flex:1}
#characterSheet .anatomy .stage:before{content:"";position:absolute;bottom:2%;left:21%;width:58%;height:10%;background:radial-gradient(#11111aab,transparent 70%);border:1px solid #e9c89042;border-radius:50%}
#characterSheet .anatomy .turn{display:flex;align-items:center;justify-content:space-between;gap:5px}
#characterSheet .anatomy .turn button{font:22px Georgia;min-width:38px}
#characterSheet .anatomy blockquote{background:#181922;border-left:3px solid #bf925b;margin:2px 0;padding:11px;font:italic 16px/1.45 Georgia;color:#ffe4b7}
#characterSheet .anatomy .cs-info{gap:8px}
@media(max-width:900px){
 #characterSheet .anatomy{grid-template-columns:1fr 1.35fr}
 #characterSheet .anatomy section:last-child{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;align-content:start}
 #characterSheet .anatomy .mind{grid-area:1/2}
}
@media(max-width:560px){
 #characterSheet .anatomy{grid-template-columns:1fr}
 #characterSheet .anatomy .figure{order:-1}
 #characterSheet .anatomy section:last-child{display:flex}
}
`;

function feelings(s, c, worst, hp) {
  const food =
    s.inventory?.grain ||
    s.inventory?.meat ||
    c?.stock?.grain ||
    c?.stock?.meat;
  if (hp < 40)
    return [
      "In pain",
      "My " + labels[worst].toLowerCase() + " hurts. I need help.",
    ];
  if (s.job?.action === "eat")
    return ["Relieved", "A warm meal makes all the difference."];
  if (s.hunger < 35)
    return [
      "Hungry",
      food ? "I could use a bite to eat." : "What are we going to eat?",
    ];
  if (s.job?.action === "rest") return ["Resting", "Just a little longer…"];
  if (s.energy < 35) return ["Exhausted", "I can barely keep my eyes open."];
  if (hp < 100)
    return [
      "Sore",
      "I can still feel that ache in my " + labels[worst].toLowerCase() + ".",
    ];
  if (s.hunger < 60) return ["Peckish", "I wonder what’s for supper."];
  if (s.energy < 60) return ["Tired", "I’ll be glad to put my feet up."];
  if (s.job)
    return [
      "Focused",
      {
        chop: "One more swing should do it.",
        hunt: "Easy now. Keep quiet.",
        plant: "I hope the grain takes root.",
        harvest: "These stalks are ripe for cutting.",
        haul: "Almost there. This load gets heavier with every step.",
      }[s.job.action] || "There’s work to be done.",
    ];
  if (c?.enabled && !food)
    return ["Worried", "We ought to put some food aside."];
  return ["Content", "It’s good to have a quiet moment."];
}

export function createAnatomy(container) {
  container.classList.add("anatomy");
  container.hidden = true;
  const bar = '<div class="cs-bar"><i></i></div>';
  container.innerHTML = `<style>${css}</style>
   <section class="parts"><h3>Body health</h3>
    ${parts.map((k) => `<button data-part="${k}"><span>${labels[k]}</span>${bar}<b></b></button>`).join("")}
   </section>
   <section class="figure">
    <div class="cs-name"></div>
    <div class="stage"><canvas aria-label="Rotatable villager"></canvas></div>
    <div class="cs-divider"></div>
    <div class="turn"><button aria-label="Turn left">↶</button><small>Drag to turn · Hover or tap to inspect</small><button aria-label="Turn right">↷</button></div>
   </section>
   <section><h3>Vital signs</h3><div class="cs-info">
    ${["Health", "Food", "Energy", "Activity", "Best skill", "Schedule"].map((name, i) => `<div class="cs-row">${name}<strong></strong></div>${i < 3 ? bar : ""}`).join("")}
   </div>
   <h3 class="mind">Thoughts &amp; feelings</h3>
   <div class="cs-info"><div class="cs-row">Feeling<strong></strong></div><blockquote></blockquote></div></section>`;
  const find = (q) => container.querySelector(q);
  const buttons = [...container.querySelectorAll("[data-part]")];
  const stats = [...container.querySelectorAll("strong")];
  const meters = [...container.querySelectorAll(".cs-info i")];
  const canvas = find("canvas");
  const armor = armorModel();
  let sim;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const key = new T.DirectionalLight(0xffe4bb, 2.35),
    rim = new T.DirectionalLight(0xffcf85, 1.8);
  key.position.set(-3, 5, 4);
  rim.position.set(2, 2, -3);
  scene.add(key, rim, new T.HemisphereLight(0xfff6ef, 0xb1c1f5, 1.85));
  const ray = new T.Raycaster(),
    meshes = [];
  for (const piece of armor.children) {
    piece.material = piece.material.clone();
    meshes.push(piece);
  }
  scene.add(armor);
  const hp = {};
  let renderer,
    frame,
    drag,
    active,
    selected,
    worst,
    last,
    person,
    angle = -0.16;
  function redraw() {
    if (!renderer || frame || container.hidden) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h || container.hidden) return;
      const scale = Math.min(devicePixelRatio, 2);
      if (
        canvas.width !== Math.floor(w * scale) ||
        canvas.height !== Math.floor(h * scale)
      )
        renderer.setSize(w * scale, h * scale, false);
      camera.top = Math.max(1.08, (0.59 * h) / w);
      camera.right = (camera.top * w) / h;
      camera.left = -camera.right;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      camera.position.set(6 * Math.sin(angle), 1.55, 6 * Math.cos(angle));
      camera.lookAt(0, 0.88, 0);
      for (const m of meshes) {
        const part = m.userData.region;
        const mat = m.material;
        mat.emissive.set(part === active ? "#ffbc5b" : color(hp[part]));
        mat.emissiveIntensity =
          part === active ? 0.65 : hp[part] < 100 ? 0.48 : 0;
      }
      renderer.render(scene, camera);
    });
  }
  new ResizeObserver(redraw).observe(canvas);
  async function load() {
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
      const { scene: body } = await new GLTFLoader().loadAsync(villager);
      body.traverse((m) => {
        if (!m.isMesh) return;
        m.userData.region = region(m);
        m.material = m.material.clone();
        meshes.push(m);
      });
      scene.add(body);
      redraw();
    } catch {
      find(".turn small").textContent =
        "Preview unavailable · Select a body part";
    }
  }
  function inspect(part, force = false) {
    if (active === part && !force) return;
    active = part;
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.part === part),
    );
    const k = part || worst;
    const line = find(".cs-divider");
    line.textContent =
      !part && hp[k] === 100
        ? "No injuries"
        : labels[k] + " · " + state(hp[k]) + " · " + hp[k] + "%";
    if (part && sim) {
      const gear = coveredBy[k];
      line.textContent += protection(sim, k)
        ? " · " +
          gear[0].toUpperCase() +
          gear.slice(1) +
          " −" +
          Math.round(protection(sim, k) * 100) +
          "%"
        : " · Unarmored";
    }
    line.style.color = color(hp[k]);
    redraw();
  }
  function pin(part) {
    selected = selected === part ? null : part;
    inspect(selected);
  }
  buttons.forEach((b) => {
    b.onpointerenter = b.onfocus = () => inspect(b.dataset.part);
    b.onpointerleave = b.onblur = () => inspect(selected);
    b.onclick = () => pin(b.dataset.part);
  });
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - r.left)) / r.width - 1,
        y: 1 - (2 * (e.clientY - r.top)) / r.height,
      },
      camera,
    );
    return ray.intersectObjects(
      meshes.filter((m) => m.visible),
      false,
    )[0]?.object.userData.region;
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle, id: e.pointerId };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return inspect(hit(e) || selected);
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    if (drag.moved) {
      angle = drag.angle - (dx * 2 * Math.PI) / canvas.clientWidth;
      inspect(selected);
      redraw();
    }
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.moved) pin(hit(e));
    drag = null;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointerleave = () => inspect(selected);
  container.querySelectorAll(".turn button").forEach(
    (b, i) =>
      (b.onclick = () => {
        angle += ((i ? 1 : -1) * Math.PI) / 4;
        redraw();
      }),
  );
  function meter(el, value, tint) {
    el.style.width = value + "%";
    el.style.backgroundColor = tint;
  }
  function update(n, colony) {
    const s = (sim = n.sim);
    dress(armor, s.armor);
    if (container.hidden) {
      container.hidden = false;
      if (!renderer) load();
      last = null;
    }
    if (person !== n.id) {
      person = n.id;
      selected = active = null;
      angle = -0.16;
      last = null;
    }
    for (const k of parts) hp[k] = s.health?.[k] ?? 100;
    worst = parts.reduce((a, b) => (hp[a] <= hp[b] ? a : b));
    const best = Object.keys(jobs).reduce((a, b) =>
      s.skills[a] >= s.skills[b] ? a : b,
    );
    const mode =
      s.schedule?.[Math.floor((colony?.minutes ?? 0) / 60) % 24] || "any";
    const values = [
      Math.round(parts.reduce((sum, k) => sum + hp[k], 0) / parts.length),
      Math.round(s.hunger),
      Math.round(s.energy),
      s.task || "Idle",
      jobs[best] + " · " + s.skills[best],
      mode[0].toUpperCase() + mode.slice(1),
      ...feelings(s, colony, worst, hp[worst]),
    ];
    const signature = [
      s.name,
      JSON.stringify(s.armor),
      ...values,
      ...Object.values(hp),
    ].join("|");
    if (signature === last) return;
    last = signature;
    find(".cs-name").textContent = s.name;
    buttons.forEach((b) => {
      const value = hp[b.dataset.part];
      meter(b.querySelector("i"), value, color(value));
      b.querySelector("b").textContent = Math.floor(value) + "%";
      b.querySelector("b").style.color = color(value);
    });
    stats.forEach((el, i) => (el.textContent = values[i] + (i < 3 ? "%" : "")));
    meters.forEach((el, i) =>
      meter(el, values[i], [color(values[0]), "#db9e53", "#77abc6"][i]),
    );
    find("blockquote").textContent = "“" + values.at(-1) + "”";
    inspect(active, true);
  }
  function hide() {
    container.hidden = true;
    selected = active = drag = null;
    cancelAnimationFrame(frame);
    frame = null;
  }
  return { update, hide };
}
