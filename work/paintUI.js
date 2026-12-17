import { createElement, Paintbrush, RotateCcw, Check, X } from "lucide";

const pigments = [
  ["Chalk", "#fff9e8"],
  ["Sand", "#edce99"],
  ["Clay", "#ce7452"],
  ["Brick", "#ad473e"],
  ["Cider", "#e59c38"],
  ["Butter", "#f8db76"],
  ["Sage", "#abc47e"],
  ["Fern", "#637e4c"],
  ["Pine", "#285743"],
  ["Lagoon", "#47a099"],
  ["Sky", "#83b7cb"],
  ["Harbor", "#406986"],
  ["Rose", "#d99292"],
  ["Heather", "#9a80ad"],
  ["Berry", "#8b4662"],
  ["Walnut", "#744737"],
  ["Slate", "#525c68"],
  ["Charcoal", "#313539"],
];

const style = `
#paintUI{z-index:6;display:grid;align-items:stretch;gap:12px;padding:13px;width:min(274px,calc(100vw - 16px));overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
#paintUI[hidden]{display:none}
#paintUI *{touch-action:pan-y}
#paintUI button{height:32px;padding:0 7px;font-size:13px}
#paintUI :focus-visible,#paintBtn:focus-visible{outline:2px solid #164b40;outline-offset:2px}
#paintUI svg{width:16px;height:16px}
#paintUI .paintHead{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900}
#paintUI .paintHead button{margin-left:auto;height:26px}
#paintUI .paintTargets{display:grid;grid-template-columns:repeat(4,1fr);background:#e9eee4;padding:3px;border-radius:12px}
#paintUI .paintTargets button{padding:0 3px}
#paintUI .paintHint{font-size:12px;line-height:1.4}
#paintUI output{font-size:13px;font-weight:800;color:var(--green)}
#paintUI button[aria-pressed=true]:not([data-color]){background:var(--green);color:white}
#paintUI .pigments{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
#paintUI [data-color]{width:100%;padding:0;border-radius:9px;background:var(--pigment);box-shadow:inset 0 0 0 1px #223b3525}
#paintUI [data-color]:hover{outline:2px solid #23645380;outline-offset:1px}
#paintUI [data-color][aria-pressed=true]{box-shadow:0 0 0 2px var(--paper),0 0 0 4px var(--green)}
#paintUI [data-color]:focus-visible{outline:2px dashed #173831;outline-offset:5px}
#paintUI [data-color] svg{border-radius:50%;background:#fffef8;color:#173831;padding:2px;stroke-width:3px}
#paintUI .paintRow{display:flex;align-items:center;justify-content:space-between;gap:4px}
#paintUI label{font-size:12px;display:flex;align-items:center;gap:6px;cursor:pointer}
#paintCustom{padding:0;width:29px;height:29px;cursor:pointer;border-radius:8px}
#paintCustom::-webkit-color-swatch-wrapper{padding:0}
#paintCustom::-webkit-color-swatch{border:1px solid #273e3738;border-radius:8px}
#paintUI #paintRestore{font-size:13px;background:#e9eee4;min-width:104px;gap:6px}
#paintUI #paintRestore[aria-pressed=true]{background:var(--green)}
@media (min-width:881px) and (max-width:960px){#tools{left:57%}}
@media (min-width:681px) and (max-width:760px){#tools{left:52%}}
@media (max-width:410px){#tools button{padding-inline:clamp(3px,calc((100vw - 233px)/18),8px)}#tools i{margin-inline:0}}
`;

export function installPaint(tools, { onChange }) {
  const css = document.createElement("style");
  css.textContent = style;
  document.head.append(css);
  const panel = document.createElement("div");
  panel.id = "paintUI";
  panel.hidden = true;
  panel.className = "panel";
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Paint colors");
  panel.innerHTML = `
 <div class="paintHead">Paint</div>
 <div class="paintTargets" role="group" aria-label="Paint target"></div>
 <output id="paintWidth"></output>
 <div class="paintHint" aria-live="polite"></div>
 <output id="paintSample">Middle-click to sample a surface.</output>
 <div class="pigments" role="group" aria-label="Color swatches"></div>
 <div class="paintRow"><label><input id="paintCustom" type="color" aria-label="Custom color"><span></span></label></div>`;
  tools.after(panel);
  function button(container, label, click, icon) {
    const el = document.createElement("button");
    el.type = "button";
    el.title = label;
    el.setAttribute("aria-label", label);
    if (icon) el.append(createElement(icon, { "aria-hidden": "true" }));
    el.addEventListener("click", click);
    container.append(el);
    return el;
  }
  const trigger = button(tools, "Paint", toggle, Paintbrush);
  trigger.id = "paintBtn";
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-expanded", "false");
  tools.querySelector("#placeDoor")?.after(trigger);
  const head = panel.querySelector(".paintHead");
  head.prepend(createElement(Paintbrush, { "aria-hidden": "true" }));
  button(head, "Close paint", close, X);
  const targets = panel.querySelector(".paintTargets"),
    tiles = panel.querySelector(".pigments");
  const picker = panel.querySelector("input");
  const restore = button(
    panel.querySelector(".paintRow"),
    "Restore original",
    () => choose(null),
    RotateCcw,
  );
  restore.id = "paintRestore";
  restore.append("Original");
  panel.querySelector(".paintRow").prepend(restore);
  const mark = createElement(Check, { "aria-hidden": "true" });
  const widthLabel = panel.querySelector("#paintWidth");
  const sampleLabel = panel.querySelector("#paintSample");
  let width = 1,
    selected = "walls",
    finish,
    color;
  function resize(step) {
    widthLabel.hidden = selected !== "walls" && selected !== "roof";
    if (widthLabel.hidden) return;
    width = Math.max(1, width + step);
    const size = selected === "roof" ? width + " × " + width : width;
    widthLabel.textContent =
      "Brush · " + size + (width === 1 ? " tile" : " tiles");
  }
  const hints = {
    walls: "Scroll on the map to resize. Shift-click to fill a whole wall.",
    roof: "Scroll on the map to resize. Drag to paint roof tiles.",
    props: "Click or drag across individual props.",
    bucket: "Click to fill a building. Shift-click to fill one wall.",
  };
  for (const name of ["Walls", "Roof", "Props", "Bucket"]) {
    const el = button(targets, name, () => select(el.dataset.target));
    el.dataset.target = name.toLowerCase();
    el.title = hints[el.dataset.target];
    el.textContent = name;
  }
  function select(target) {
    selected = target;
    resize(0);
    panel.querySelector(".paintHint").textContent = hints[target];
    for (const el of targets.children)
      el.setAttribute("aria-pressed", String(el.dataset.target === selected));
    if (!panel.hidden) position();
  }
  for (const [name, hex] of pigments) {
    const el = button(tiles, name, () => choose(hex));
    el.dataset.color = hex;
    el.style.setProperty("--pigment", hex);
  }
  function choose(hex, material, source) {
    finish = material;
    sampleLabel.textContent = source
      ? "Sampled · " +
        (hex === null
          ? "Original"
          : (finish || source) + " · " + hex.toUpperCase())
      : "Middle-click to sample a surface.";
    color = hex === null ? null : parseInt(hex.slice(1), 16);
    restore.setAttribute("aria-pressed", String(hex === null));
    if (hex !== null) picker.value = hex;
    picker.nextElementSibling.textContent = picker.value.toUpperCase();
    const chosen = [...tiles.children].find((el) => el.dataset.color === hex);
    mark.remove();
    for (const el of tiles.children) {
      el.setAttribute("aria-pressed", String(el === chosen));
      el.tabIndex = el === (chosen || tiles.firstElementChild) ? 0 : -1;
    }
    chosen?.append(mark);
    if (!panel.hidden) position();
  }
  function sample(target, value, material) {
    select(target);
    const hex =
      value == null ? null : "#" + value.toString(16).padStart(6, "0");
    choose(hex, material, target === "roof" ? "Roof" : "Prop tint");
  }
  picker.addEventListener("input", () => choose(picker.value));
  select(selected);
  choose(pigments[2][1]);
  const active = () => !panel.hidden;
  function position() {
    if (!active()) return;
    const box = tools.getBoundingClientRect(),
      bottom = box.top > innerHeight / 2;
    const available = bottom ? box.top : innerHeight - box.bottom;
    panel.style.maxHeight = Math.max(55, available - 16) + "px";
    panel.style.left =
      Math.max(
        8,
        Math.min(
          innerWidth - panel.offsetWidth - 8,
          innerWidth >= 900
            ? innerWidth - panel.offsetWidth - 20
            : bottom
              ? box.left
              : box.right - panel.offsetWidth,
        ),
      ) + "px";
    panel.style.top =
      (bottom ? box.top - panel.offsetHeight - 8 : box.bottom + 8) + "px";
  }
  function toggle() {
    if (active()) return close();
    panel.hidden = false;
    trigger.classList.add("active");
    trigger.setAttribute("aria-expanded", "true");
    position();
    onChange(true);
  }
  function close() {
    if (!active()) return;
    const focus = panel.contains(document.activeElement);
    panel.hidden = true;
    trigger.classList.remove("active");
    trigger.setAttribute("aria-expanded", "false");
    if (focus) trigger.focus({ preventScroll: true });
    onChange(false);
  }
  function keys(e) {
    if (e.key === "Escape" && active()) {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.target === trigger && active() && e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      targets.querySelector("[aria-pressed=true]").focus();
      return;
    }
    if (e.key === " " || e.key === "Enter") e.stopPropagation();
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[
      e.key
    ];
    if (!delta || !e.target.matches("[data-color]")) return;
    e.preventDefault();
    e.stopPropagation();
    const list = [...tiles.children];
    const next =
      list[(list.indexOf(e.target) + delta + list.length) % list.length];
    next.focus();
    next.click();
  }
  panel.addEventListener("keydown", keys);
  trigger.addEventListener("keydown", keys);
  window.addEventListener("resize", position);
  return {
    active,
    sample,
    finish: () => finish,
    color: () => color,
    target: () => selected,
    width: () => width,
    resize,
    close,
    toggle,
  };
}
