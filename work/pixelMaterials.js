import { weatherMaterial } from "./climate.js";
import { surfaces } from "./wallCatalog.js";
import { surfaceURLs } from "./surfaceCatalog.js";
import {
  DataArrayTexture,
  DataTexture,
  Texture,
  RepeatWrapping,
  NearestFilter,
  LinearMipMapLinearFilter,
} from "three";

// PhotoCraft masters export neutral RGB multiplier maps. Decode once before
// the library renders, keeping PNG row zero at the top of a wall course.
export const wallImages = new Map();
export const surfaceAtlas = { value: null };
async function loadSurfaces() {
  const images = await Promise.all(
    surfaceURLs.map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      wallImages.set(src, img);
      return img;
    }),
  );
  const { width, height } = images[0];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  const stride = width * height * 4;
  const pixels = new Uint8Array(stride * images.length);
  for (const [i, img] of images.entries()) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    pixels.set(ctx.getImageData(0, 0, width, height).data, i * stride);
  }
  const map = new DataArrayTexture(pixels, width, height, images.length);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = NearestFilter;
  map.minFilter = LinearMipMapLinearFilter;
  map.needsUpdate = true;
  surfaceAtlas.value = map;
}
export const wallsReady = Promise.all([
  loadSurfaces(),
  ...Object.entries(surfaces).map(async ([key, src]) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    wallImages.set(key, img);
  }),
]);
function wallMap(key) {
  const texture = new Texture();
  texture.flipY = false;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = LinearMipMapLinearFilter;
  wallsReady.then(() => {
    texture.image = wallImages.get(key);
    texture.needsUpdate = true;
  });
  return texture;
}

// Each stamp paints a linear-light tint (128 = neutral) and a little warm
// reflected light in alpha. Wrap the brush itself so chipped edges and knots
// crossing a tile boundary survive both repetition and mip generation.
function paint(kind) {
  const size = 256;
  const data = new Uint8ClampedArray(size * size * 4);
  let seed = 7919;
  const roll = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * seed) / 4294967296);
  };
  function mark(x, y, w, h, v, warm = 0, light = 0) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const k = ((j & 255) * size + (i & 255)) * 4;
        data[k] = v + warm;
        data[k + 1] = v;
        data[k + 2] = v - warm;
        data[k + 3] = light;
      }
  }
  mark(0, 0, size, size, 128);
  if (kind === "shingle") {
    // Work down from the ridge. Each course has a two-step drip edge,
    // a recessed lap, and a different profile on the fired edge.
    mark(0, 0, size, size, 51, -9);
    for (let y = 0; y < size; y += 8)
      for (let i = 0; i < size; i += 16) {
        const x = i + (y % 16 ? 8 : 0),
          v = 113 + roll(6) * 9,
          t = roll(17) - 8;
        const nick = roll(4),
          left = 1 + roll(3),
          right = 1 + roll(3);
        mark(x + 1, y, 15, 1, 71, -6);
        mark(x + 1, y + 1, 15, 5, v, t);
        mark(x + 1, y + 1, 15, 1, v - 28, t - 4);
        mark(x + 2, y + 2, 3, 4, v + 16, t + 4);
        mark(x + 13, y + 1, 3, 5, v - 19, t - 3);
        mark(x + 15, y + 1, 1, 5, v - 40, t - 5);
        mark(x + 1, y + 2, 1, 3, v + 32, t + 5, 5);
        mark(x + left, y + 6, 16 - left - right, 1, v + 21, t + 7, 4);
        mark(x + left + 1, y + 7, 14 - left - right, 1, 74, -5);
        mark(x + left + 1, y + 6, 3 + roll(6), 1, v + 46, t + 6, 11);
        if (nick === 1) mark(x + 9, y + 5, 2, 2, v - 30, t - 4);
        if (nick === 2) mark(x + 6, y + 2, 2, 3, v - 18, t);
        if (nick === 3) mark(x + 10, y + 3, 2, 1, v + 26, t + 5, 6);
      }
  }
  if (kind === "stone" || kind === "plaster") {
    const wall = kind !== "stone";
    mark(0, 0, size, size, wall ? 126 : 66, -6);
    if (wall)
      for (let i = 0; i < 220; i++) {
        const x = roll(size),
          y = roll(size),
          v = roll(2) ? 134 : 117;
        mark(x, y, 5 + roll(10), 3, v, 2);
        mark(x + 3, y - 2, 5, 2, v, 2);
      }
    function block(x, y, w, h) {
      const v = wall ? 67 + roll(22) : 106 + roll(7) * 9,
        t = wall ? 41 : roll(16) - 8;
      mark(x + 1, y + 1, w - 1, h - 2, v, t);
      mark(x + 2, y + 1, w - 4, 1, v + 29, t + 5, 5);
      mark(x + 1, y + 2, 1, h - 4, v + 16, t + 3);
      mark(x + w - 2, y + 2, 2, h - 3, v - 21, t - 4);
      mark(x + 2, y + h - 1, w - 4, 1, v - 31, t - 5);
      mark(x + 3 + roll(w - 7), y + 2, 3, 1, v + 14, t);
      if (!wall) {
        mark(x + 3 + roll(6), y + h - 4, 6, 2, v - 12, t);
        mark(x + w - 6, y + h - 5, 4, 4, v - 21, t - 3);
        mark(x + w - 7, y + h - 4, 2, 2, v - 21, t - 3);
      }
    }
    if (wall)
      for (let i = 0; i < 8; i++) {
        const x = roll(size),
          y = roll(size);
        block(x, y, 13, 6);
        block(x + 13, y, 11, 6);
        block(x + 6, y + 6, 12, 6);
        mark(x, y, 4, 2, 119);
        mark(x + 15, y + 10, 5, 2, 126);
        mark(x - 5, y + 5, 3, 2, 91, 15);
      }
    else
      for (let y = 0; y < size; y += 16) {
        const offset = roll(32);
        for (let x = offset; x < offset + size; x += 64) {
          const w = 24 + roll(17);
          block(x, y, w, 16);
          block(x + w, y, 64 - w, 16);
        }
      }
  }
  if (kind === "timber" || kind === "plank") {
    const boards = kind === "plank";
    for (let y = 0; y < size; y += 8) {
      const v = 115 + roll(28);
      mark(0, y, size, 8, v, 2);
      if (boards) {
        mark(0, y, size, 1, 64, -5);
        mark(0, y + 1, size, 1, v + 25, 6, 3);
        const joint = roll(128);
        for (let j = joint; j < size; j += 128) {
          mark(j, y, 1, 8, 69, -4);
          mark(j + 2, y + 3, 2, 2, 80);
        }
      }
      for (let i = 0; i < 14; i++) {
        const x = roll(size),
          py = y + 2 + roll(5),
          w = 6 + roll(22);
        const shade = roll(3) ? v - 25 : v + 30;
        mark(x, py, w, 1, shade, shade > v ? 8 : -2);
        mark(x + w, py - 1, 3 + roll(9), 1, shade, 3);
      }
      const x = roll(size);
      mark(x, y + 3, 9, 3, v - 28);
      mark(x + 2, y + 4, 5, 1, 61, -4);
      mark(x + 1, y + 2, 8, 1, v + 32, 7, 5);
      mark(x - 6, y + 3, 6, 1, v + 32, 7);
    }
  }
  if (kind === "glass") {
    for (let y = 0; y < size; y += 32)
      for (let x = 0; x < size; x += 32) {
        mark(x, y, 32, 32, 116 + roll(19), -6);
        for (let j = 0; j < 32; j++) {
          const k = x + 22 - j;
          mark(k, y + j, 4, 1, 145, -5, 30);
          mark(k + 6, y + j, 1, 1, 156, -5, 44);
        }
      }
    for (let i = 0; i < size; i += 16) {
      mark(i, 0, 1, size, 81, -2);
      mark(0, i, size, 1, 81, -2);
      mark(i + 1, 0, 1, size, 142, -5, 12);
    }
  }
  if (kind === "foliage") {
    mark(0, 0, size, size, 87, -14);
    for (let i = 0; i < 950; i++) {
      const x = roll(size),
        y = roll(size),
        v = 94 + roll(5) * 15;
      mark(x, y, 10, 6, v, -5);
      mark(x + 2, y - 2, 6, 10, v, -5);
      for (let j = 0; j < 4; j++) {
        const a = x + roll(10),
          b = y + roll(7);
        mark(a, b, 5, 3, v - 24, -8);
        mark(a + 1, b - 1, 4, 3, v + 12, 7);
        mark(a + 2, b - 2, 3, 2, v + 36, 18, 5);
      }
    }
  }
  const texture = new DataTexture(new Uint8Array(data.buffer), size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = NearestFilter;
  texture.minFilter = LinearMipMapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const tiles = new Map();
const varyings = /* glsl */ `
varying vec3 vCraftPoint;
varying vec3 vCraftScale;
`;
const projections = {
  // Both roof slopes share a ridge. Measure across the slope in local
  // metres, without depending on the origin height of each Sculta course.
  shingle: `if (n.y > .001*length(n)) {
      float across = abs(side ? p.x : p.z);
      uv = vec2(side ? p.z : p.x, across*length(n)/max(n.y,1.e-10));
    }`,
  timber: `if (s.y > max(s.x,s.z)) {
      if (!top) uv = vec2(p.y,side ? p.z : p.x);
    } else if (s.z>s.x) {
      if (top || side) uv=vec2(p.z,top ? p.x : p.y);
    } else if (top || !side) uv=vec2(p.x,top ? p.z : p.y);`,
  foliage: `uv += vec2(p.y*.32,p.x*.19+p.z*.14);`,
};
export function pixelMaterial(kind, baseMaterial) {
  const wall = kind.startsWith("wall");
  const material = baseMaterial.clone();
  material.userData.hearthProjection = kind;
  let tile = tiles.get(kind);
  if (!tile)
    tiles.set(
      kind,
      (tile = { texture: wall ? wallMap(kind) : paint(kind), users: 0 }),
    );
  tile.users++;
  function release() {
    material.removeEventListener("dispose", release);
    if (--tile.users === 0) {
      tile.texture.dispose();
      tiles.delete(kind);
    }
  }
  material.addEventListener("dispose", release);
  material.customProgramCacheKey = () =>
    "hearth-pixel-" + (wall ? "wall" : kind);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hearthTile = { value: tile.texture };
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      #include <project_vertex>
      #ifdef USE_INSTANCING
        mat3 basis=mat3(instanceMatrix);
      #else
        mat3 basis=mat3(modelMatrix);
      #endif
      vCraftScale=vec3(length(basis[0]),length(basis[1]),length(basis[2]));
      ${
        wall
          ? `
        // Match the courses across separate lintel, sill and jamb meshes.
        vec4 wallPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wallPoint=instanceMatrix*wallPoint;
        #endif
        vCraftPoint=(modelMatrix*wallPoint).xyz;
      `
          : "vCraftPoint=position*vCraftScale;"
      }
    `,
      );
    shader.fragmentShader =
      varyings +
      "uniform sampler2D hearthTile;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      {
        vec3 p=vCraftPoint, s=vCraftScale;
        vec3 n=abs(cross(dFdx(p),dFdy(p)));
        bool top=n.y>max(n.x,n.z);
        bool side=n.x>n.z;
        vec2 uv=top ? p.xz : vec2(side?p.z:p.x,-p.y);
        ${projections[kind] || ""}
        vec4 dye=texture2D(hearthTile,uv/${wall ? "6.0" : "8.0"});
        ${wall ? "dye.a=0.;" : ""}
        #ifdef HEARTH_SURFACE_CELLS
        if (!hearthCustomSurface)
        #endif
          diffuseColor.rgb=diffuseColor.rgb*dye.rgb*(255./128.)+dye.a*vec3(1.,.83,.58);
      }
    `,
      );
  };
  if (kind === "foliage" || kind === "shingle") weatherMaterial(material, kind);
  return material;
}
