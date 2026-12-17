import { createElement, Mountain, ArrowUp, ArrowDown, Minus, X } from "lucide";

const style = `
#terrainUI{z-index:6;display:grid;gap:13px;padding:13px;width:min(274px,calc(100vw - 16px));overflow:auto;overscroll-behavior:contain}
#terrainUI[hidden]{display:none}
#terrainUI,#terrainUI *{touch-action:pan-y}
#terrainUI :focus-visible,#terrainBtn:focus-visible{outline:2px solid #164b40;outline-offset:2px}
#terrainUI svg{width:16px;height:16px}
#terrainUI .terrainHead{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900}
#terrainUI .terrainHead button{margin-left:auto;height:26px;padding:0 7px}
#terrainUI .terrainModes{display:grid;grid-template-columns:repeat(3,1fr);padding:3px;background:#e9eee4;border-radius:12px}
#terrainUI .terrainModes button{height:34px;font-size:13px;gap:4px;padding:0 3px}
#terrainUI button[aria-pressed=true]{background:var(--green);color:white}
#terrainUI label{display:grid;grid-template-columns:1fr auto;align-items:center;font-size:13px;font-weight:800;gap:2px}
#terrainUI output{color:var(--green);font-variant-numeric:tabular-nums}
#terrainUI input{grid-column:1/-1;width:100%;height:24px;margin:0;accent-color:var(--green);cursor:pointer}
#terrainUI label:has(:disabled){opacity:.6}
#terrainUI input:disabled{cursor:default}
#terrainUI .terrainHint{font-size:12px;line-height:1.45;border-top:1px solid #dee2da;padding-top:10px}
@media(min-width:681px) and (max-width:990px){#tools:has(#terrainBtn) button{padding-inline:5px}}
@media(max-width:450px){#tools:has(#terrainBtn) button{padding-inline:clamp(3px,calc((100vw - 260px)/20),9px)}#tools i{margin-inline:0}}
`;

export function installTerrain(tools, { onChange }) {
  const css = document.createElement("style");
  css.textContent = style;
  document.head.append(css);
  const panel = document.createElement("div");
  panel.id = "terrainUI";
  panel.className = "panel";
  panel.hidden = true;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Terrain tools");
  panel.innerHTML = `
    <div class="terrainHead">Terrain</div>
    <div class="terrainModes" role="group" aria-label="Terrain mode"></div>
    <label for="terrainSize">Brush width<output for="terrainSize"></output>
      <input type="range" id="terrainSize" min="1" max="9" value="1" aria-label="Brush width">
    </label>
    <label for="terrainStep">Height step<output for="terrainStep"></output>
      <input type="range" id="terrainStep" min="1" max="4" value="1" aria-label="Height step">
    </label>
    <div class="terrainHint" aria-live="polite"></div>`;
  tools.after(panel);
  const icon = (glyph) => createElement(glyph, { "aria-hidden": "true" });
  function button(parent, title, glyph, click) {
    const el = document.createElement("button");
    el.type = "button";
    el.title = title;
    el.setAttribute("aria-label", title);
    el.append(icon(glyph));
    el.addEventListener("click", click);
    parent.append(el);
    return el;
  }
  const trigger = button(tools, "Terrain", Mountain, toggle);
  trigger.id = "terrainBtn";
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-expanded", "false");
  tools.querySelector("#paintBtn")?.after(trigger);
  const head = panel.querySelector(".terrainHead");
  head.prepend(icon(Mountain));
  button(head, "Close terrain", X, close);

  const width = panel.querySelector("#terrainSize");
  const height = panel.querySelector("#terrainStep");
  const modes = panel.querySelector(".terrainModes");
  const hint = panel.querySelector(".terrainHint");
  let direction = 1;
  const active = () => !panel.hidden;
  const size = () => width.valueAsNumber;
  const step = () => direction * height.valueAsNumber;
  function update() {
    const n = size();
    const span = n === 1 ? "1 tile" : n + " × " + n + " tiles";
    const amount =
      direction === 0 ? "Base level" : height.valueAsNumber * 25 + "%";
    width.previousElementSibling.value = span;
    width.setAttribute("aria-valuetext", span);
    height.previousElementSibling.value = amount;
    height.setAttribute("aria-valuetext", amount);
    height.disabled = direction === 0;
  }
  function resize(delta) {
    width.valueAsNumber = Math.min(9, Math.max(1, size() + delta));
    update();
  }
  function select(value) {
    direction = value;
    for (const el of modes.children)
      el.setAttribute("aria-pressed", String(Number(el.value) === value));
    hint.textContent =
      (value === 0
        ? "Click or drag to return terrain to base level."
        : value < 0
          ? "Dig levels high tiles first. Dig again to lower level ground."
          : "Click or drag to sculpt. Hold Shift to reverse.") +
      " R switches between Raise and Dig. Scroll to zoom. Alt+scroll to resize the brush.";
    update();
    position();
  }
  for (const [title, glyph, value] of [
    ["Raise", ArrowUp, 1],
    ["Dig", ArrowDown, -1],
    ["Flatten", Minus, 0],
  ]) {
    const el = button(modes, title, glyph, () => select(value));
    el.value = value;
    el.append(title);
  }
  width.addEventListener("input", update);
  height.addEventListener("input", update);
  select(direction);

  function position() {
    if (!active()) return;
    const box = tools.getBoundingClientRect();
    const above = box.top > innerHeight / 2;
    panel.style.maxHeight =
      Math.max(55, (above ? box.top : innerHeight - box.bottom) - 16) + "px";
    const right = innerWidth >= 900 ? innerWidth - 20 : box.right;
    panel.style.left =
      Math.max(
        8,
        Math.min(
          innerWidth - panel.offsetWidth - 8,
          above ? box.left : right - panel.offsetWidth,
        ),
      ) + "px";
    panel.style.top =
      (above ? box.top - panel.offsetHeight - 8 : box.bottom + 8) + "px";
  }
  function toggle() {
    if (active()) return close();
    panel.hidden = false;
    trigger.classList.add("active");
    trigger.setAttribute("aria-expanded", "true");
    onChange(true);
    position();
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
    } else if (e.key === "ArrowDown" && e.target === trigger && active()) {
      e.preventDefault();
      e.stopPropagation();
      modes.querySelector('[aria-pressed="true"]').focus();
    } else if (
      e.key === "Enter" ||
      e.key === " " ||
      (e.target.type === "range" && e.key.toLowerCase() !== "r")
    ) {
      e.stopPropagation();
    }
  }
  trigger.addEventListener("keydown", keys);
  panel.addEventListener("keydown", keys);
  window.addEventListener("resize", position);
  const switchMode = () => select(direction === 1 ? -1 : 1);
  return { active, close, toggle, size, step, resize, switchMode };
}
