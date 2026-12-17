import { roofRect } from "./roofSelect.js";
import { roofSlice } from "./raiseSection.js";
// Install before the wall editor. The nearest visible roof wins at its eaves;
// once pressed, the existing height editor owns capture, undo and cancellation.
export function installRoofDrag({
  canvas,
  pickRoof,
  enabled,
  begin,
  outlineFor,
}) {
  const hud = document.createElement("div");
  hud.id = "roofDrag";
  hud.hidden = true;
  hud.setAttribute("aria-hidden", "true");
  hud.innerHTML = `
 <style>
 #roofDrag {position:fixed;pointer-events:none;z-index:3;padding:6px 10px;
 background:#164b40;color:#fffef8;border:2px solid #fffef8;border-radius:14px;
 box-shadow:0 2px 5px #21392a44;font-size:12px;font-weight:800;white-space:nowrap}
 #roofDrag:not([hidden]){display:flex;align-items:center;gap:6px}
 canvas[data-roof-cursor]{cursor:ns-resize!important}
 </style>
 <svg width="14" height="16" viewBox="0 0 14 16" fill="none" aria-hidden="true">
 <path d="M7 2v12M3 6l4-4 4 4M3 10l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
 </svg><span></span>`;
  canvas.after(hud);
  const text = hud.querySelector("span");
  let pointer,
    frame,
    count = 1,
    capWidth = 0,
    resizing = false;
  const outline = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  outline.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2";
  const polygon = document.createElementNS(outline.namespaceURI, "polygon");
  polygon.style.cssText =
    "stroke:#ffdf33;stroke-width:2.5px;fill:#ffcf252e;stroke-linejoin:round";
  outline.append(polygon);
  canvas.after(outline);
  function highlight(patch) {
    if (!patch) {
      polygon.removeAttribute("points");
      return;
    }
    polygon.setAttribute("points", outlineFor(patch).points);
  }
  function clear() {
    highlight(null);
    hud.hidden = true;
    delete canvas.dataset.roofCursor;
  }
  function strip(t, point, n) {
    const cell = roofRect(t, point);
    const span = roofSlice(t, point.x, point.z, n);
    return t.w >= t.d
      ? { ...cell, x: span.x, w: span.w }
      : { ...cell, z: span.z, d: span.d };
  }
  function target(e) {
    if (!e.altKey || !enabled()) return null;
    const b = pickRoof(e, resizing);
    if (b?.fixed) return b;
    if (b?.cap && !e.shiftKey) {
      const t = b.cap.t;
      b.patch = {
        ...b.cap,
        t: capWidth > 1 ? strip(t, b.point, capWidth) : roofRect(t, b.point),
      };
      return b;
    }
    if (b?.patch) {
      const { t } = b.patch;
      b.patch = {
        ...b.patch,
        t:
          count === 1 && !e.shiftKey
            ? roofRect(t, b.point)
            : e.shiftKey
              ? t
              : strip(t, b.point, count),
      };
    }
    return b;
  }
  function hover(e) {
    const b = target(e);
    if (!b) return clear();
    highlight(b.patch);
    const label = b.patch
      ? b.patch.t.w + " × " + b.patch.t.d + " · Drag vertically"
      : b.floors +
        " " +
        (b.floors === 1 ? "floor" : "floors") +
        " · Drag for height";
    if (text.textContent !== label) text.textContent = label;
    canvas.dataset.roofCursor = "";
    hud.hidden = false;
    hud.style.left =
      Math.max(5, Math.min(innerWidth - 182, e.clientX + 18)) + "px";
    hud.style.top = (e.clientY < 58 ? e.clientY + 18 : e.clientY - 46) + "px";
  }
  canvas.addEventListener(
    "pointermove",
    (e) => {
      pointer = e;
      if (e.buttons) return clear();
      hover(e);
    },
    true,
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      clear();
      if (e.button !== 0 || !e.isPrimary) return;
      const b = target(e);
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      begin(b, e);
    },
    true,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!e.altKey || !enabled()) return;
      const b = pickRoof(e, true);
      if (!b?.patch && !b?.cap) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      resizing = true;
      const t = (b.patch || b.cap).t;
      if (b.cap && !e.shiftKey) {
        const max = Math.max(t.w, t.d);
        capWidth = Math.max(
          1,
          Math.min(max, (capWidth || 1) - Math.sign(e.deltaY)),
        );
      } else if (!e.shiftKey)
        count = Math.max(
          1,
          Math.min(Math.max(t.w, t.d), count - Math.sign(e.deltaY)),
        );
      pointer = e;
      hover(e);
    },
    { capture: true, passive: false },
  );
  function leave() {
    cancelAnimationFrame(frame);
    pointer = null;
    clear();
  }
  canvas.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  window.addEventListener("resize", leave);
  function keys(e) {
    if (!["Alt", "Shift"].includes(e.key) || e.repeat) return;
    cancelAnimationFrame(frame);
    if (!e.altKey && !(e.key === "Alt" && e.type === "keydown")) {
      count = 1;
      capWidth = 0;
      resizing = false;
      clear();
      return;
    }
    frame = requestAnimationFrame(() => {
      if (!pointer || pointer.buttons) return;
      const { clientX, clientY } = pointer;
      if (document.elementFromPoint(clientX, clientY) === canvas)
        hover({ clientX, clientY, altKey: true, shiftKey: e.shiftKey });
    });
  }
  window.addEventListener("keydown", keys, true);
  window.addEventListener("keyup", keys, true);
  return { clear, preview: highlight, active: () => !hud.hidden };
}
