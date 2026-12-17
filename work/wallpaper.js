import { roofFamilies, floorFamilies, surfaceURLs } from "./surfaceCatalog.js";
import { families, textures } from "./wallCatalog.js";
import { wallImages } from "./pixelMaterials.js";

// Render the same neutral multiplier with its base tint under neutral light.
function swatch(id, pattern, tintBase) {
  const [key, tint] = pattern
      ? [surfaceURLs[pattern - 1], tintBase]
      : textures[id],
    img = wallImages.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, -32, -32);
  const frame = ctx.getImageData(0, 0, 192, 192),
    data = frame.data;
  const rgb = [tint >> 16, (tint >> 8) & 255, tint & 255];
  for (let i = 0; i < data.length; i += 4)
    for (let c = 0; c < 3; c++)
      data[i + c] = rgb[c] * 0.94 * Math.pow(data[i + c] / 128, 1 / 2.2);
  ctx.putImageData(frame, 0, 0);
  return canvas;
}
export function wallpaperPanel(panel, choose, switchTab) {
  const tabs = document.createElement("div"),
    status = document.createElement("div"),
    body = document.createElement("div");
  tabs.id = "paperTabs";
  status.id = "paperStatus";
  status.setAttribute("aria-live", "polite");
  panel.append(tabs, status, body);
  for (const [key, title] of Object.entries({
    wall: "Walls",
    roof: "Roofs",
    floor: "Floors",
  })) {
    const button = document.createElement("button");
    button.textContent = title;
    button.dataset.surface = key;
    button.onclick = () => switchTab(key);
    tabs.append(button);
  }
  let current;
  function show(kind) {
    current = kind;
    body.replaceChildren();
    for (const button of tabs.children)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.surface === kind),
      );
    let pattern = kind === "roof" ? 0 : 9;
    for (const [family, entries] of Object.entries(
      kind === "wall"
        ? families
        : kind === "roof"
          ? roofFamilies
          : floorFamilies,
    )) {
      const group = document.createElement("div");
      group.className = "paperGroup";
      const heading = document.createElement("h3");
      heading.textContent = family;
      group.append(heading);
      for (const [name, label] of entries) {
        const id = kind === "wall" ? name : ++pattern;
        const button = document.createElement("button");
        button.dataset.finish = id;
        button.title = family + " · " + (name === family ? label : name);
        button.setAttribute("aria-label", button.title);
        button.append(
          swatch(name, kind === "wall" ? 0 : id, label),
          document.createTextNode(kind === "wall" ? label : name),
        );
        button.onclick = () => choose(id);
        group.append(button);
      }
      body.append(group);
    }
    if (kind !== "wall") {
      const reset = document.createElement("button");
      reset.className = "resetSurface";
      reset.textContent = "Restore original texture";
      reset.dataset.finish = "0";
      reset.onclick = () => choose(0);
      body.append(reset);
    }
  }
  return (description, active, kind = "wall") => {
    if (kind !== current) show(kind);
    if (status.textContent !== description) status.textContent = description;
    for (const b of body.querySelectorAll("[data-finish]"))
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.finish === String(active)),
      );
  };
}
