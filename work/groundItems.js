import { Box3, Group, Vector3 } from "three";
import kit from "./groundItems.glb";

// Sculta layout in metres. Each record gives the grip in GLB coordinates
// followed by the resting angle in degrees around world Y.
const layout = {
  axe: [-1, 0.055, -0.21, -51],
  hoe: [0, 0.055, -0.21, -33],
  bow: [1, 0.047, -0.697, -46],
  grain: [1, 0.08, 0.67, -12],
  meat: [-1, 0.105, 0.828, -43],
  wood: [0, 0.17, 0.55, -52],
};

export async function loadGroundItems(loader) {
  const { scene } = await loader.loadAsync(kit);
  const parts = {};
  for (const part of [...scene.children]) {
    const key = part.name.split("_")[0];
    (parts[key] ??= new Group()).add(part);
    part.castShadow = part.receiveShadow = true;
  }
  const drops = {},
    grips = {};
  for (const [key, [x, y, z, angle]] of Object.entries(layout)) {
    const held = (grips[key] = new Group());
    const handle = new Group();
    const prop = parts[key].clone();
    prop.position.set(-x, -y, -z);
    handle.add(prop);
    handle.rotation.x = Math.PI / 2;
    if (key === "bow") handle.rotation.set(Math.PI / 2, 0, -Math.PI / 2, "ZXY");
    held.add(handle);

    const drop = (drops[key] = new Group());
    const model = parts[key];
    model.rotation.y = (angle * Math.PI) / 180;
    const bounds = new Box3().setFromObject(model, true);
    const center = bounds.getCenter(new Vector3());
    model.position.set(-center.x, -bounds.min.y, -center.z);
    drop.add(model);
  }
  return function makeItem(key, held = false) {
    return (held ? grips : drops)[key].clone();
  };
}
