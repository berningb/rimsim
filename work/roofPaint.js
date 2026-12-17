import * as T from "three";
import { surfaceAtlas } from "./pixelMaterials.js";

// One linear atlas for the batch layer. Each painted instance has two header
// texels; all courses on the same roof point to the same grid of colors.
const lookup = /* glsl */ `
uniform highp sampler2D roofAtlas;
varying vec2 roofXZ;
flat varying vec4 roofGrid;
flat varying int roofOffset;
vec4 roofRead(int i) {
  int width = textureSize(roofAtlas, 0).x;
  return texelFetch(roofAtlas, ivec2(i % width, i / width), 0);
}
`;

export function createRoofPaint() {
  const atlas = { value: null };
  const grids = new Map();
  const color = new T.Color();
  const data = [];

  function reset() {
    grids.clear();
    data.length = 0;
  }

  function grid(tiles) {
    if (grids.has(tiles)) return grids.get(tiles);
    let x = Infinity,
      z = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    for (const t of tiles) {
      x = Math.min(x, t.x);
      z = Math.min(z, t.z);
      right = Math.max(right, t.x);
      bottom = Math.max(bottom, t.z);
    }
    const w = Math.round(right - x) + 1,
      d = Math.round(bottom - z) + 1;
    const start = data.length;
    data.length += w * d * 4;
    data.fill(0, start);
    for (const t of tiles) {
      const i = start + 4 * (Math.round(t.x - x) + w * Math.round(t.z - z));
      color.setHex(t.color).toArray(data, i);
      // 0 is unpainted. 1 retains the original finish. 2+ selects a layer.
      data[i + 3] = 1 + (t.texture || 0);
    }
    const header = [x - 0.5, z - 0.5, w, d, start / 4, 0, 0, 0];
    grids.set(tiles, header);
    return header;
  }

  function append(list) {
    const start = data.length;
    data.length += list.length * 8;
    for (let i = 0; i < list.length; i++) {
      const header = grid(list[i].roofPaint);
      for (let j = 0; j < 8; j++) data[start + i * 8 + j] = header[j];
      const pivot = list[i].paintPivot;
      if (pivot) {
        data[start + i * 8 + 5] = pivot.x;
        data[start + i * 8 + 6] = pivot.z;
        data[start + i * 8 + 7] = 1;
      }
    }
    return start / 4;
  }

  function upload() {
    if (!data.length) return;
    let buffer = atlas.value?.image.data;
    if (!buffer || buffer.length < data.length) {
      const side = T.MathUtils.ceilPowerOfTwo(Math.sqrt(data.length / 4));
      buffer = new Float32Array(side * side * 4);
      atlas.value?.dispose();
      atlas.value = new T.DataTexture(
        buffer,
        side,
        side,
        T.RGBAFormat,
        T.FloatType,
      );
    } else if (data.every((v, i) => Math.fround(v) === buffer[i])) return;
    buffer.set(data);
    atlas.value.needsUpdate = true;
  }

  function attach(material) {
    const start = { value: 0 };
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "-roof-paint";
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.roofAtlas = atlas;
      shader.uniforms.hearthSurfaces = surfaceAtlas;
      shader.uniforms.roofStart = start;
      shader.vertexShader =
        lookup +
        "uniform int roofStart;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
          #include <project_vertex>
          int header = roofStart + 2 * gl_InstanceID;
          roofGrid = roofRead(header);
          vec4 placement = roofRead(header + 1);
          roofOffset = int(placement.x);
          roofXZ = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xz;
          if (placement.w > 0.) {
            vec2 p = roofXZ - placement.yz;
            roofXZ = placement.yz + vec2(p.x + p.y, p.y - p.x) * 0.70710678118;
          }
        `,
        );
      shader.fragmentShader =
        lookup +
        "#define HEARTH_SURFACE_CELLS\nuniform highp sampler2DArray hearthSurfaces;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
          #include <color_fragment>
          bool hearthCustomSurface = false;
          {
            // Flat roofs and floors use one continuous metre grid, even
            // across separate plank and flashing instances. Sloped courses
            // share their local origin on the ridge.
            vec2 surfaceUV = roofXZ;
            ${
              material.userData.hearthProjection === "shingle"
                ? `
              vec3 normalSlope = abs(cross(dFdx(vCraftPoint), dFdy(vCraftPoint)));
              if (normalSlope.y > 0.001 * length(normalSlope)) {
                bool alongZ = normalSlope.x > normalSlope.z;
                vec2 slope = alongZ ? vCraftPoint.zx : vCraftPoint.xz;
                surfaceUV = vec2(slope.x, abs(slope.y) * length(normalSlope) / normalSlope.y);
              }
            `
                : ""
            }
            surfaceUV /= 6.0;
            vec2 gradX = dFdx(surfaceUV), gradY = dFdy(surfaceUV);
            ivec2 cell = ivec2(floor(roofXZ - roofGrid.xy));
            if (all(greaterThanEqual(cell, ivec2(0))) &&
                all(lessThan(cell, ivec2(roofGrid.zw)))) {
              vec4 tint = roofRead(roofOffset + cell.x + cell.y * int(roofGrid.z));
              if (tint.a > 0.) diffuseColor.rgb = tint.rgb;
              if (tint.a >= 2.) {
                hearthCustomSurface = true;
                vec3 sampleUV = vec3(surfaceUV, tint.a - 2.);
                diffuseColor.rgb *= textureGrad(hearthSurfaces, sampleUV, gradX, gradY).rgb * (255./128.);
              }
            }
          }
        `,
        );
    };
    return start;
  }

  return {
    reset,
    append,
    upload,
    attach,
    dispose: () => atlas.value?.dispose(),
  };
}
