import { Matrix4 } from "three";

// The orthographic camera is affine. Project the world basis once per call,
// then fold the instance transforms into these two screen-space rows.
function projected(pickables, ids, project, collectCorners) {
  const objects = new Map();
  if (!ids.size) return objects;
  const o = project(0, 0, 0),
    x = project(1, 0, 0),
    y = project(0, 1, 0),
    z = project(0, 0, 1);
  const screen = new Matrix4().set(
    x.x - o.x,
    y.x - o.x,
    z.x - o.x,
    o.x,
    x.y - o.y,
    y.y - o.y,
    z.y - o.y,
    o.y,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
  );
  const local = new Matrix4(),
    matrix = new Matrix4();
  for (const mesh of pickables) {
    if (
      !mesh.visible ||
      mesh.material.visible === false ||
      mesh.material.opacity < 0.5
    )
      continue;
    const keys = mesh.userData.ids;
    const geometry = mesh.geometry;
    local.multiplyMatrices(screen, mesh.matrixWorld);
    for (let i = 0; i < mesh.count; i++) {
      const id = keys[i];
      if (!ids.has(id)) continue;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(local);
      const m = matrix.elements;
      let b = objects.get(id);
      if (!b) {
        b = {
          left: Infinity,
          top: Infinity,
          right: -Infinity,
          bottom: -Infinity,
          points: collectCorners ? [] : null,
        };
        objects.set(id, b);
      }
      for (let j = 0; j < 8; j++) {
        const u = j & 1 ? min.x : max.x,
          v = j & 2 ? min.y : max.y,
          w = j & 4 ? min.z : max.z;
        const px = m[0] * u + m[4] * v + m[8] * w + m[12],
          py = m[1] * u + m[5] * v + m[9] * w + m[13];
        b.left = Math.min(b.left, px);
        b.right = Math.max(b.right, px);
        b.top = Math.min(b.top, py);
        b.bottom = Math.max(b.bottom, py);
        if (collectCorners) b.points.push({ x: px, y: py });
      }
    }
  }
  return objects;
}

export function groupHits(pickables, rect, project, allowed) {
  const hits = [];
  for (const [id, b] of projected(pickables, allowed, project, false)) {
    const width = Math.min(rect.right, b.right) - Math.max(rect.left, b.left);
    const height = Math.min(rect.bottom, b.bottom) - Math.max(rect.top, b.top);
    // A marquee around a chair often crosses a wall or roof behind it.
    // Require meaningful coverage of the object, independent of zoom.
    if (
      width > 0 &&
      height > 0 &&
      width * height >= 0.45 * (b.right - b.left) * (b.bottom - b.top)
    )
      hits.push(id);
  }
  return hits;
}

function hull(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  function chain() {
    const edge = [];
    for (const p of points) {
      while (edge.length > 1) {
        const a = edge[edge.length - 2],
          b = edge[edge.length - 1];
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
        edge.pop();
      }
      edge.push(p);
    }
    edge.pop();
    return edge;
  }
  const half = chain();
  points.reverse();
  return half.concat(chain());
}

export function drawGroup(dots, pickables, ids, project) {
  dots.querySelector("svg.group-selection")?.remove();
  const bounds = projected(pickables, ids, project, true);
  if (!bounds.size) return;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "group-selection");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible";
  svg.setAttribute("fill", "#ffdf3826");
  svg.setAttribute("stroke", "#ffdf38");
  svg.setAttribute("stroke-width", "2.5");
  svg.setAttribute("stroke-linejoin", "round");
  for (const [id, b] of bounds) {
    const polygon = document.createElementNS(ns, "polygon");
    polygon.dataset.id = id;
    polygon.setAttribute(
      "points",
      hull(b.points)
        .map((p) => p.x.toFixed(1) + "," + p.y.toFixed(1))
        .join(" "),
    );
    svg.append(polygon);
  }
  dots.prepend(svg);
}
