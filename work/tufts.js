import { weatherMaterial } from "./climate.js";
import * as T from "three";
import { parts } from "./shape.js";
export function scatter(scene, blades) {
  const groups = blades.map((a) => {
    const mesh = new T.InstancedMesh(
      a.geometry,
      new T.MeshStandardMaterial({
        color: parseInt(a.name.split("_")[1], 16),
        roughness: 1,
      }),
      16384,
    );
    mesh.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying float stemHeight;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
      stemHeight=(instanceMatrix * vec4(transformed,1.)).y / length(instanceMatrix[1].xyz);`,
        );
      shader.fragmentShader =
        "varying float stemHeight;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      diffuseColor.rgb*=mix(vec3(.16,.42,.43),vec3(.76,1.03,.85),step(.046,stemHeight));
      diffuseColor.rgb+=step(.092,stemHeight)*vec3(.24,.19,.036);`,
        );
    };
    weatherMaterial(mesh.material, "grass");
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, local: a.matrix };
  });
  let last = "",
    lastCells,
    lastU,
    lastV,
    terrain = new Uint8Array(66 * 66),
    previous = new Uint8Array(66 * 66),
    occupied = new Uint8Array(66 * 66);
  const view = new T.Matrix4(),
    scaling = new T.Vector3();
  const mat = new T.Matrix4(),
    tmp = new T.Matrix4();
  return (m, cx, cz, cam, cells) => {
    // Stable per-cell detail depends on orthographic zoom, never on input or yaw.
    // Fade tiny foreground blades out before the visible ground outgrows their patch.
    const magnification = (29 * cam.zoom) / (cam.top - cam.bottom);
    const bladeScale = Math.min(1, Math.max(0, (magnification - 0.58) / 0.35));
    for (const g of groups) g.mesh.visible = bladeScale > 0;
    if (!bladeScale) return;
    const detail = Math.max(
      0,
      Math.min(1, ((29 * cam.zoom) / (cam.top - cam.bottom) - 1) / 1.45),
    );
    const u = Math.floor(cx / 8) * 8,
      v = Math.floor(cz / 8) * 8;
    view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const a = view.elements;
    const key = [u, v, ...a].join(",");
    // One cell around the patch affects how close to buildings grass may grow.
    function block(x, z, w, d) {
      const x0 = Math.max(0, Math.floor(x - w / 2 + 0.01) - u + 29),
        x1 = Math.min(65, Math.floor(x + w / 2 - 0.01) - u + 29);
      const z0 = Math.max(0, Math.floor(z - d / 2 + 0.01) - v + 29),
        z1 = Math.min(65, Math.floor(z + d / 2 - 0.01) - v + 29);
      if (z1 < z0) return;
      for (let i = x0; i <= x1; i++)
        occupied.fill(1, i * 66 + z0, i * 66 + z1 + 1);
    }
    // Cache the terrain part separately so orbiting does not scan the map.
    if (cells !== lastCells || u !== lastU || v !== lastV) {
      occupied.fill(0);
      for (const t of cells || []) block(t.x, t.z, 1, 1);
      terrain.set(occupied);
      lastCells = cells;
      lastU = u;
      lastV = v;
    } else occupied.set(terrain);
    for (const b of m.b) for (const t of parts(b, 0)) block(t.x, t.z, t.w, t.d);
    for (const t of m.sand || []) block(t.x, t.z, 1, 1);
    for (const t of m.drops || []) block(t.x, t.z, 1, 1);
    for (const t of m.water || []) block(t.x, t.z, 1, 1);
    for (const t of m.p)
      if (!t.parent) {
        const w = t.type === "path" ? 2 : 1;
        block(t.x, t.z, w, w);
      }
    if (last === key && previous.every((v, i) => v === occupied[i])) return;
    last = key;
    previous.set(occupied);
    // Conservative clip-space margin includes the full cell, stems and shadows.
    const clipX = 1 + 2 * (Math.abs(a[0]) + Math.abs(a[8]));
    const clipY = 1 + 2 * (Math.abs(a[1]) + Math.abs(a[9]) + Math.abs(a[5]));
    let n = 0;
    for (let x = u - 28; x < u + 36; x++)
      for (let z = v - 28; z < v + 36; z++) {
        const cell = (x - u + 29) * 66 + z - v + 29;
        if (
          occupied[cell] ||
          Math.abs(a[0] * x + a[8] * z + a[12]) > clipX ||
          Math.abs(a[1] * x + a[9] * z + a[13]) > clipY
        )
          continue;
        let seed = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ 76239;
        const rnd = () => {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;
          return (seed >>> 0) / 4294967296;
        };
        rnd();
        const patch =
          0.5 +
          0.25 * Math.sin(x * 1.17 + z * 0.56) +
          0.25 * Math.cos(z * 1.31 - x * 0.47);
        if (rnd() > 0.12 + 0.71 * patch) continue;
        const padding =
          occupied[cell + 1] ||
          occupied[cell - 1] ||
          occupied[cell + 66] ||
          occupied[cell - 66]
            ? 0.4
            : 0.065;
        const px = x + padding + rnd() * (1 - 2 * padding),
          pz = z + padding + rnd() * (1 - 2 * padding);
        const height = bladeScale * (1.28 + patch * 0.87 + 1.15 * rnd());
        const rank = (Math.imul(seed, 0x9e3779b1) >>> 0) / 4294967296;
        if (rank > 0.56 + 0.44 * detail) continue;
        const full = 3 + Math.floor(2 * rnd());
        const count = 1 + Math.floor((full - 1) * detail + rank);
        for (let k = 0; k < count; k++) {
          const angle = k * 2.4,
            radius = k === 0 ? 0 : 0.12 + 0.07 * rnd();
          let size = k === 0 ? height : height * (0.5 + 0.37 * rnd());
          mat
            .makeRotationY(rnd() * 6.283)
            .scale(scaling.set(size * 1.18, size, size * 1.18))
            .setPosition(
              px + radius * Math.cos(angle),
              -0.011,
              pz + radius * Math.sin(angle),
            );
          for (const g of groups)
            g.mesh.setMatrixAt(n, tmp.multiplyMatrices(mat, g.local));
          n++;
        }
      }
    for (const g of groups) {
      g.mesh.count = n;
      const attr = g.mesh.instanceMatrix;
      attr.clearUpdateRanges();
      if (n) attr.addUpdateRange(0, n * 16);
      attr.needsUpdate = true;
    }
  };
}
