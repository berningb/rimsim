// Orthographic world-to-screen basis. Draw only cells around the cursor,
// leaving the global grid and pointer picking untouched.
export function makeGlow(view, project) {
  const layer = document.createElement("canvas");
  layer.id = "placementGlow";
  layer.style.cssText =
    "position:fixed;left:0;top:0;pointer-events:none;width:100vw;height:100vh;display:none";
  view.after(layer);
  const c = layer.getContext("2d");
  let previous = "";
  function clear() {
    previous = "";
    layer.style.display = "none";
  }
  function show({ x, z, y, w, d, bad, host }) {
    if (!Number.isFinite(x + z + y)) return clear();
    const o = project(x, y, z),
      a = project(x + 1, y, z),
      b = project(x, y, z + 1);
    const ratio = Math.min(devicePixelRatio, 1.5);
    const key = [
      o.x,
      o.y,
      a.x,
      a.y,
      b.x,
      b.y,
      w,
      d,
      bad,
      host,
      innerWidth,
      innerHeight,
    ].join();
    if (previous === key) return;
    previous = key;
    if (
      layer.width !== Math.round(innerWidth * ratio) ||
      layer.height !== Math.round(innerHeight * ratio)
    ) {
      layer.width = Math.round(innerWidth * ratio);
      layer.height = Math.round(innerHeight * ratio);
    }
    layer.style.display = "block";
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, layer.width, layer.height);
    c.setTransform(
      ratio * (a.x - o.x),
      ratio * (a.y - o.y),
      ratio * (b.x - o.x),
      ratio * (b.y - o.y),
      ratio * o.x,
      ratio * o.y,
    );
    const centerX = Math.floor(x) + 0.5 - x,
      centerZ = Math.floor(z) + 0.5 - z;
    const step = host ? 0.28 : 1,
      radius = host ? 2.45 : 4.1;
    const maxX = Math.ceil(w / 2 / step + radius),
      maxZ = Math.ceil(d / 2 / step + radius);
    for (let i = -maxX; i <= maxX; i++)
      for (let j = -maxZ; j <= maxZ; j++) {
        const u = i * step + (host ? 0 : centerX),
          v = j * step + (host ? 0 : centerZ);
        const dist =
          Math.hypot(
            Math.max(0, Math.abs(u) - w / 2),
            Math.max(0, Math.abs(v) - d / 2),
          ) / step;
        if (dist >= radius) continue;
        c.fillStyle = bad ? "#ff9774" : host ? "#9effe2" : "#fff9d4";
        c.globalAlpha =
          (host ? 0.35 : 0.29) * Math.pow(1 - dist / radius, 1.35);
        c.beginPath();
        c.roundRect(
          u - step * 0.452,
          v - step * 0.452,
          step * 0.904,
          step * 0.904,
          step * 0.09,
        );
        c.fill();
      }
    c.globalAlpha = 1;
    c.lineWidth = host ? 0.035 : 0.065;
    c.shadowBlur = 8 * ratio;
    c.shadowColor = bad ? "#ff573a" : "#fef190";
    c.strokeStyle = bad ? "#ff7355" : "#fffde1";
    c.fillStyle = bad ? "#ff5f4444" : "#ffec8630";
    c.beginPath();
    c.roundRect(-w / 2, -d / 2, w, d, 0.07);
    c.fill();
    c.stroke();
    c.shadowBlur = 0;
  }
  return { clear, show };
}
