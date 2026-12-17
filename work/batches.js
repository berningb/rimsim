import { surfaces } from "./wallCatalog.js";
import { pixelMaterial } from "./pixelMaterials.js";
import { createRoofPaint } from "./roofPaint.js";
import { terrainMaterial } from "./landscape.js";
import * as T from "three";

// Pool per geometry and render pass. Fade opacity changes continuously, so
// exact alpha is only a grouping key within a single frame.
export function createBatches(layer) {
  const pools = new Map();
  const paint = createRoofPaint();
  // Transparent batches sort by their shared center, which can put a distant
  // eave over a nearer slope. Resolve the visible roof skin before blending.
  const roofDepth = new T.MeshBasicMaterial({
    transparent: true,
    colorWrite: false,
    depthWrite: true,
  });
  const opaqueMaterial = new T.MeshStandardMaterial({
    roughness: 1,
    flatShading: true,
  });
  const finishes = {
    water: terrainMaterial("water", opaqueMaterial),
    path: terrainMaterial("path", opaqueMaterial),
  };
  const pixels = new Set([
    "shingle",
    "timber",
    "plank",
    "stone",
    "plaster",
    ...Object.keys(surfaces),
    "glass",
    "foliage",
  ]);
  for (const kind of pixels)
    finishes[kind] = pixelMaterial(kind, opaqueMaterial);
  const color = new T.Color();

  function clear() {
    layer.clear();
  }

  function slotFor(g, alpha, used, kind, painted) {
    const key = g.id + ":" + kind + (painted ? ":paint" : "");
    let pool = pools.get(key);
    if (!pool) {
      pool = { opaque: [], transparent: [] };
      pools.set(key, pool);
    }
    const transparent = alpha < 1;
    const slots = transparent ? pool.transparent : pool.opaque;
    const index = used.get(slots) || 0;
    used.set(slots, index + 1);
    if (!slots[index]) {
      const material =
        transparent || painted
          ? pixels.has(kind)
            ? pixelMaterial(kind, opaqueMaterial)
            : opaqueMaterial.clone()
          : finishes[kind] || opaqueMaterial;
      if (transparent)
        material.setValues({ transparent: true, depthWrite: false });
      slots[index] = {
        material,
        mesh: null,
        paintStart: painted ? paint.attach(material) : null,
      };
    }
    const slot = slots[index];
    if (transparent) slot.material.opacity = alpha;
    return slot;
  }

  function reserve(slot, g, n) {
    if (slot.mesh && slot.mesh.instanceMatrix.count >= n) return slot.mesh;
    slot.mesh?.dispose();
    const capacity = T.MathUtils.ceilPowerOfTwo(Math.max(n, 4));
    const mesh = new T.InstancedMesh(g, slot.material, capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor = new T.InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    mesh.userData = { ids: [], roofs: [], corners: [], walls: [] };
    mesh.receiveShadow = true;
    slot.mesh = mesh;
    return mesh;
  }

  function upload(attribute, n) {
    // Include all live rows: the renderer may have culled this batch and
    // skipped the previous upload. Never upload unused capacity.
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, n * attribute.itemSize);
    attribute.needsUpdate = true;
  }

  function populate(mesh, list, alpha) {
    const n = list.length;
    const { ids, roofs, corners, walls } = mesh.userData;
    const transforms = mesh.instanceMatrix.array,
      colors = mesh.instanceColor.array;
    let moved = mesh.count !== n,
      recolored = false;
    mesh.count = ids.length = roofs.length = corners.length = walls.length = n;
    mesh.castShadow = alpha > 0.6;
    for (let i = 0; i < n; i++) {
      const { mat, c, hit, roofHit } = list[i];
      ids[i] = hit;
      roofs[i] = roofHit;
      corners[i] = list[i].corner;
      walls[i] = list[i].wall;
      const values = mat.elements;
      const offset = i * 16;
      for (let j = 0; j < 16; j++) {
        const v = Math.fround(values[j]);
        if (transforms[offset + j] !== v) {
          transforms[offset + j] = v;
          moved = true;
        }
      }
      color.set(c);
      const k = i * 3;
      if (
        colors[k] !== Math.fround(color.r) ||
        colors[k + 1] !== Math.fround(color.g) ||
        colors[k + 2] !== Math.fround(color.b)
      ) {
        mesh.setColorAt(i, color);
        recolored = true;
      }
    }
    if (moved) {
      upload(mesh.instanceMatrix, n);
      // Three.js lazily recalculates these for thumbnails, culling and picking.
      mesh.boundingBox = null;
      mesh.boundingSphere = null;
    }
    if (recolored) upload(mesh.instanceColor, n);
  }

  function flush(cache) {
    if (layer.children.length) clear();
    const groups = new Map(),
      used = new Map(),
      active = [];
    for (const row of cache) {
      const key =
        row.g.id +
        "_" +
        row.alpha +
        "_" +
        row.finish +
        (row.roofPaint?.length ? ":paint" : "") +
        (row.alpha < 1 && row.roofHit ? ":fadeRoof" : "");
      let list = groups.get(key);
      if (!list) {
        list = [];
        groups.set(key, list);
      }
      list.push(row);
    }
    paint.reset();
    for (const list of groups.values()) {
      const { g, alpha, finish, roofPaint } = list[0];
      const slot = slotFor(g, alpha, used, finish, !!roofPaint?.length);
      if (slot.paintStart) slot.paintStart.value = paint.append(list);
      const mesh = reserve(slot, g, list.length);
      populate(mesh, list, alpha);
      const fadingRoof = alpha < 1 && !!list[0].roofHit;
      mesh.renderOrder = fadingRoof ? 2 : 0;
      if (fadingRoof) {
        const depth = (slot.depth ??= new T.InstancedMesh(g, roofDepth, 0));
        depth.instanceMatrix = mesh.instanceMatrix;
        depth.count = mesh.count;
        depth.boundingSphere = mesh.boundingSphere;
        depth.renderOrder = 1;
        layer.add(depth);
      }
      mesh.userData.finish = list[0].finish;
      layer.add(mesh);
      active.push(mesh);
    }
    paint.upload();
    return active;
  }

  function dispose() {
    clear();
    for (const { opaque, transparent } of pools.values()) {
      for (const slot of [...opaque, ...transparent]) {
        slot.mesh?.dispose();
        slot.depth?.dispose();
        if (slot.material.transparent || slot.paintStart)
          slot.material.dispose();
      }
    }
    for (const mat of Object.values(finishes)) mat.dispose();
    pools.clear();
    paint.dispose();
    opaqueMaterial.dispose();
    roofDepth.dispose();
  }
  return { clear, flush, dispose };
}
