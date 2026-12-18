import { lootArt } from "./lootArt.js";
import { armorKeys } from "./colonySim.js";

const size = 20,
  visible = 5;

export function slots(s) {
  if (!Array.isArray(s.slots)) s.slots = [];
  const order = s.slots;
  order.length = size;
  const remaining = new Set();
  if (s.equipment) remaining.add(s.equipment);
  for (const key of armorKeys) if (s.armor?.[key]) remaining.add(key);
  for (const [key, count] of Object.entries(s.inventory))
    if (
      count > 0 &&
      (armorKeys.includes(key) ||
        ["axe", "hoe", "bow", "grain", "wood", "meat"].includes(key))
    )
      remaining.add(key);

  // Preserve holes and custom ordering, even when equipping the last tool.
  for (let i = 0; i < size; i++) {
    if (!remaining.delete(order[i])) {
      order[i] = null;
      if (s.quickIndex === i) s.quickIndex = -1;
    }
  }
  for (const key of remaining) {
    const i = order.indexOf(null);
    if (i < 0) break;
    order[i] = key;
  }
  return order;
}

export function moveSlot(s, key, index) {
  if (!key || !Number.isInteger(index) || index < 0 || index >= size)
    return false;
  const order = slots(s),
    from = order.indexOf(key);
  if (from < 0) return false;
  [order[from], order[index]] = [order[index], key];
  if (s.quickIndex === from || s.quickIndex === index) {
    const next = s.quickIndex === from ? index : from;
    s.quickIndex = next < visible ? next : -1;
  }
  return true;
}

const css = `
#quickbar {
  position:fixed; bottom:var(--edge); left:50%; transform:translateX(-50%);
  padding:5px; background:#1c1d27; border:3px ridge #717481;
  box-shadow:0 0 0 2px #11111a,0 5px 0 #10111bcc,0 8px 16px #0005;
}
#quickbar:not([hidden]) { display:flex; gap:4px }
#quickbar button {
  position:relative; width:clamp(40px,14vw,52px); height:auto; aspect-ratio:1; padding:0;
  color:#ede5d4; background:linear-gradient(135deg,#171925,#2f3340);
  border:1px solid #5b6072; border-radius:3px; font:800 12px/1 Nun,Arial,sans-serif;
  text-shadow:1px 1px 1px #000,-1px -1px 1px #000;
  box-shadow:0 0 0 1px #101018,inset 0 3px #08091288,inset 0 -2px #484c59,inset 0 0 0 3px #232530;
}
#quickbar button:disabled { opacity:.6 }
#quickbar button:hover { border-color:#efbc71 }
#quickbar button[aria-pressed=true] {
  background:#573c26; color:#ffe0a3; border-color:#ffe0a3;
  box-shadow:inset 0 0 0 2px #a06b34,0 0 0 1px #171521;
}
#quickbar button:focus-visible { outline:2px solid #fff5a8; outline-offset:1px }
#quickbar span { position:absolute; left:3px; top:2px }
#quickbar b { position:absolute; right:3px; bottom:2px; color:#ffcf7a }
#quickbar button[data-worn=true]::after { content:"✓"; position:absolute; right:2px; top:1px; color:#a1ffb4; font-size:15px }
#quickbar canvas { width:75%; height:auto; image-rendering:pixelated; pointer-events:none; filter:drop-shadow(0 2px 1px #0a0816) }
body:has(#quickbar:not([hidden])) #hint { display:none }
body:has(#quickbar:not([hidden])) #npcStatus { bottom:calc(var(--edge) + 80px) }
@media(max-width:880px) {
  body:not(.piloting) #quickbar { bottom:70px }
}
@media(max-width:680px) {
  body:not(.piloting) #quickbar { bottom:130px }
}
`;

export function createQuickbar(choose) {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  const bar = document.createElement("div");
  bar.id = "quickbar";
  bar.hidden = true;
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Quick slots");
  document.body.append(bar);
  const buttons = Array.from({ length: visible }, (_, i) => {
    const button = document.createElement("button");
    button.innerHTML = `<span>${i + 1}</span><b></b>`;
    button.onclick = () => choose(i);
    bar.append(button);
    return button;
  });

  return function update(n) {
    const s = n?.sim;
    if (bar.hidden !== !s) bar.hidden = !s;
    if (!s) return;
    const order = slots(s);
    buttons.forEach((button, i) => {
      const key = order[i],
        held = key && key === s.equipment;
      const worn = s.armor?.[key] === true;
      const count = key ? (s.inventory[key] || 0) + Number(held || worn) : 0;
      const active =
        !!key &&
        (s.equipment
          ? held
          : i === s.quickIndex && ["grain", "wood", "meat"].includes(key));
      if (button.dataset.key !== (key ?? "")) {
        button.dataset.key = key ?? "";
        button.querySelector("canvas")?.remove();
        if (key) button.prepend(lootArt(key));
        button.disabled = !key;
      }
      if (button.dataset.worn !== String(worn)) button.dataset.worn = worn;
      const label = `${i + 1} · ${key ? key[0].toUpperCase() + key.slice(1) + " × " + count : "Empty slot"}${held ? " (equipped)" : worn ? " (worn)" : ""}`;
      if (button.title !== label) {
        button.title = label;
        button.setAttribute("aria-label", label);
        button.lastElementChild.textContent = count > 1 ? count : "";
      }
      if (button.getAttribute("aria-pressed") !== String(active))
        button.setAttribute("aria-pressed", active);
    });
  };
}
