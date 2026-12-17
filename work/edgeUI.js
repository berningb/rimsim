const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Project the accessible part of a wall into the orthographic view. Vertical
// lines on screen are parallel, so the same horizontal fraction works at any y.
function hitWall(project, target, e) {
  const { edge, y, height = 0 } = target;
  const { min, max, side, at, axis } = edge;
  const length = max - min;
  if (length < 1 - 1e-6) return null;
  const sign = side === 0 || side === 3 ? 1 : -1;
  const point = (s, h = y, delta = 0) =>
    axis === "x"
      ? project(s, h, at + sign * delta, target.b)
      : project(at + sign * delta, h, s, target.b);
  const a = point(min),
    b = point(max);
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const dot = dx * dx + dy * dy;
  if (dot < 16) return null;
  const normal = point(min, y, 1);
  const nx = normal.x - a.x,
    ny = normal.y - a.y;
  if (nx * nx + ny * ny < 1) return null;
  const px = e.clientX - a.x,
    py = e.clientY - a.y;
  // Avoid selecting the opposite wall through an interior. Its exposed
  // upper rim and baseline remain usable from overhead.
  const high = height > 0 ? point(min, y + height).y - a.y : 0;
  let closest;
  function test(u, rise, bias) {
    u = clamp(u, 0, 1);
    const distance = Math.hypot(px - u * dx, py - u * dy - rise);
    if (distance > (e.pointerType === "touch" ? 11 : 7)) return;
    const score = distance + bias;
    if (!closest || score < closest.score) {
      closest = {
        target,
        score,
        along: u * length,
        origin: { x: a.x, y: a.y + rise },
        tx: dx / length,
        ty: dy / length,
        nx,
        ny,
        length,
      };
    }
  }
  if (Number.isFinite(target.paneAlong)) {
    // A visible pane can face into the room. Anchor on the clicked part
    // even when viewed from the back or nearly parallel to the wall.
    const center = target.paneAlong - min;
    const along =
      Math.abs(dx) > 3
        ? clamp((px * length) / dx, center - 0.5, center + 0.5)
        : center;
    const u = clamp(along / length, 0, 1);
    return {
      target,
      score: 0,
      along: u * length,
      origin: { x: e.clientX - u * dx, y: e.clientY - u * dy },
      tx: dx / length,
      ty: dy / length,
      nx,
      ny,
      length,
    };
  }
  for (const rise of high ? [0, high] : [0]) {
    test((px * dx + (py - rise) * dy) / dot, rise, 0);
  }
  if (high && (ny > 0 || target.insideFace) && Math.abs(dx) > 3) {
    const u = clamp(px / dx, 0, 1);
    test(u, clamp(py - u * dy, high, 0), 9);
  }
  return closest;
}

export function installEdges({
  canvas,
  project,
  targets,
  begin,
  selected,
  select,
  update,
  finish,
  cancel,
  enabled,
}) {
  // Keep the HUD behind the existing controls. Canvas capture listeners can
  // intercept a wall drag without obscuring right clicks, picking, or #dots.
  const layer = document.createElement("div");
  layer.id = "edgeUI";
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;display:none";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <style>canvas[data-edge-cursor]{cursor:var(--edge-cursor)!important}
    body:has(canvas[data-edge-cursor]) #dots .resize:not(.prop-edge){visibility:hidden}</style>
    <svg style="width:100%;height:100%;display:block;filter:drop-shadow(0 1px 2px #13352e55)" fill="none" stroke-linecap="round">
      <polygon data-span fill="#ffdf383d" stroke="#ffdf38" stroke-width="2" stroke-linejoin="round"/>
      <path data-guide stroke="#fffef8" stroke-width="2" stroke-dasharray="4 5"/>
      <g data-stroke>
        <path stroke="#fffef8" stroke-width="9"/>
        <path stroke="#078265" stroke-width="5"/>
      </g>
      <g data-handle>
        <circle r="11" fill="#08765c" stroke="#fffef8" stroke-width="2.5"/>
        <path d="M-6 0H6 M-3 -3L-6 0L-3 3 M3 -3L6 0L3 3" stroke="white" stroke-width="1.7" stroke-linejoin="round"/>
      </g>
    </svg>
    <div style="position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:11px;background:#164b40;color:#fffef8;font-size:12px;font-weight:800;white-space:nowrap;box-shadow:0 2px 4px #21392a33">
      <svg style="width:13px;height:15px" viewBox="0 0 14 18" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="1" width="10" height="16" rx="5"/><path d="M7 4v4" stroke-linecap="round"/></svg>
      <span></span>
    </div>`;
  canvas.after(layer);
  const guide = layer.querySelector("[data-guide]");
  const strokes = layer.querySelectorAll("[data-stroke] path");
  const handle = layer.querySelector("[data-handle]");
  const label = layer.lastElementChild;
  let hover = null,
    panePress = null,
    drag = null,
    preferred = 1,
    pointer = null,
    refreshFrame = 0;
  const active = () => !!drag;
  function clear() {
    if (drag || !hover) return;
    hover = null;
    layer.style.display = "none";
    delete canvas.dataset.edgeCursor;
    canvas.style.removeProperty("--edge-cursor");
  }
  function onHandle(e) {
    return (
      hover && Math.hypot(e.clientX - hover.cx, e.clientY - hover.cy) <= 13
    );
  }
  function paint(h, delta = 0) {
    const { origin, tx, ty, nx, ny, start, width } = h;
    const ax = origin.x + tx * start,
      ay = origin.y + ty * start;
    const bx = ax + tx * width,
      by = ay + ty * width;
    const x = nx * delta,
      y = ny * delta;
    const { edge, y: base, displayHeight: height = h.target.height } = h.target;
    const corner = (u, v) =>
      edge.axis === "x"
        ? project(u, v, edge.at, h.target.b)
        : project(edge.at, v, u, h.target.b);
    const left = edge.min + start,
      right = left + width;
    const points = [
      corner(left, base),
      corner(right, base),
      corner(right, base + height),
      corner(left, base + height),
    ];
    // In plan view the vertical face projects to a line. Show the selected
    // one-cell-deep footprint on the room side of the wall instead.
    if (Math.abs(points[2].y - points[1].y) < 3) {
      points[2] = { x: points[1].x - nx, y: points[1].y - ny };
      points[3] = { x: points[0].x - nx, y: points[0].y - ny };
    }
    layer
      .querySelector("[data-span]")
      .setAttribute(
        "points",
        points.map((p) => p.x + x + "," + (p.y + y)).join(" "),
      );
    const inset = Math.min(width / 2, 8 / Math.hypot(tx, ty));
    const anchor = clamp(h.along - start, inset, width - inset);
    h.cx = ax + tx * anchor + x;
    h.cy = ay + ty * anchor + y;
    const angle = (Math.atan2(ny, nx) * 180) / Math.PI;
    const cursor =
      ["ew", "nwse", "ns", "nesw"][(Math.round(angle / 45) + 4) % 4] +
      "-resize";
    canvas.dataset.edgeCursor = cursor;
    canvas.style.setProperty("--edge-cursor", cursor);
    let guides = delta ? `M${ax} ${ay}l${x} ${y}M${bx} ${by}l${x} ${y}` : "";
    for (let i = 0; i < Math.abs(delta); i++) {
      const step = Math.sign(delta) * i;
      guides += `M${ax + nx * step} ${ay + ny * step}l${tx * width} ${ty * width}`;
    }
    guide.setAttribute("d", guides);
    for (const stroke of strokes)
      stroke.setAttribute("d", `M${ax + x} ${ay + y}L${bx + x} ${by + y}`);
    handle.setAttribute(
      "transform",
      `translate(${h.cx} ${h.cy}) rotate(${angle})`,
    );
    label.style.left = clamp(h.cx, 60, innerWidth - 60) + "px";
    label.style.top = (h.cy > 52 ? h.cy - 17 : h.cy + 43) + "px";
    label.firstElementChild.style.display = drag ? "none" : "";
    label.lastElementChild.textContent = drag
      ? `${width} m × ${delta > 0 ? "+" : ""}${delta} m`
      : `Width ${width} m`;
    layer.style.display = "block";
  }
  function find(e) {
    if (!e.altKey || !enabled()) return clear();
    let best = null;
    for (const target of targets(e)) {
      const h = hitWall(project, target, e);
      if (h && (!best || h.score < best.score)) best = h;
    }
    if (!best) return clear();
    const n = Math.floor(best.length + 1e-6);
    // Shift temporarily spans just this continuous run. Keep the wheel's
    // chosen width for when Shift is released, even on a shorter wall.
    const current = selected(best.target);
    const sameCell =
      current &&
      Math.floor(current.along - best.target.edge.min) ===
        Math.floor(best.along);
    best.width = e.shiftKey
      ? n
      : Math.min(n, sameCell ? current.width : preferred);
    best.start = clamp(
      Math.round(best.along - best.width / 2),
      0,
      n - best.width,
    );
    hover = best;
    paint(best);
    return best;
  }
  function intercept(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (drag) return intercept(e);
      if (
        !e.altKey ||
        e.ctrlKey ||
        !enabled() ||
        !(e.deltaY || (e.shiftKey && e.deltaX))
      )
        return clear();
      const h = onHandle(e) ? hover : find(e);
      if (!h) return;
      intercept(e);
      if (e.shiftKey) return find(e);
      const current = selected(h.target);
      preferred = clamp(
        (current?.width ?? h.width) - Math.sign(e.deltaY),
        1,
        Math.floor(h.length + 1e-6),
      );
      // Keep the pointer's cell fixed while the width changes, including when
      // extending a strip anchored at the first or last metre of a wall.
      h.width = preferred;
      if (current) h.along = current.along - h.target.edge.min;
      h.start = clamp(
        Math.round(h.along - h.width / 2),
        0,
        Math.floor(h.length + 1e-6) - h.width,
      );
      if (current) {
        select(h);
        preferred = 1;
      }
      paint(h);
    },
    { capture: true, passive: false },
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      panePress = null;
      if (drag) return intercept(e);
      if (e.button !== 0 || !e.isPrimary) return clear();
      const h = find(e);
      if (!h) return;
      // Keep the exact preview for a click, but let the window mover own
      // pointer capture and decide whether the gesture becomes a drag.
      if (h.target.windowId) {
        panePress = h;
        preferred = 1;
        return clear();
      }
      intercept(e);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, h, delta: 0 };
      canvas.setPointerCapture(e.pointerId);
      const start = h.target.edge.min + h.start;
      begin(h.target, start, start + h.width);
      paint(h);
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      pointer = e;
      if (!drag) {
        if (e.buttons) return clear();
        find(e);
        return;
      }
      if (e.pointerId !== drag.id) return;
      intercept(e);
      const { x, y, h } = drag;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      // The projected wall tangent and outward grid step are oblique.
      // Solve (dx,dy) = along * tangent + depth * normal so moving parallel
      // to a wall never adds depth, even at a shallow viewing angle.
      const determinant = h.tx * h.ny - h.ty * h.nx;
      if (Math.abs(determinant) < 1e-6) return;
      const depth = (h.tx * dy - h.ty * dx) / determinant;
      const delta = Math.sign(depth) * Math.round(Math.abs(depth));
      if (delta === drag.delta) return;
      drag.resized = true;
      drag.delta = delta;
      update(delta);
      paint(h, delta);
    },
    true,
  );
  function end(callback) {
    if (!drag) return clear();
    const id = drag.id;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    clear();
    callback();
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(
      name,
      (e) => {
        if (e.pointerId !== drag?.id) return;
        intercept(e);
        const click = !drag.resized && drag.h;
        end(
          name === "pointerup"
            ? () => {
                finish();
                if (click) {
                  select(click);
                  preferred = 1;
                }
              }
            : cancel,
        );
      },
      true,
    );
  }
  canvas.addEventListener("pointerleave", () => {
    pointer = null;
    clear();
  });
  // The app updates its full-side handles and redraws on Alt. Refresh after
  // that render, even when the mouse hasn't moved since pressing the key.
  function modifierChange(e) {
    if (e.key === "Shift" && !e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    cancelAnimationFrame(refreshFrame);
    const releasedAlt = e.key === "Alt" && e.type === "keyup";
    if (releasedAlt) preferred = 1;
    if (drag) return;
    if (releasedAlt) return clear();
    function refresh() {
      if (!pointer || pointer.buttons || drag) return;
      const { clientX, clientY, pointerType } = pointer;
      const under = document.elementFromPoint(clientX, clientY);
      if (under === canvas || under?.closest("#dots .resize:not(.prop-edge)"))
        find({
          clientX,
          clientY,
          pointerType,
          altKey: true,
          shiftKey: e.shiftKey,
        });
    }
    if (e.key === "Shift" && enabled()) refresh();
    else refreshFrame = requestAnimationFrame(refresh);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Alt" || (e.key === "Shift" && e.altKey))
        return modifierChange(e);
      if (!drag) return clear();
      intercept(e);
      if (e.key === "Escape") end(cancel);
    },
    true,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      if (e.key === "Alt" || e.key === "Shift") modifierChange(e);
    },
    true,
  );
  window.addEventListener("blur", () => {
    pointer = null;
    preferred = 1;
    cancelAnimationFrame(refreshFrame);
    end(cancel);
  });
  window.addEventListener("resize", () => end(cancel));
  function paneSelection(id) {
    const h = panePress;
    panePress = null;
    return h?.target.windowId === id ? h : null;
  }
  return { clear, active, paneSelection };
}
