import {
  Castle,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  X,
  UsersRound,
  ListChecks,
  Backpack,
  Warehouse,
  Axe,
  Sprout,
  BowArrow,
  Logs,
  Wheat,
  Ham,
  Rabbit,
  Pause,
  MapPin,
  Trees,
  Undo2,
  Hand,
  Utensils,
  BedSingle,
} from "lucide";

const styles = `
#colonyUI {
  position:fixed; right:var(--edge); top:calc(var(--edge) + 64px);
  width:min(322px, 100vw - 2 * var(--edge)); max-height:calc(100dvh - var(--edge) - 212px);
  display:flex; flex-direction:column; z-index:10; font-size:13px;
  border-radius:16px; background:var(--paper); box-shadow:0 4px 18px #193d3433,0 1px 3px #193d3433;
  font-variant-numeric:tabular-nums; overflow:hidden; border:1px solid #273e3733;
}
#colonyUI, #colonyUI * {touch-action:pan-y}
#colonyUI svg {width:16px; height:16px}
#colonyUI button {height:31px; gap:5px; padding:0 7px; border-radius:8px; font-size:12px}
#colonyUI button:focus-visible {outline:2px solid #b57517;outline-offset:-2px}
#colonyUI button[aria-pressed=true] {background:var(--green);color:white}
#colonyUI .bar {background:#193f35;color:#fffdf4;display:flex;align-items:center;gap:2px;padding:7px 9px;flex:none}
#colonyUI .bar strong {flex:1;display:flex;gap:6px;align-items:center;font-size:14px}
#colonyUI .bar strong svg {color:#ffd580}
#colonyUI .bar button {padding:0 4px; min-width:27px;background:#ffffff14}
#colonyUI .bar button:hover {background:#ffffff32}
#colonyUI .bar button[aria-pressed=true] {background:#ffda8e;color:#323927}
#colonyUI .body {padding:11px 12px 13px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
#colonyUI .grid {display:grid;gap:5px;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr))}
#colonyUI .tile {background:#f2f2e9;border:1px solid #e1e5da}
#colonyUI button.tile:hover {border-color:var(--green)}
#colonyUI .tabs {display:grid;grid-template-columns:repeat(4,1fr);gap:2px;padding:6px 6px 0}
#colonyUI .tabs button {height:43px;flex-direction:column;gap:1px}
#colonyUI .tabs button[aria-pressed=true] {background:#e2eee3;color:#194d40}
#colonyUI .label {font-size:11px;letter-spacing:.09em;text-transform:uppercase;font-weight:900;color:#6e593b;margin:12px 0 6px}
#colonyUI .label:first-child {margin-top:0}
#colonyUI .note {font-size:12px;line-height:1.45;color:#53675e;margin-top:7px}
#colonyUI .news {padding:7px 10px;background:#fbefcf;color:#634617;font-size:12px;overflow-wrap:anywhere}
#colonyUI .news:empty {display:none}
#colonyUI .list {display:grid;gap:4px;max-height:186px;overflow:auto;scrollbar-width:thin}
#colonyUI .person {justify-content:flex-start;width:100%;height:34px;padding:0 8px;gap:8px;min-width:0}
#colonyUI .person b {max-width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#colonyUI .person span {flex:1;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#colonyUI .person::before {content:"";height:8px;width:8px;border-radius:50%;background:var(--tone);box-shadow:0 0 0 1px #193d3422}
#colonyUI .needs {display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:9px 0 4px}
#colonyUI .needs div {display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:5px;font-size:12px}
#colonyUI .needs i {grid-column:1/-1;width:100%;margin:0;height:6px;border-radius:5px;background:linear-gradient(to right,var(--tone) var(--val),#e4e6db var(--val))}
#colonyUI .slot {display:flex;align-items:center;gap:3px;justify-content:center;flex-direction:column;height:52px;border-radius:9px;font-size:12px}
#colonyUI .slot b {display:flex;align-items:center;gap:6px;font-size:14px}
#colonyUI .slot svg {color:#8a5b24}
#colonyUI button.slot {background:#e7f0e6;border-color:#b6cbb8}
#colonyUI button.slot[aria-pressed=true] {background:var(--green);border-color:var(--green);color:white}
#colonyUI button.slot[aria-pressed=true] svg {color:#ffda8e}
#colonyUI .slot:disabled {background:transparent;border:1px dashed #b6c3b8;color:#63726a;opacity:1}
#colonyUI .who {display:flex;align-items:center;gap:6px}
#colonyUI .who b {flex:1;text-align:center;font-size:15px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#colonyUI .who button {background:#edf0e7}
#colonyUI .who button:hover {background:#dde7d8}
#colonyUI .transfer {display:grid;grid-template-columns:1fr auto auto auto auto;align-items:center;gap:4px;font-size:12px;text-align:center}
#colonyUI .transfer span {display:flex;align-items:center;gap:5px}
#colonyUI .transfer b {font-size:11px;color:#53675e}
#colonyUI .transfer button {height:28px;padding:0 6px}
#colonyUI .transfer button:enabled:hover {background:var(--green);color:white}
#colonyUI .compact {overflow:auto}
#colonyUI .matrix {display:grid;grid-template-columns:minmax(0,1fr) repeat(4, minmax(0,44px));align-items:center;gap:4px;font-size:12px}
#colonyUI .matrix b {text-align:center;font-size:11px}
#colonyUI .matrix span {overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#colonyUI .matrix button {background:#f0f0e6;color:#63726a;padding:0}
#colonyUI .matrix button:hover {box-shadow:inset 0 0 0 2px #b57517}
#colonyUI .matrix [data-level="1"] {background:#226353;color:white}
#colonyUI .matrix [data-level="2"] {background:#afd2b5;color:#214235}
#colonyUI .matrix [data-level="3"] {background:#e2ead6;color:#314936}
#colonyUI .matrix [data-level="4"] {background:#f9ebcd;color:#784b21}
#colonyUI .row {display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:9px}
#colonyUI .row button {flex:1}
#colonyUI .stretch {margin-top:10px;width:100%}
#colonyUI .compact {padding:8px 12px}
#colonyUI .compact .needs {margin:0 0 7px}
#colonyUI .compact .grid {--cols:4}
#colonyUI .compact button {padding:0 2px}
#colonyUI.pilot {top:var(--edge);max-height:calc(100dvh - 154px)}
body:has(#weatherPanel:not([hidden])) #colonyUI:not(.pilot) {visibility:hidden}
@media(max-height:470px){#colonyUI {max-height:calc(100dvh - 104px)}}
@media(max-width:560px){
  body:has(#colonyUI:not([hidden]):not(.pilot) .body) #library {visibility:hidden}
  #colonyUI .bar {padding-inline:5px}
  #colonyUI .bar strong {font-size:12px}
}
`;

const jobs = { chop: "Chop", farm: "Farm", hunt: "Hunt", haul: "Haul" };
const equipment = { axe: Axe, hoe: Sprout, bow: BowArrow };
const resources = { wood: Logs, grain: Wheat, meat: Ham };
const items = { ...equipment, ...resources };
const itemName = (key) => key[0].toUpperCase() + key.slice(1);
const tabs = {
  People: UsersRound,
  Work: ListChecks,
  Pack: Backpack,
  Stores: Warehouse,
};
const orders = {
  chop: [Trees, "Chop", "Select trees to cut for wood."],
  farm: [Sprout, "Plant", "Select open ground for a grain plot."],
  hunt: [Rabbit, "Hunt", "Select rabbits to hunt for meat."],
  store: [MapPin, "Stockpile", "Select ground for the shared stockpile."],
  cancel: [Undo2, "Cancel", "Select a marked target to remove its order."],
};
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const number = (value) => String(value).padStart(2, "0");
const pressed = (on) => `aria-pressed="${!!on}"`;
const title = (value) => `title="${esc(value)}" aria-label="${esc(value)}"`;

export function createColonyUI(mount, dispatch, icon) {
  const style = document.createElement("style");
  style.textContent = styles;
  document.head.append(style);
  const panel = document.createElement("section");
  panel.id = "colonyUI";
  panel.setAttribute("aria-label", "Colony");
  panel.hidden = true;
  document.body.append(panel);
  mount.innerHTML = icon(Castle) + "<span>Colony</span>";
  mount.title = "Manage colony";
  mount.setAttribute("aria-label", "Manage colony");
  mount.setAttribute("aria-controls", panel.id);

  let open = false,
    mini = false,
    pack = false,
    page = "People",
    selected = null;
  let colony,
    people = [],
    pilot,
    tool,
    notice,
    previous = "";
  const button = (action, text, attrs = "", cls = "") =>
    `<button type="button" data-do="${action}" class="${cls}" ${attrs}>${text}</button>`;
  const label = (text) => `<div class="label">${text}</div>`;
  const note = (text) => `<div class="note">${text}</div>`;
  const close = () => button("close", icon(X), title("Close"));
  const active = () => colony && colony.enabled !== false;
  const current = () =>
    people.find((p) => p.id === (pilot ?? selected)) ?? people[0];
  const bar = (text) =>
    `<div class="bar"><strong>${text}</strong>${close()}</div>`;

  function clock() {
    const t = Math.floor(colony.minutes),
      hour = Math.floor(t / 60) % 24;
    return `<div class="bar"><strong>${icon(hour < 6 || hour >= 19 ? Moon : Sun)}Day ${1 + Math.floor(t / 1440)} · ${number(hour)}:${number(t % 60)}</strong>
      ${[0, 1, 2, 3]
        .map((speed) =>
          button(
            "speed:" + speed,
            speed ? speed + "×" : icon(Pause),
            pressed(colony.speed === speed) +
              " " +
              title(speed ? "Speed " + speed + "×" : "Pause"),
          ),
        )
        .join("")}
      ${button("fold", icon(mini ? ChevronDown : ChevronUp), title(mini ? "Expand" : "Collapse"))}${close()}</div>`;
  }
  function needs(sim) {
    return (
      '<div class="needs">' +
      [
        ["Food", Utensils, sim.hunger],
        ["Rest", BedSingle, sim.energy],
      ]
        .map(([name, img, value]) => {
          const percent = Math.round(value) + "%";
          return `<div>${icon(img)}${name}<b>${percent}</b><i style="--tone:${value < 25 ? "#c14a2c" : "#388668"};--val:${percent}"></i></div>`;
        })
        .join("") +
      "</div>"
    );
  }
  function roster() {
    return (
      '<div class="list">' +
      people
        .map(({ id, sim, stay }, i) => {
          const warning = Math.min(sim.hunger, sim.energy) < 25;
          const status = stay ? "Staying" : sim.task || "Idle";
          return button(
            "person:" + i,
            `<b>${esc(sim.name)}</b><span>${esc(status)}</span>`,
            pressed(current().id === id) +
              " " +
              title(sim.name + " · " + status) +
              ` style="--tone:${warning ? "#ed885b" : "#b7cf85"}"`,
            "tile person",
          );
        })
        .join("") +
      "</div>"
    );
  }
  function picker() {
    if (pilot != null || !people.length) return "";
    const person = current();
    const index = people.indexOf(person);
    const step = (delta, img, hint) =>
      people.length > 1
        ? button(
            "person:" + ((index + delta + people.length) % people.length),
            icon(img),
            title(hint),
          )
        : "";
    return `<div class="who">${step(-1, ChevronLeft, "Previous villager")}<b>${esc(person.sim.name)}</b>${step(1, ChevronRight, "Next villager")}</div>`;
  }
  function transfers(sim) {
    return (
      label("Shared stockpile") +
      '<div class="transfer"><span>Item</span><b>Stock</b><b></b><b></b><b>Pack</b>' +
      Object.entries(items)
        .map(([key, img]) => {
          const stock = colony.stock[key] ?? 0;
          const count = sim?.inventory[key] ?? 0;
          const move = (action, text, amount) =>
            button(
              action + ":" + key,
              text,
              title(text + " one " + key) + (sim && amount ? "" : " disabled"),
              "tile",
            );
          return (
            `<span>${icon(img)}${itemName(key)}</span><strong>${esc(stock)}</strong>` +
            move("take", "Take", stock) +
            move("storeItem", "Store", count) +
            `<strong>${sim ? esc(count) : "–"}</strong>`
          );
        })
        .join("") +
      "</div>" +
      note("Move near the stockpile to transfer one item at a time.")
    );
  }
  function tools(sim, compact = false) {
    return (
      '<div class="grid">' +
      Object.entries(equipment)
        .map(([key, img], i) => {
          const held = sim.equipment === key;
          const count = sim.inventory[key] ?? 0;
          const hint = held ? "Unequip " : count ? "Equip " : "Missing ";
          return button(
            "equip:" + key,
            compact
              ? i + 1 + " " + icon(img)
              : `<b>${icon(img)}${esc(count + (held ? 1 : 0))}</b>${itemName(key)}${held ? " · Held" : ""}`,
            pressed(held) +
              " " +
              title(hint + key + " · " + count + " in pack") +
              (held || count ? "" : " disabled"),
            compact ? "tile" : "slot tile",
          );
        })
        .join("") +
      (compact
        ? button(
            "pack",
            icon(Backpack) + " Tab",
            title("Inventory (Tab or I)"),
            "tile",
          )
        : Object.entries(resources)
            .map(
              ([key, img]) =>
                `<div class="slot tile"><b>${icon(img)}${esc(sim.inventory[key] ?? 0)}</b>${itemName(key)}</div>`,
            )
            .join("")) +
      "</div>"
    );
  }
  function inventory(sim) {
    return (
      needs(sim) +
      label("Backpack") +
      tools(sim) +
      note("Select a tool to equip it. Select the held tool to put it away.") +
      '<div class="row">' +
      button("eat", icon(Utensils) + "Eat", "", "tile") +
      (active()
        ? button("deposit", icon(Warehouse) + "Store supplies", "", "tile")
        : "") +
      "</div>" +
      (active() ? transfers(sim) : "")
    );
  }
  function villagers() {
    const person = current();
    if (!person)
      return note(
        "Place a villager from the asset library to join your colony.",
      );
    const { sim, stay } = person;
    if (page === "Pack") return picker() + inventory(sim);
    return (
      roster() +
      needs(sim) +
      label("Skills") +
      '<div class="matrix"><span></span>' +
      Object.values(jobs)
        .map((job) => `<b>${job}</b>`)
        .join("") +
      `<span>${esc(sim.name)}</span>` +
      Object.keys(jobs)
        .map((key) => `<b>${Math.floor(sim.skills[key])}</b>`)
        .join("") +
      "</div>" +
      '<div class="row">' +
      button("control", icon(Hand) + "Take control", "", "primary") +
      (stay
        ? button("resume", "Resume work", "", "tile")
        : button("tab:Pack", icon(Backpack) + "Inventory", "", "tile")) +
      "</div>"
    );
  }
  function work() {
    return (
      label("Orders") +
      '<div class="grid">' +
      Object.entries(orders)
        .map(([key, [img, text, hint]]) =>
          button(
            "tool:" + key,
            icon(img) + text,
            pressed(key === tool) + " " + title(hint),
            "tile",
          ),
        )
        .join("") +
      (tool ? button("tool", "Done", "", "primary") : "") +
      "</div>" +
      note(
        orders[tool]?.[2] ??
          "Choose an order, then select a target on the map.",
      ) +
      label("Work priorities") +
      '<div class="matrix"><span></span>' +
      Object.values(jobs)
        .map((job) => `<b>${job}</b>`)
        .join("") +
      people
        .map(
          ({ sim }, i) =>
            `<span>${esc(sim.name)}</span>` +
            Object.entries(jobs)
              .map(([key, name]) => {
                const level = sim.priority[key];
                return button(
                  "priority:" + i + ":" + key,
                  esc(level || "Off"),
                  title(sim.name + " · " + name + " · " + (level || "Off")) +
                    ` data-level="${Number(level)}"`,
                );
              })
              .join(""),
        )
        .join("") +
      "</div>" +
      note("Click to cycle from 1 (first) to 4 (last), then Off.")
    );
  }
  function stores() {
    const { plots, chop, hunt, store } = colony;
    return (
      picker() +
      transfers(current()?.sim) +
      button(
        "tool:store",
        icon(MapPin) +
          (tool === "store"
            ? "Done"
            : store
              ? "Move stockpile"
              : "Place stockpile"),
        pressed(tool === "store"),
        "tile stretch",
      ) +
      (tool === "store" ? note(orders.store[2]) : "") +
      label("Orders") +
      note(
        `${chop.length} trees · ${hunt.length} rabbits · ${plots.length} plots`,
      ) +
      note(
        `${plots.filter((p) => !p.growth).length} unplanted · ${plots.filter((p) => p.growth > 0 && p.growth < 1).length} growing · ${plots.filter((p) => p.growth >= 1).length} ready`,
      ) +
      button("stop", "Suspend colony", "", "tile stretch")
    );
  }

  function contents() {
    const news = `<div class="news" role="status">${esc(notice || "")}</div>`;
    if (!active() && pilot == null && pack && current())
      return (
        bar(icon(Backpack) + "Inventory") +
        news +
        '<div class="body">' +
        picker() +
        inventory(current().sim) +
        "</div>"
      );
    if (pilot != null) {
      const sim = current().sim;
      return pack
        ? bar(icon(Backpack) + esc(sim.name) + " · Inventory") +
            news +
            '<div class="body">' +
            inventory(sim) +
            "</div>"
        : '<div class="compact">' + needs(sim) + tools(sim, true) + "</div>";
    }
    if (!active())
      return (
        bar(icon(Castle) + "Colony") +
        '<div class="body">' +
        (colony
          ? "Resume daily life on this map."
          : "Settle this map with five villagers. They work, eat and rest as time passes.") +
        note(
          "Open Work to mark trees, plant grain and hunt rabbits. A crate marks the stockpile. Pause the clock at any time.",
        ) +
        button(
          "start",
          colony ? "Resume colony" : "Start colony",
          "",
          "primary stretch",
        ) +
        "</div>"
      );
    if (mini) return clock() + news;
    const nav = Object.entries(tabs)
      .map(([name, img]) =>
        button("tab:" + name, icon(img) + name, pressed(page === name)),
      )
      .join("");
    return (
      clock() +
      '<div class="tabs">' +
      nav +
      "</div>" +
      news +
      '<div class="body">' +
      (page === "Work" ? work() : page === "Stores" ? stores() : villagers()) +
      "</div>"
    );
  }
  // Preserve focus, scroll and pointer targets through clock and task updates.
  function refresh(node, next) {
    if (
      node.nodeName !== next.nodeName ||
      node.dataset?.do !== next.dataset?.do
    ) {
      node.replaceWith(next);
      return;
    }
    if (node.nodeType === 3) {
      if (node.data !== next.data) node.data = next.data;
      return;
    }
    if (node.namespaceURI !== "http://www.w3.org/1999/xhtml") {
      if (!node.isEqualNode(next)) node.replaceWith(next);
      return;
    }
    for (const key of node.getAttributeNames())
      if (!next.hasAttribute(key)) node.removeAttribute(key);
    for (const attr of next.attributes)
      if (node.getAttribute(attr.name) !== attr.value)
        node.setAttribute(attr.name, attr.value);
    refreshChildren(node, next);
  }
  function refreshChildren(node, next) {
    const children = [...next.childNodes];
    children.forEach((child, i) =>
      node.childNodes[i]
        ? refresh(node.childNodes[i], child)
        : node.append(child),
    );
    while (node.childNodes.length > children.length) node.lastChild.remove();
  }
  function draw() {
    panel.hidden = pilot != null ? !people.some((p) => p.id === pilot) : !open;
    panel.classList.toggle("pilot", pilot != null);
    mount.setAttribute("aria-expanded", String(open));
    mount.classList.toggle("active", open || !!active());
    if (panel.hidden) return;
    const html = contents();
    if (html === previous) return;
    previous = html;
    const template = document.createElement("template");
    template.innerHTML = html;
    refreshChildren(panel, template.content);
  }
  function hide() {
    pack = false;
    if (pilot == null) {
      open = false;
      mini = false;
      if (tool) dispatch("tool", null);
    }
    draw();
  }
  mount.onclick = () => {
    if (open) hide();
    else {
      open = true;
      draw();
    }
  };
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
    if (["Enter", " ", "Escape"].includes(event.key)) event.stopPropagation();
  });
  panel.onclick = (event) => {
    const key = event.target.closest("button")?.dataset.do;
    if (!key) return;
    const [action, value, job] = key.split(":");
    const id = current()?.id;
    switch (action) {
      case "close":
        return hide();
      case "fold":
        mini = !mini;
        break;
      case "pack":
        pack = !pack;
        break;
      case "person":
        selected = people[value].id;
        break;
      case "tab":
        page = value;
        if (tool) dispatch("tool", null);
        break;
      case "priority": {
        const p = people[value];
        dispatch(
          "priority",
          { job, level: (p.sim.priority[job] + 1) % 5 },
          p.id,
        );
        break;
      }
      case "speed":
        dispatch(action, Number(value));
        break;
      case "tool":
        tool = tool === value ? null : (value ?? null);
        dispatch("tool", tool);
        if (tool && window.innerWidth < 560) mini = true;
        break;
      case "start":
        page = "People";
        dispatch(action);
        break;
      case "stop":
        open = false;
        dispatch(action);
        break;
      default:
        dispatch(action, value ?? null, id);
    }
    draw();
    if (action === "tab") panel.querySelector(".body")?.scrollTo(0, 0);
  };
  function sync(m, state = {}) {
    colony = m.colony;
    people = (m.npcs ?? []).filter((p) => p.sim);
    if (pilot !== state.controlled) pack = false;
    pilot = state.controlled;
    tool = state.tool;
    notice = state.notice;
    draw();
  }
  sync.inventory = (id, forceOpen = false) => {
    const same = current()?.id === id;
    selected = id;
    if (pilot != null) pack = !pack;
    else {
      open =
        forceOpen ||
        !(same && open && !mini && (active() ? page === "Pack" : pack));
      pack = !active() && open;
      mini = false;
      page = "Pack";
    }
    draw();
  };
  return sync;
}
