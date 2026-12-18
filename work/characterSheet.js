import { lootArt } from "./lootArt.js";
import { portrait } from "./portrait.js";

const tools = ["axe", "hoe", "bow"];
const items = [...tools, "wood", "grain", "meat"];
const jobs = {
  chop: "Woodcutting",
  farm: "Farming",
  hunt: "Hunting",
  haul: "Hauling",
};
const modes = ["any", "work", "sleep", "free"];
const cap = (key) => key[0].toUpperCase() + key.slice(1);
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const css = `
#characterSheet {
  --gold:#efbc71; --edge-metal:#717481; --rim:#11111a;
  padding:0; background:none; border:none; color:#ede5d4; overflow:visible;
  margin:auto; width:min(1010px,94vw); max-width:none; max-height:none;
  font:700 15px/1.35 Nun,Arial,sans-serif; text-shadow:1px 2px #121019;
}
#characterSheet::backdrop {background:#0c101b99}
#characterSheet [hidden]{display:none!important}
#characterSheet *{touch-action:pan-y}
#characterSheet .cs-frame {
  background:#1c1d27; border:3px ridge var(--edge-metal); padding:4px;
  box-shadow:0 0 0 3px #11111a, 0 10px 0 #10111bcc,0 24px 55px #0009;
  max-height:92dvh; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;
}
#characterSheet button {
  color:inherit; text-shadow:inherit; font:inherit; height:auto; min-height:34px;
  background:#353745; border:1px solid #686775; border-radius:2px;
  box-shadow:inset 0 2px #ffffff10,inset 0 -3px #11121c88,0 0 0 1px #10101a;
  padding:4px 10px;
}
#characterSheet button:hover,#characterSheet button[aria-pressed=true],#characterSheet .cs-target {
  color:#ffe0a3; background:#573c26; border-color:var(--gold);
  box-shadow:inset 0 0 0 2px #372214,0 0 0 1px #171521;
}
#characterSheet button:focus-visible {outline:2px solid #fff5a8;outline-offset:1px; z-index:2}
#characterSheet button:disabled{opacity:.45}
#characterSheet header, #characterSheet h3 {
  display:flex; justify-content:center; align-items:center; gap:6px; margin:0;
  background:linear-gradient(90deg,#32261f,#57412e,#32261f);
  border:1px solid #816042; box-shadow:inset 0 2px #f9cc8522,0 2px #12121a;
  font:bold 17px/1.2 Georgia,serif; color:#ffe8bf; padding:5px;
}
#characterSheet header {position:sticky;top:0;z-index:4; background:linear-gradient(#986d40,#664527); margin-bottom:6px}
#characterSheet header button {background:none;box-shadow:none;border-color:transparent;padding:5px 16px}
#characterSheet header button+button:before {content:"";background:#ffca67;width:6px;height:6px;transform:rotate(45deg);box-shadow:0 0 0 1px #453119;position:relative;left:-17px}
#characterSheet #cs-close {position:absolute;right:5px;padding:0;width:34px;background:#702f28;border-color:#b88560;font:24px Georgia}
#characterSheet #cs-close:before{display:none}
#characterSheet .cs-main {display:grid; grid-template-columns:36fr 28fr 36fr;gap:5px}
#characterSheet section {
  background:linear-gradient(135deg,#272735,#1d1d24); border:1px solid #484855;
  padding:7px; box-shadow:0 0 0 2px #13131a;display:flex;flex-direction:column;gap:10px;min-width:0;
}
#characterSheet .cs-pack,#characterSheet .cs-tools,#characterSheet .cs-hours{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
#characterSheet .cs-slot {
  position:relative; padding:0; aspect-ratio:1; min-height:0; background:linear-gradient(135deg,#171925,#2f3340);
  border:1px solid #5b6072; border-radius:3px;
  box-shadow:0 0 0 1px #101018,inset 0 3px #08091288,inset 0 -2px #484c59,inset 0 0 0 3px #232530;
}
#characterSheet canvas {image-rendering:pixelated;pointer-events:none;max-width:100%}
#characterSheet .cs-slot canvas {width:78%;height:auto;filter:drop-shadow(0 2px 1px #0a0816)}
#characterSheet .cs-slot[data-key] {touch-action:none;cursor:grab}
#characterSheet .cs-slot b {position:absolute;right:5px;bottom:1px;color:#ffcf7a;text-shadow:1px 1px #000,-1px -1px #000}
#characterSheet .cs-center {background:radial-gradient(ellipse at 50% 28%,#535567,#30323f 48%,#272834);align-items:center; padding:12px}
#characterSheet .cs-name{color:#fee4af;font:bold 24px Georgia;overflow-wrap:anywhere;text-align:center}
#characterSheet .cs-portrait {display:grid;place-items:center;flex:1;width:100%;min-height:145px;position:relative}
#characterSheet .cs-portrait canvas {position:absolute;width:100%;height:100%;object-fit:contain}
#characterSheet .cs-divider {display:flex;align-items:center;gap:10px;color:#d8b47d;font:bold 16px Georgia;width:100%}
#characterSheet .cs-divider:before,#characterSheet .cs-divider:after {content:"";height:1px;background:#777076;box-shadow:0 2px #181922;flex:1}
#characterSheet .cs-tools{grid-template-columns:repeat(3,1fr);width:min(100%,200px);gap:8px}
#characterSheet .cs-held{width:70px}
#characterSheet .cs-bar {height:11px;background:#12121b;border:1px solid #52505b;box-shadow:0 1px #111; margin-top:4px}
#characterSheet .cs-bar i {display:block;height:100%;box-shadow:inset 0 2px #ffffff42,inset 0 -2px #0004}
#characterSheet .cs-row {display:flex;justify-content:space-between;align-items:center;gap:7px}
#characterSheet .cs-row strong {color:var(--gold)}
#characterSheet .cs-info {padding:0 7px 5px;display:grid;gap:10px}
#characterSheet .cs-job{border-bottom:1px solid #40404b;padding:6px 0;display:flex;gap:9px;align-items:center}
#characterSheet .cs-job canvas {width:36px}
#characterSheet .cs-job span {flex:1}
#characterSheet small {display:block;color:#c6bfd0;font-size:13px;line-height:1.45}
#characterSheet .cs-actions{margin-top:auto;display:grid;gap:8px;padding:6px}
#characterSheet .cs-hours {grid-template-columns:repeat(4,1fr)}
#characterSheet .cs-hours button {display:block;padding:4px 0;font-size:13px}
#characterSheet .cs-hours [data-mode=work]{background:#75502b}
#characterSheet .cs-hours [data-mode=sleep]{background:#414877}
#characterSheet .cs-hours [data-mode=free]{background:#295c52}
#characterSheet .cs-hours [aria-current=true]{border-color:#ffd979}
#characterSheet .cs-ghost {position:fixed;width:52px;transform:translate(-50%,-50%);z-index:8;filter:drop-shadow(2px 5px 2px #0009)}
#characterSheet .cs-news {padding:6px;text-align:center;color:var(--gold)}
#characterSheet .cs-news:empty {display:none}
@media(max-width:830px){
 #characterSheet header button{padding:3px 6px;font-size:14px}
 #characterSheet header button:before{display:none}
 #characterSheet .cs-job{flex-wrap:wrap}
 #characterSheet .cs-job canvas{width:26px}
 #characterSheet .cs-job button{padding:3px 7px}
}
@media(max-width:700px){
 #characterSheet .cs-main{grid-template-columns:1fr}
 #characterSheet header{display:grid;grid-template-columns:1fr 1fr;padding-right:46px;gap:2px}
 #characterSheet .cs-pack {grid-template-columns:repeat(5,1fr);max-width:350px;margin:auto;width:100%}
 #characterSheet .cs-center{display:grid;grid-template-columns:1fr 1fr;justify-items:center}
 #characterSheet .cs-portrait{grid-row:2/5;grid-column:1}
 #characterSheet .cs-name,#characterSheet .cs-tools{grid-column:1/-1}
 #characterSheet .cs-main.cs-other section:last-child{order:-1}
}
`;

export function createCharacterSheet(dispatch, icon) {
  const root = document.createElement("dialog");
  root.id = "characterSheet";
  root.setAttribute("aria-label", "Villager details");
  root.innerHTML = `<style>${css}</style><div class="cs-frame">
  <header>${["Inventory", "Character", "Schedule", "Work priority", "Stockpile"].map((name, i) => `<button data-tab="${i}">${name}</button>`).join("")}
  <button id="cs-close" aria-label="Close">×</button></header>
  <div class="cs-main">
    <section class="cs-bag"><h3>Inventory</h3>
      <div class="cs-pack">${repeat(20, () => '<button disabled class="cs-slot" aria-label="Empty slot"></button>')}</div>
      <div class="cs-actions">
        <div class="cs-row"><strong class="cs-selection"></strong><button class="cs-eat" hidden>Eat</button><button class="cs-drop">Drop 1</button></div>
        <small>Click a tool to equip or put away. Drag outside the window to drop one item.</small>
      </div>
    </section>
    <section class="cs-center">
      <div class="cs-name"></div><div class="cs-portrait"></div>
      <div class="cs-divider">Equipped</div>
      <button class="cs-slot cs-held"></button><span class="cs-label"></span>
      <div class="cs-divider">Tools</div>
      <div class="cs-tools">${tools.map((k) => `<button class="cs-slot" data-do="equip:${k}"></button>`).join("")}</div>
    </section>
    <section>
      <h3 class="cs-heading"></h3>
      <div class="cs-info"></div>
      <div class="cs-hours" hidden>${repeat(24, (i) => `<button data-hour="${i}"></button>`)}</div>
      <h3 class="cs-sub">Skills</h3>
      <div class="cs-jobs"></div><div class="cs-stock" hidden></div>
      <small class="cs-note"></small>
    </section>
  </div><div role="status" class="cs-news"></div></div>`;
  document.body.append(root);
  const find = (sel) => root.querySelector(sel);
  const all = (sel) => [...root.querySelectorAll(sel)];
  const slots = all(".cs-pack button"),
    held = find(".cs-held"),
    quick = all(".cs-tools button");
  const hours = all("[data-hour]"),
    tabs = all("[data-tab]");
  const showText = (node, value) => {
    if (node.textContent !== String(value)) node.textContent = value;
  };
  quick.forEach((el, i) => el.append(lootArt(tools[i])));
  let person,
    colony,
    tab = 0,
    drag,
    selected,
    lastArt;
  function act(action, value) {
    dispatch(action, value, person.id);
    if (root.open) render();
  }
  function selectPage(i) {
    tab = i;
    tabs.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    find(".cs-main").classList.toggle("cs-other", i !== 0);
    find(".cs-frame").scrollTop = 0;
    find(".cs-heading").textContent = [
      "Condition",
      "Character",
      "Schedule",
      "Work priority",
      "Shared stockpile",
    ][i];
    find(".cs-hours").hidden = i !== 2;
    find(".cs-sub").hidden = i > 1;
    find(".cs-info").hidden = i > 1;
    find(".cs-jobs").hidden = i === 2 || i === 4;
    find(".cs-stock").hidden = i !== 4;
    find(".cs-note").textContent = [
      "",
      "",
      "Click an hour to cycle through Any, Work, Sleep and Free. The current hour has a gold border.",
      "Click a priority to change it. 1 goes first, 4 goes last. Off skips that job.",
      "Stand by the stockpile to transfer one item at a time. Put away a held tool before storing it.",
    ][i];
    render();
  }
  tabs.forEach((b, i) => (b.onclick = () => selectPage(i)));
  find("#cs-close").onclick = close;
  root.onclick = (e) => {
    if (e.target === root) close();
  };
  find(".cs-info").innerHTML =
    `<div class="cs-row">Activity <strong></strong></div>` +
    ["Food", "Energy"]
      .map(
        (label, i) =>
          `<div><div class="cs-row">${label}<strong></strong></div><div class="cs-bar"><i style="background:${i ? "#72b798" : "#db9245"}"></i></div></div>`,
      )
      .join("") +
    '<div class="cs-row cs-detail">Best skill <strong></strong></div><div class="cs-row cs-detail">Daily plan <strong></strong></div>';
  const details = all(".cs-detail"),
    stats = all(".cs-info strong"),
    bars = all(".cs-bar i");
  const rows = Object.keys(jobs).map((job, i) => {
    const row = document.createElement("div");
    row.className = "cs-job";
    row.innerHTML = `<span>${jobs[job]}<small></small></span><button data-job="${job}"></button>`;
    row.prepend(lootArt(items[i]));
    find(".cs-jobs").append(row);
    const btn = row.querySelector("button");
    btn.onclick = () =>
      act("priority", { job, level: (person.sim.priority[job] + 1) % 5 });
    return { job, btn, skill: row.querySelector("small") };
  });
  hours.forEach(
    (btn, hour) =>
      (btn.onclick = () => {
        const mode = modes[(modes.indexOf(btn.dataset.mode) + 1) % 4];
        act("schedule", { hour, mode });
      }),
  );
  const stores = items.map((key) => {
    const row = document.createElement("div");
    row.className = "cs-job";
    row.innerHTML = "<span></span><button>Take</button><button>Store</button>";
    row.prepend(lootArt(key));
    const [take, store] = row.querySelectorAll("button");
    take.onclick = () => act("take", key);
    store.onclick = () => act("storeItem", key);
    take.title = "Take " + key;
    store.title = "Store " + key;
    find(".cs-stock").append(row);
    return { key, label: row.querySelector("span"), take, store };
  });
  find(".cs-eat").onclick = () => act("eat", selected.key);
  const drop = (item) => act("drop", item);
  find(".cs-drop").onclick = () => {
    if (selected) drop(selected);
  };
  function slot(el, key, count, isHeld = false) {
    if (el.dataset.key !== key) {
      el.replaceChildren();
      if (key) {
        el.dataset.key = key;
        el.append(lootArt(key), document.createElement("b"));
      } else delete el.dataset.key;
    }
    el.disabled = !key;
    if (key) showText(el.lastChild, count > 1 ? count : "");
    const label = key
      ? (isHeld ? "Put away " : tools.includes(key) ? "Equip " : "Select ") +
        cap(key) +
        " × " +
        count
      : isHeld
        ? "Drag a tool here"
        : "Empty slot";
    el.title = label;
    el.setAttribute("aria-label", label);
    el.setAttribute(
      "aria-pressed",
      !!key && key === selected?.key && isHeld === selected.held,
    );
  }
  function render() {
    const s = person.sim,
      bag = s.inventory;
    const list = items.filter((k) => bag[k] > 0);
    if (
      !selected ||
      (selected.held ? s.equipment !== selected.key : !bag[selected.key])
    )
      selected = s.equipment
        ? { key: s.equipment, held: true }
        : list.length
          ? { key: list[0], held: false }
          : null;
    slots.forEach((el, i) => slot(el, list[i], bag[list[i]]));
    slot(held, s.equipment || undefined, 1, true);
    showText(find(".cs-label"), s.equipment ? cap(s.equipment) : "Empty hands");
    quick.forEach((b, i) => {
      const k = tools[i],
        active = k === s.equipment;
      b.disabled = !active && !bag[k];
      b.title =
        (active ? "Put away " : b.disabled ? "Missing " : "Equip ") + cap(k);
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", active);
    });
    showText(find(".cs-name"), s.name);
    const artKey = person.id + "-" + s.equipment;
    if (lastArt !== artKey) {
      find(".cs-portrait").replaceChildren(portrait(person));
      lastArt = artKey;
    }
    showText(
      find(".cs-selection"),
      selected
        ? cap(selected.key) +
            (selected.held ? " · Held" : " × " + bag[selected.key])
        : "Empty pack",
    );
    find(".cs-drop").disabled = !selected;
    find(".cs-eat").hidden = !["meat", "grain"].includes(selected?.key);
    tabs[4].hidden = !colony?.enabled;
    if (tab === 4)
      for (const { key, label, take, store } of stores) {
        const count = colony?.stock?.[key] || 0;
        showText(label, cap(key) + " × " + count);
        take.disabled = !count;
        store.disabled = !bag[key];
      }
    const hour = Math.floor((colony?.minutes ?? 0) / 60) % 24;
    if (tab === 2)
      hours.forEach((b, i) => {
        const mode = modes.includes(s.schedule?.[i]) ? s.schedule[i] : "any";
        if (b.dataset.mode !== mode) {
          b.dataset.mode = mode;
          b.innerHTML = String(i).padStart(2, "0") + ":00<br>" + cap(mode);
        }
        b.setAttribute("aria-current", i === hour);
      });
    details.forEach((el) => (el.hidden = tab !== 1));
    showText(stats[0], s.task || "Idle");
    bars.forEach((el, i) => {
      const val = Math.round(i ? s.energy : s.hunger);
      el.style.width = val + "%";
      showText(stats[i + 1], val + "%");
    });
    showText(
      stats[3],
      jobs[
        rows.reduce((a, b) => (s.skills[a.job] >= s.skills[b.job] ? a : b)).job
      ],
    );
    showText(stats[4], cap(s.schedule?.[hour] || "any"));
    rows.forEach(({ job, btn, skill }) => {
      showText(skill, "Level " + s.skills[job]);
      showText(
        btn,
        (tab === 3 ? "Priority " : "") + (s.priority[job] || "Off"),
      );
      btn.title = jobs[job] + " priority · " + (s.priority[job] || "Off");
      btn.setAttribute("aria-label", btn.title);
      btn.hidden = tab !== 3;
    });
  }
  function use(item) {
    selected = item;
    if (tools.includes(item.key)) {
      if (!item.held && person.sim.equipment === item.key) {
        render();
        return;
      }
      selected = { key: item.key, held: !item.held };
      act("equip", item.key);
    } else render();
  }
  quick.forEach(
    (b, i) =>
      (b.onclick = () =>
        use({ key: tools[i], held: person.sim.equipment === tools[i] })),
  );
  const bagZone = find(".cs-bag"),
    center = find(".cs-center"),
    frame = find(".cs-frame");
  function target(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) return null;
    if (!frame.contains(el)) return "drop";
    if (drag.item.held && bagZone.contains(el)) return bagZone;
    if (!drag.item.held && tools.includes(drag.item.key) && center.contains(el))
      return center;
    return null;
  }
  function cancel() {
    drag?.ghost?.remove();
    drag = null;
    for (const zone of [center, bagZone]) zone.classList.remove("cs-target");
  }
  for (const el of [...slots, held]) {
    const item = () => ({ key: el.dataset.key, held: el === held });
    el.onclick = (e) => {
      if (!e.detail && el.dataset.key) use(item());
    };
    el.onpointerdown = (e) => {
      if (drag || e.button !== 0 || !el.dataset.key) return;
      el.setPointerCapture(e.pointerId);
      drag = { item: item(), x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    el.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
        drag.ghost = lootArt(drag.item.key);
        drag.ghost.className = "cs-ghost";
        root.append(drag.ghost);
      }
      Object.assign(drag.ghost.style, {
        left: e.clientX + "px",
        top: e.clientY + "px",
      });
      const dest = target(e);
      for (const zone of [center, bagZone])
        zone.classList.toggle("cs-target", zone === dest);
    };
    el.onpointerup = (e) => {
      if (drag?.id !== e.pointerId) return;
      const { item, ghost } = drag,
        dest = target(e);
      cancel();
      const s = person.sim;
      if (item.held ? s.equipment !== item.key : !s.inventory[item.key])
        return render();
      if (!ghost || dest === center || dest === bagZone) use(item);
      else if (dest === "drop") drop(item);
      else render();
    };
    el.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) {
        cancel();
        render();
      }
    };
  }
  function close() {
    cancel();
    root.close();
  }
  return {
    show(n) {
      cancel();
      person = n;
      selected = null;
      lastArt = null;
      find(".cs-news").textContent = "";
      selectPage(0);
      root.showModal();
    },
    update(n, c, notice) {
      if (!root.open || !n?.sim || n.id !== person.id) return;
      person = n;
      colony = c;
      if (drag) return;
      showText(find(".cs-news"), typeof notice === "string" ? notice : "");
      render();
    },
    close,
    isOpen: () => root.open,
  };
}
