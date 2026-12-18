import * as T from "three";
import { pivots } from "./villagerRig.js";

const renders = new Map();
// Use the same villager and tool assets as the map. Reuse the thumbnail pass
// so the character screen never needs a second WebGL context or animation loop.
export function preparePortraits(renderer, wildlife, makeItem) {
  const scene = new T.Scene(),
    body = wildlife.thumbnail("villager");
  const sun = new T.DirectionalLight(0xffe4bb, 2.35);
  sun.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0xffcf85, 1.8);
  rim.position.set(2, 2, -3);
  scene.add(body, sun, rim, new T.HemisphereLight(0xfff6ef, 0xb1c1f5, 1.85));
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  cam.position.set(-2.4, 2.15, 6.7);
  cam.lookAt(0, 0.86, 0);
  const previous = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  for (const key of [null, "axe", "hoe", "bow"]) {
    const item = key && makeItem(key, true);
    if (item) {
      item.position.set(...pivots.villager.axe);
      item.position.z += 0.08;
      item.rotation.z += 0.54;
      scene.add(item);
    }
    renderer.render(scene, cam);
    const image = document.createElement("canvas");
    image.width = image.height = 168;
    image.getContext("2d").drawImage(renderer.domElement, 0, 0, 168, 168);
    renders.set(key, image);
    if (item) scene.remove(item);
  }
  renderer.setClearAlpha(previous);
  body.children.forEach((p) => p.material.dispose());
}
export function portrait(n) {
  const image = renders.get(n.sim.equipment) || renders.get(null);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = image.width;
  canvas.getContext("2d").drawImage(image, 0, 0);
  canvas.setAttribute(
    "aria-label",
    n.sim.name + " · " + (n.sim.equipment || "Empty hands"),
  );
  return canvas;
}
