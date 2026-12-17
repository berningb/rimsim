// A moving field in map coordinates. Sample the camera four times per frame,
// then project the whole field with its orthographic basis. No scene traversal.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fract = (x) => x - Math.floor(x);
const tau = 2 * Math.PI;
function hash(x, z, seed) {
  let h = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x5bd1e995) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createWeatherFX(canvas) {
  const layer = document.createElement("canvas");
  layer.id = "weatherFX";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100vh;display:none;pointer-events:none;image-rendering:pixelated";
  canvas.after(layer);
  const c = layer.getContext("2d");
  let previous,
    travel = 0;
  function dot(x, y, w, h) {
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  // Round positions to the art grid. Coalesce runs on the major axis.
  function line(x, y, dx, dy) {
    const horizontal = Math.abs(dx) > Math.abs(dy);
    let a = horizontal ? x : y,
      b = horizontal ? y : x;
    const u = horizontal ? dx : dy,
      v = horizontal ? dy : dx;
    const count = Math.round(Math.abs(v)) + 1;
    for (let i = 0; i < count; i++) {
      const j = Math.round(a + (i * u) / count),
        k = Math.round(a + ((i + 1) * u) / count);
      const p = Math.round(b + (v * (i + 0.5)) / count);
      if (horizontal)
        c.fillRect(Math.min(j, k), p, Math.max(1, Math.abs(k - j)), 1);
      else c.fillRect(p, Math.min(j, k), 1, Math.max(1, Math.abs(k - j)));
    }
  }
  return function draw({
    time,
    wind = 0,
    rain = 0,
    snow = 0,
    scale,
    cx,
    cz,
    project,
    dusk,
  }) {
    const dt = previous === undefined ? 0 : Math.max(0, time - previous);
    previous = time;
    if (!(wind || rain || snow)) {
      if (layer.style.display !== "none") layer.style.display = "none";
      return;
    }
    travel += dt * wind;
    const pixel = clamp(Math.round(scale / 18), 1, 3);
    const W = Math.ceil(innerWidth / pixel),
      H = Math.ceil(innerHeight / pixel);
    if (layer.width !== W || layer.height !== H) {
      layer.width = W;
      layer.height = H;
    }
    layer.style.display = "block";
    c.clearRect(0, 0, W, H);
    const o = project(cx, 0, cz),
      px = project(cx + 1, 0, cz),
      pz = project(cx, 0, cz + 1),
      up = project(cx, 1, cz);
    const ax = (px.x - o.x) / pixel,
      ay = (px.y - o.y) / pixel;
    const bx = (pz.x - o.x) / pixel,
      by = (pz.y - o.y) / pixel;
    const lift = (o.y - up.y) / pixel;
    const det = ax * by - bx * ay;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-6) return;
    const wx = ax + 0.25 * bx,
      wy = ay + 0.25 * by;
    const area = Math.abs(det) * pixel * pixel;
    const densityScale = clamp(1250000 / (innerWidth * innerHeight), 0.35, 1);
    // Stable jittered cells. Each octave fills in only the density the
    // coarser octave cannot supply. Fading between them avoids zoom pops.
    function field(seed, amount, spacing, height, speed, margin, paint) {
      if (amount <= 0) return;
      const shift = travel * speed;
      const left = -o.x / pixel,
        top = -o.y / pixel;
      const mx = left + W / 2,
        my = top + H / 2 + (lift * height) / 2;
      const X = cx - shift + (mx * by - my * bx) / det;
      const Z = cz - shift * 0.25 + (my * ax - mx * ay) / det;
      const halfW = W / 2 + margin,
        halfH = H / 2 + (Math.abs(lift) * height) / 2 + margin;
      const rx = (halfW * Math.abs(by) + halfH * Math.abs(bx)) / Math.abs(det);
      const rz = (halfW * Math.abs(ay) + halfH * Math.abs(ax)) / Math.abs(det);
      let need = (area * amount * densityScale) / (spacing * spacing);
      for (let s = 32; s >= 0.25 && need > 0; s /= 2) {
        const weight = Math.min(1, need * s * s);
        need -= 1 / (s * s);
        const key = seed ^ Math.round(s * 65536);
        for (let j = Math.floor((Z - rz) / s); j <= (Z + rz) / s; j++) {
          for (let i = Math.floor((X - rx) / s); i <= (X + rx) / s; i++) {
            const r = hash(i, j, key);
            const alpha = clamp((weight - (r & 65535) / 65536) * 12, 0, 1);
            if (!alpha) continue;
            const h = hash(i, j, key ^ 0x9e3779b9);
            const dx = (i + (h & 65535) / 65536) * s + shift - cx;
            const dz = (j + (h >>> 16) / 65536) * s + 0.25 * shift - cz;
            const x = ax * dx + bx * dz - left,
              y = ay * dx + by * dz - top;
            if (
              x < -margin ||
              x > W + margin ||
              y < -margin ||
              y > H + lift * height + margin
            )
              continue;
            paint(x, y, (r >>> 16) / 65536, fract(h * 0.000014353), alpha);
          }
        }
      }
    }
    const mist = dusk ? "#b6d9ff" : "#e0f6ff";
    const size = scale / pixel;
    field(31, rain, 41, 9, 4, 22, (x, y, p, q, a) => {
      const rate = 10 + 6 * q,
        phase = fract((time * rate) / 10 + p);
      const drop = 9 - phase * 10;
      c.fillStyle = mist;
      if (drop < 0) {
        if (q < 0.58) return;
        c.globalAlpha = a * (1 + drop) * 0.65;
        const u = 1 - drop * 2;
        dot(x - u, y + drop * 2, 1, 1);
        dot(x + u, y + drop * 2, 1, 1);
        dot(x - 1, y, 3, 1);
        return;
      }
      y -= lift * drop;
      if (y < -18 || y > H + 20) return;
      const streak = 0.031 + 0.025 * q;
      const dx = 4 * wind * wx * streak,
        dy = (rate * lift + 4 * wind * wy) * streak;
      c.globalAlpha = a * (0.28 + 0.34 * q) * Math.min(1, phase * 16);
      line(x, y, -dx, -dy);
      c.globalAlpha *= 1.4;
      dot(x, y, 1, 2);
    });
    field(84, snow, 49, 8, 2.7, size, (x, y, p, q, a) => {
      const t = time * (0.9 + q) + p * tau,
        phase = fract(time * (0.1 + 0.085 * q) + p);
      x += size * (0.36 * Math.sin(t) + 0.19 * Math.cos(t * 0.55));
      y += size * 0.13 * Math.sin(t * 0.8) - lift * 8 * (1 - phase);
      if (y < -5 || y > H + 5) return;
      c.globalAlpha =
        a * (0.6 + 0.39 * q) * Math.min(1, phase * 10, (1 - phase) * 13);
      c.fillStyle = q > 0.42 ? "#fffefd" : mist;
      const d = q < 0.35 ? 1 : 2;
      dot(x, y, d, d);
      if (q > 0.9) {
        c.globalAlpha *= 0.8;
        dot(x - 1, y, 4, 1);
        dot(x, y - 1, 1, 4);
      }
    });
    field(249, wind, 166, 5, 6, size * 3, (x, y, p, q, a) => {
      const phase = fract(time * 0.36 + p),
        curl = Math.sin(tau * phase);
      const fade = a * Math.min(1, phase * 6, (1 - phase) * 6);
      const alt = 1 + q * 3 + 0.5 * curl;
      y -= lift * alt;
      if (q < 0.39) {
        c.fillStyle = dusk ? "#cedbea" : "#fffce0";
        const length = (1.5 + 2.4 * p) * (0.6 + 0.4 * wind);
        for (let j = 0; j < 12; j++) {
          const u = j / 12,
            v = (j + 1) / 12;
          const bend = (s) => size * 0.17 * Math.sin(phase * tau - 4 * s);
          c.globalAlpha = fade * 0.54 * (1 - u);
          line(
            x - wx * length * u,
            y - wy * length * u + bend(u),
            (-wx * length) / 12,
            (-wy * length) / 12 + bend(v) - bend(u),
          );
          if (j > 2 && j < 8) {
            c.globalAlpha *= 0.58;
            line(
              x - wx * length * u,
              y - wy * length * u + bend(u) + 4,
              (-wx * length) / 12,
              (-wy * length) / 12 + bend(v) - bend(u),
            );
          }
        }
      } else {
        const wave = Math.sin(time * 6 + q * tau),
          turn = wave > 0 ? 1 : -1;
        x += size * 0.32 * Math.cos(phase * tau);
        y += size * 0.13 * wave;
        c.globalAlpha = fade * (1 - snow * 0.84) * 0.92;
        c.fillStyle = q < 0.64 ? "#79542b" : "#486633";
        dot(x - 1, y + turn, 3, 1);
        c.fillStyle = q < 0.64 ? "#d99236" : "#91b44b";
        dot(x - 1, y, 3, 1);
        dot(x + 1, y - turn, 2, 1);
        if (Math.abs(wave) > 0.43) {
          c.fillStyle = q < 0.64 ? "#ffd578" : "#ddec78";
          dot(x, y - turn, 2, 1);
        }
      }
    });
    c.globalAlpha = 1;
  };
}
