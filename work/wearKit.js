import * as T from "three";
import { armorKeys } from "./colonySim.js";
import { loadGroundItems } from "./groundItems.js";
import suit from "./armor.glb";

const worn = new T.Group(),
  drops = {};
export function armorModel() {
  return worn.clone();
}
export function dress(group, armor) {
  for (const mesh of group.children)
    mesh.visible = !!armor?.[mesh.userData.slot];
}

export async function loadKit(loader, animals) {
  const [gear, { scene }] = await Promise.all([
    loadGroundItems(loader),
    loader.loadAsync(suit),
  ]);
  for (const piece of [...scene.children]) {
    const [, joint, hex, slot] = piece.name.split("_");
    if (!armorKeys.includes(slot)) continue;
    const mesh = piece.clone();
    mesh.material = new T.MeshStandardMaterial({
      color: parseInt(hex, 16),
      roughness: 0.82,
      flatShading: true,
    });
    mesh.userData.slot = slot;
    mesh.userData.region =
      slot === "helmet"
        ? "head"
        : slot === "gloves"
          ? "hand" + joint.at(-1)
          : slot === "boots"
            ? "foot" + joint.at(-1)
            : joint === "body"
              ? "torso"
              : joint;
    worn.add(mesh);
    animals.add(piece);
  }
  for (const key of armorKeys) {
    const model = new T.Group();
    for (const piece of worn.children)
      if (piece.userData.slot === key) {
        const part = piece.clone();
        part.castShadow = part.receiveShadow = true;
        model.add(part);
      }
    const bounds = new T.Box3().setFromObject(model, true);
    const center = bounds.getCenter(new T.Vector3());
    model.position.set(-center.x, -bounds.min.y, -center.z);
    const drop = new T.Group();
    drop.add(model);
    drop.scale.setScalar(
      Math.min(
        1.28,
        0.9 / Math.max(...bounds.getSize(new T.Vector3()).toArray()),
      ),
    );
    drops[key] = drop;
  }
  // Reuse the ground models' grip transforms on the animated right wrist.
  for (const key of ["axe", "hoe", "bow"]) {
    const item = gear(key, true);
    item.rotation.set(
      key === "bow" ? 0.29 : 0.81,
      key === "bow" ? -0.15 : 0.1,
      key === "bow" ? 0.12 : 0.53,
    );
    item.updateMatrixWorld();
    item.traverse((node) => {
      if (!node.isMesh) return;
      const part = node.clone();
      part.name = "villager_axe_" + node.name.split("_")[1] + "_" + key;
      part.matrix.copy(node.matrixWorld);
      part.matrix.decompose(part.position, part.quaternion, part.scale);
      animals.add(part);
    });
  }
  return (key, held = false) => drops[key]?.clone() ?? gear(key, held);
}
