import { puddles } from "./puddles.js";
import {
  Sun,
  CloudSun,
  Wind,
  CloudDrizzle,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  Snowflake,
  Haze,
  X,
  CloudSunRain,
} from "lucide";
import { climate } from "./climate.js";
import { createWeatherFX } from "./weatherFX.js";
import { updateWaterWeather } from "./landscape.js";

const types = [
  ["Clear", Sun, 0, 0, 22],
  ["Breeze", CloudSun, 22, 0, 16],
  ["Windy", Wind, 87, 0, 10],
  ["Drizzle", CloudDrizzle, 16, 22, 9],
  ["Rain", CloudRain, 36, 56, 7],
  ["Downpour", CloudRainWind, 89, 100, 5],
  ["Flurries", CloudSnow, 14, 26, -2],
  ["Snow", Snowflake, 30, 63, -6],
  ["Blizzard", Haze, 94, 100, -14],
];
const key = "hearth.weather.v1";
const clamp = (v) => Math.max(0, Math.min(1, v));
export function installWeather({
  wildlife,
  canvas,
  actions,
  btn,
  icon,
  view,
  redraw,
  sun,
  sky,
}) {
  const overlay = createWeatherFX(canvas),
    panel = document.createElement("div");
  const opener = btn(actions, CloudSunRain, "Weather", () =>
    setOpen(panel.hidden),
  );
  actions.prepend(opener);
  opener.id = "weatherBtn";
  opener.setAttribute("aria-controls", "weatherPanel");
  panel.id = "weatherPanel";
  panel.className = "panel";
  panel.hidden = true;
  panel.innerHTML =
    '<header><h2>Weather</h2></header><div class="presets"></div><div class="weatherRanges"></div><div class="weatherOptions"><label><input type="checkbox" id="weatherCycle"> Auto cycle</label><label><input type="checkbox" id="weatherMotion"> Motion</label></div>';
  document.body.append(panel);

  const presets = panel.querySelector(".presets"),
    ranges = panel.querySelector(".weatherRanges"),
    auto = panel.querySelector("#weatherCycle"),
    motion = panel.querySelector("#weatherMotion");
  btn(panel.querySelector("header"), X, "Close weather", () => setOpen(false));
  const report = document.createElement("div");
  report.id = "precipitation";
  report.setAttribute("role", "status");
  ranges.after(report);
  const inputs = ["Wind", "Rain", "Temperature"].map((name, i) => {
    const row = document.createElement("label");
    row.innerHTML =
      name +
      '<input type="range" min="0" max="100" aria-label="' +
      name +
      ' intensity"><output></output>';
    ranges.append(row);
    const input = row.querySelector("input");
    if (i === 2) {
      input.min = "-20";
      input.max = "35";
      input.setAttribute("aria-label", "Temperature");
    }
    input.oninput = () => {
      auto.checked = false;
      values[i] = +input.value;

      apply(true);
    };
    return input;
  });
  const buttons = types.map(([label, glyph], i) =>
    btn(
      presets,
      glyph,
      label,
      () => {
        auto.checked = false;
        pick(i);
      },
      label,
    ),
  );
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let values = types[1].slice(2);
  if (
    Array.isArray(saved.values) &&
    saved.values.length === 3 &&
    saved.values.every(Number.isInteger)
  ) {
    const [wind, amount, third] = saved.values;
    if (wind >= 0 && wind <= 100 && amount >= 0 && amount <= 100) {
      if (saved.version === 2 && third >= -20 && third <= 35)
        values = saved.values;
      else if (!saved.version && third >= 0 && third <= 100) {
        // Original preferences stored independent rain and snow amounts.
        const preset = types.find(
          (t) =>
            t[2] === wind && t[3] === (third || amount) && t[4] < 0 === !!third,
        );
        values = preset
          ? preset.slice(2)
          : [wind, third || amount, third ? -6 : 12];
      }
    }
  }
  let poolTarget = 0;
  let rain = 0,
    snow = 0;

  auto.checked = !!saved.cycle;
  motion.checked =
    saved.motion ?? !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frameGap = 55,
    started = false,
    elapsed = 0,
    clock = 0,
    prev = 0,
    request = 0,
    lastScene = 0,
    nextCycle = 40,
    stage = 0,
    settled = 0,
    force = true;
  const sequence = [1, 2, 3, 4, 5, 3, 0, 6, 7, 8, 6, 0];
  function pick(index) {
    values = types[index].slice(2);
    apply(true);
  }
  function setOpen(on) {
    panel.hidden = !on;
    opener.setAttribute("aria-expanded", String(on));
    if (on) {
      const right = Math.min(
        innerWidth - panel.offsetWidth - 8,
        Math.max(8, innerWidth - actions.getBoundingClientRect().right),
      );
      panel.style.right = right + "px";
    }
  }
  setOpen(false);
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !panel.hidden &&
        !panel.contains(e.target) &&
        !opener.contains(e.target)
      )
        setOpen(false);
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (!panel.hidden && e.key === "Escape") {
        e.stopImmediatePropagation();
        setOpen(false);
        opener.focus();
      }
    },
    true,
  );
  function apply(persist) {
    const [, amount, temp] = values;
    const fraction = clamp((1 - temp) / 2);
    snow = (amount / 100) * fraction;
    rain = (amount / 100) * (1 - fraction);
    poolTarget = clamp((rain - 0.4) / 0.6);
    if (!started || !motion.checked || snow > 0) puddles.value = poolTarget;
    else if (poolTarget > 0)
      puddles.value = Math.max(puddles.value, poolTarget * 0.36);
    report.textContent =
      (!amount
        ? "Dry"
        : rain && snow
          ? "Rain and snow"
          : snow
            ? "Snow"
            : "Rain") +
      " · " +
      Math.round(temp * 1.8 + 32) +
      "°F";
    inputs.forEach((input, i) => {
      input.value = values[i];
      const text = values[i] + (i === 2 ? "°C" : "%");
      input.nextElementSibling.textContent = text;
      input.setAttribute("aria-valuetext", text);
    });
    buttons.forEach((b, i) =>
      b.setAttribute(
        "aria-pressed",
        String(values.every((v, j) => types[i][j + 2] === v)),
      ),
    );
    opener.classList.toggle("active", !!(values[1] || values[0] > 50));
    auto.disabled = !motion.checked;
    if (persist)
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 2,
            values,
            cycle: auto.checked,
            motion: motion.checked,
          }),
        );
      } catch {}
    nextCycle = elapsed + 40;
    prev = 0;
    if (!started || !motion.checked || !snow) settled = snow;
    else settled = Math.max(settled, snow / 2.25);
    force = true;
    if (started) {
      sync();
      redraw();
      schedule();
    }
  }
  auto.onchange = motion.onchange = () => apply(true);
  function sync() {
    const state = view();
    wildlife(state, elapsed);
    const w = values[0] / 100,
      r = rain,
      s = snow;
    const wind = clamp(
      w *
        (0.93 +
          0.19 * Math.sin(elapsed * 1.32) +
          0.11 * Math.sin(elapsed * 0.49)),
    );
    climate.value.set(elapsed, wind, r, settled);
    updateWaterWeather(elapsed, wind, r, s);
    const cover = r + s * 0.78;
    sun.intensity = (state.dusk ? 0.82 : 3.22) * (1 - cover * 0.78);
    sky.intensity = (state.dusk ? 0.91 : 1.43) * (1 + cover * 0.15);
    sun.color.set(state.dusk ? 0xb6bbff : 0xffebcd).lerp(cool, cover * 0.8);
    overlay({
      ...state,
      time: elapsed,
      wind: state.plan ? 0 : wind,
      rain: state.plan ? 0 : r,
      snow: state.plan ? 0 : s,
    });
    lastScene = performance.now();
    force = false;
  }
  const cool = sun.color.clone().set(0xc0d6ee);
  function schedule() {
    if (
      !request &&
      motion.checked &&
      !document.hidden &&
      started &&
      (auto.checked ||
        values[0] ||
        values[1] ||
        puddles.value > 0 ||
        force ||
        view().water ||
        (view().placed && !view().plan))
    )
      request = requestAnimationFrame(tick);
  }
  function tick(now) {
    request = 0;
    if (document.hidden || !motion.checked) return;
    const delta = prev ? Math.max(0, now - prev) : 0;
    const dt = Math.min(0.25, delta / 1000);
    prev = now;
    // Leave some idle time for editing on slow adapters.
    frameGap +=
      0.12 *
      (Math.min(340, Math.max(view().placed ? 27 : 55, delta * 1.2)) -
        frameGap);
    elapsed += dt;
    clock += dt;
    if (auto.checked && elapsed >= nextCycle) {
      stage = (stage + 1) % sequence.length;
      pick(sequence[stage]);
      return;
    }
    if (puddles.value !== poolTarget) {
      const step = dt * (poolTarget > puddles.value ? 0.31 : 0.17);
      if (Math.abs(poolTarget - puddles.value) <= step) {
        puddles.value = poolTarget;
        force = true;
      } else puddles.value += Math.sign(poolTarget - puddles.value) * step;
    }
    const s = snow;
    settled += (s - settled) * Math.min(1, dt * 0.32);
    if (clock >= 0.033) {
      clock = 0;
      const v = view();
      if (
        !v.busy &&
        (force ||
          now - lastScene >=
            Math.max(frameGap, v.dusk ? 55 : view().placed ? 27 : 55)) &&
        (values[0] ||
          values[1] ||
          puddles.value > 0 ||
          force ||
          v.water ||
          (v.placed && !v.plan))
      ) {
        sync();
        redraw();
      } else if (!v.busy && !v.plan && (values[0] || values[1])) {
        overlay({
          ...v,
          time: elapsed,
          wind: climate.value.y,
          rain,
          snow: s,
        });
      }
    }
    schedule();
  }
  document.addEventListener("visibilitychange", () => {
    prev = 0;
    if (!document.hidden) schedule();
  });
  apply(false);
  return () => {
    started = true;
    sync();
    schedule();
  };
}
