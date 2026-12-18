import * as T from "three";
import { pivots } from "./villagerRig.js";
import { armorModel, dress } from "./wearKit.js";

// Render only when the selected character's loadout changes. The offscreen
// target keeps the map camera, canvas, and lighting independent of the panel.
let snapshot;
export function preparePortraits(renderer, wildlife, makeItem) {
  const scene = new T.Scene(),
    armor = armorModel();
  const sun = new T.DirectionalLight(0xffe4bb, 2.35);
  sun.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0xffcf85, 1.8);
  rim.position.set(2, 2, -3);
  scene.add(
    wildlife.thumbnail("villager"),
    armor,
    sun,
    rim,
    new T.HemisphereLight(0xfff6ef, 0xb1c1f5, 1.85),
  );
  const cam = new T.OrthographicCamera(-1.13, 1.13, 1.13, -1.13, 0.1, 20);
  cam.position.set(-2.4, 2.15, 6.7);
  cam.lookAt(0, 0.93, 0);
  const size = 224;
  const target = new T.WebGLRenderTarget(size, size, {
    colorSpace: T.SRGBColorSpace,
  });
  const data = new Uint8Array(size * size * 4);
  const tools = {};
  for (const key of ["axe", "hoe", "bow"]) {
    const item = (tools[key] = makeItem(key, true));
    item.position.set(...pivots.villager.axe);
    item.position.z += 0.08;
    item.rotation.z += 0.54;
    scene.add(item);
  }
  snapshot = (s) => {
    dress(armor, s.armor);
    for (const key in tools) tools[key].visible = s.equipment === key;
    const previous = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(target);
      renderer.setClearAlpha(0);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, data);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setClearAlpha(alpha);
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d"),
      image = ctx.createImageData(size, size);
    const row = size * 4;
    for (let i = 0; i < size; i++)
      image.data.set(
        data.subarray(i * row, (i + 1) * row),
        (size - i - 1) * row,
      );
    ctx.putImageData(image, 0, 0);
    return canvas;
  };
}
export function portrait(n) {
  const canvas = snapshot(n.sim);
  canvas.setAttribute(
    "aria-label",
    n.sim.name + " · " + (n.sim.equipment || "Empty hands"),
  );
  return canvas;
}
