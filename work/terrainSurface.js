import * as T from "three";

// Store exact signed tile coordinates in an open-addressed table. Two distant
// edits cost the same as two adjacent ones, regardless of the camera position.
const empty = 2147483647;
const fragment = /* glsl */ `
varying vec2 meadowXZ;
uniform highp isampler2D meadowMask;
uniform vec4 meadowBounds;
bool editedMeadow() {
  if (any(lessThan(meadowXZ, meadowBounds.xy)) ||
      any(greaterThanEqual(meadowXZ, meadowBounds.zw))) return false;
  ivec2 cell = ivec2(floor(meadowXZ));
  int side = textureSize(meadowMask, 0).x;
  int mask = side * side - 1;
  uint key = uint(cell.x) * 73856093u ^ uint(cell.y) * 19349663u;
  int slot = int(key & uint(mask));
  for (int i = 0; i <= mask; i++) {
    ivec2 entry = texelFetch(meadowMask, ivec2(slot % side, slot / side), 0).rg;
    if (entry.x == 2147483647) return false;
    if (all(equal(entry, cell))) return true;
    slot = (slot + 1) & mask;
  }
  return false;
}
`;

export function createTerrainMask() {
  const bounds = new T.Vector4(0, 0, 0, 0);
  const texture = { value: null };
  const hooks = new WeakMap();
  let previous;
  function update(cells = []) {
    if (cells === previous) return;
    previous = cells;
    // Keep at least half the slots empty. A power of two permits identical
    // 32-bit wraparound in JS and GLSL, including for negative coordinates.
    const side = T.MathUtils.ceilPowerOfTwo(
      Math.sqrt(Math.max(1, cells.length * 2)),
    );
    if (texture.value?.image.width !== side) {
      texture.value?.dispose();
      texture.value = new T.DataTexture(
        new Int32Array(side * side * 2),
        side,
        side,
        T.RGIntegerFormat,
        T.IntType,
      );
    }
    const data = texture.value.image.data;
    const mask = side * side - 1;
    data.fill(empty);
    bounds.set(empty, empty, -empty, -empty);
    for (const t of cells) {
      const x = Math.floor(t.x),
        z = Math.floor(t.z);
      bounds.x = Math.min(bounds.x, x);
      bounds.y = Math.min(bounds.y, z);
      bounds.z = Math.max(bounds.z, x + 1);
      bounds.w = Math.max(bounds.w, z + 1);
      let slot = (Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) & mask;
      while (data[2 * slot] !== empty) slot = (slot + 1) & mask;
      data[2 * slot] = x;
      data[2 * slot + 1] = z;
    }
    texture.value.needsUpdate = true;
  }
  update();

  function attach(material) {
    const compile = material.onBeforeCompile;
    if (hooks.get(material) === compile) return;
    // meadow() replaces its UV callback on grid changes. Rewrap that new
    // callback without chaining additional cache keys on each toggle.
    if (!hooks.has(material)) {
      const key = material.customProgramCacheKey();
      material.customProgramCacheKey = () => key + "-terrain-mask";
    }
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.meadowMask = texture;
      shader.uniforms.meadowBounds = { value: bounds };
      shader.vertexShader =
        "varying vec2 meadowXZ;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
        meadowXZ = (modelMatrix * vec4(transformed, 1.)).xz;`,
        );
      shader.fragmentShader =
        fragment +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        if (editedMeadow()) discard;`,
        );
    };
    hooks.set(material, material.onBeforeCompile);
    material.needsUpdate = true;
  }
  return { attach, update, dispose: () => texture.value?.dispose() };
}
