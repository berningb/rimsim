import { weatherMaterial } from "./climate.js";
import * as T from "three";
import { cells, elevation } from "./terrainEdit.js";
import { createTerrainMask } from "./terrainSurface.js";

const vary =
  "varying vec3 earthPoint; varying vec3 earthFace; varying float depthBelow;\n";
const shading = `
  if (earthFace.y < .5) {
    float u = abs(earthFace.x) > .5 ? earthPoint.z : earthPoint.x;
    vec2 texel = floor(vec2(u,earthPoint.y)*16.);
    float grain = soilHash(texel);
    float clump = soilHash(floor(texel/vec2(3.,2.)));
    float band = soilHash(floor(texel/vec2(6.,4.)));
    vec3 ochre = mix(vec3(.22,.091,.046),vec3(.48,.235,.098),clump*.55+band*.45);
    float seam=step(.94,fract(depthBelow*2.0));
    ochre *= .86+floor(grain*4.)*.084-.095*seam;
    if(grain>.95) ochre=mix(ochre,vec3(.61,.39,.21),.55);
    float turf = (1.+floor(soilHash(vec2(texel.x,5.))*2.))/16.;
    if(depthBelow<turf) ochre=mix(vec3(.13,.25,.043),vec3(.32,.46,.094),clump);
    else if(depthBelow<turf+.06) ochre*=.65;
    diffuseColor.rgb = ochre*mix(1.,.64,smoothstep(.1,2.,depthBelow));
  }
`;
function soilMaterial() {
  const mat = new T.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        "#include <uv_vertex>",
        `
   #include <uv_vertex>
   earthPoint = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   earthFace = normal;
   depthBelow = (1.-position.y)*instanceMatrix[1].y;
   vMapUv = earthPoint.xz/16.;
 `,
      );
    s.fragmentShader =
      vary +
      `
 float soilHash(vec2 v){
  vec3 n=fract(v.xyx*vec3(.1031,.11369,.13787));
  n+=dot(n,n.yzx+19.19);
  return fract((n.x+n.y)*n.z);
 }
 ` +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n" + shading,
      );
  };
  return weatherMaterial(mat, "soil");
}
export function earthLayer(world) {
  const mask = createTerrainMask(),
    mat = soilMaterial(),
    transform = new T.Matrix4();
  let mesh,
    source = null,
    list = [],
    dirty = true;
  const invalidate = () => {
    dirty = true;
  };
  function update(m, block, map) {
    if (mat.map !== map) {
      mat.map = map;
      mat.needsUpdate = true;
    }
    if (!dirty && source === m.heights) return list;
    source = m.heights;
    dirty = false;
    list = cells(m);
    mask.update(list);
    if (!list.length) {
      if (mesh) mesh.visible = false;
      return list;
    }
    const columns = new Map(list.map((t) => [[t.x, t.z].join(), t]));
    const sides = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    // Add the undisturbed rim of pits so their exposed faces also show soil.
    for (const t of list)
      if (t.y < 0)
        for (const [dx, dz] of sides) {
          const x = t.x + dx,
            z = t.z + dz;
          if (!columns.has([x, z].join()))
            columns.set([x, z].join(), { x, z, y: 0 });
        }
    if (!mesh || mesh.instanceMatrix.count < columns.size) {
      if (mesh) {
        world.remove(mesh);
        mesh.dispose();
      }
      mesh = new T.InstancedMesh(
        block,
        mat,
        T.MathUtils.ceilPowerOfTwo(Math.max(32, columns.size)),
      );
      mesh.castShadow = mesh.receiveShadow = true;
      world.add(mesh);
    }
    mesh.visible = true;
    mesh.count = 0;
    for (const { x, y, z } of columns.values()) {
      let low = y - 0.25;
      for (const [dx, dz] of sides)
        low = Math.min(low, elevation(m, x + dx, z + dz) - 0.02);
      const top = y === 0 ? -0.014 : y - 0.01;
      mesh.setMatrixAt(
        mesh.count++,
        transform.makeScale(1, top - low, 1).setPosition(x, low, z),
      );
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = mesh.boundingBox = null;
    return list;
  }
  return { update, invalidate, attach: mask.attach };
}
// Traverse just the columns between the height limits, nearest first.
export function groundPoint(m, ray) {
  const { origin: o, direction: d } = ray;
  const start = (-o.y + 3) / d.y,
    end = (-o.y - 3) / d.y;
  const p = new T.Vector3();
  for (let t = start; t <= end + 1e-5;) {
    ray.at(t, p);
    const y = elevation(m, p.x, p.z);
    const boundary = (coord, dir) =>
      Math.abs(dir) < 1e-9
        ? Infinity
        : ((dir > 0 ? Math.floor(coord) + 1 : Math.floor(coord)) - coord) / dir;
    const next = t + Math.min(boundary(p.x, d.x), boundary(p.z, d.z));
    const top = (y - o.y) / d.y;
    if (top <= next) {
      ray.at(Math.max(t, top), p);
      p.y = y;
      return p;
    }
    t = next + 0.00001;
  }
  return ray.at(-o.y / d.y, p);
}
