import { pixelPass } from "./pixelPass.js";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const accents = {
  woodstove: /_(ff7321|ffd261|ce4120)_/i,
  lantern: /_core/,
  lamp: /_ffda82_/,
  crate: /_d89a5c_/,
  bush: /_(ffaf42|fff2d6)_/,
  flowers: /_f[0-9a-f]{5}_|_eb7955_/,
  vase: /_f[0-9a-f]{5}_|_efbd6f_/,
  bowl: /_(d6452a|ed5429|f59630|fdb130|ff8431)_/,
  mug: /_5e3528_/,
  plant: /_8faf52_/,
  well: /_6ba2ad_/,
  lily: /_ff[0-9a-f]{4}_/,
  shelf: /_(518787|c99236|d86345)_/,
  stove: /_212e39_/,
};
const palette = {
  amber: [0xffa445, 0xffe59b],
  cyan: [0x13eaff, 0x76ffff],
  rose: [0xff347e, 0xff84ba],
};
function accent(kind, part, tone) {
  if (!Object.hasOwn(palette, tone) || !accents[kind]?.test(part.name)) return;
  if (kind === "crate" && part.position.y < 0.5) return;
  return "emit:" + tone + ":" + kind;
}

// Alpha holds inverse emission. Depth testing clips light to visible parts.
// Translucent foreground objects attenuate emission through ordinary blending.
function luminousGlass(tone) {
  const mat = new T.MeshBasicMaterial();
  mat.customProgramCacheKey = () => "hearth-glow-" + tone;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.core = {
      value: new T.Color(palette[tone]?.[1] ?? 0xffe59b),
    };
    shader.fragmentShader =
      "uniform vec3 core;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        tone
          ? `gl_FragColor = vec4(core*(.86+.14*diffuseColor.g),0.);`
          : `float light = smoothstep(.11,.52,diffuseColor.g);
       vec3 amber = mix(vec3(1.,.43,.085),vec3(1.,.82,.34),light);
       gl_FragColor = vec4(amber, .35*(1.-light));`,
      );
  };
  return mat;
}
function screen(uniforms, code) {
  return new FullScreenQuad(
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy,0.,1.); }`,
      fragmentShader: "varying vec2 coord;\n" + code,
    }),
  );
}

export function createDusk(renderer, world, sun, sky) {
  const day = {
    sun: sun.color.clone(),
    direct: sun.intensity,
    sky: sky.color.clone(),
    ground: sky.groundColor.clone(),
    fill: sky.intensity,
  };
  const glass = luminousGlass();
  const custom = Object.fromEntries(
    Object.keys(palette).map((t) => [t, luminousGlass(t)]),
  );
  const originals = new Map();
  const lights = Array.from(
    { length: 6 },
    () => new T.PointLight(0xffa445, 0, 5.6, 2),
  );
  const bulbs = new Map();
  const point = new T.Vector3(),
    transform = new T.Matrix4();
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const mask = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const frame = { value: target.texture };
  // Assign colour before filtering to keep adjacent sources independent.
  const extract = screen(
    { frame },
    `
    uniform sampler2D frame;
    vec3 sampleCore(ivec2 p) {
      vec4 c = texelFetch(frame,min(p,textureSize(frame,0)-1),0);
      vec3 hue = c.r < .38 ? vec3(.005,.86,1.) :
                 c.g < .32 ? vec3(1.,.035,.28) : vec3(1.,.4,.08);
      return hue*(1.-c.a);
    }
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy)*2;
      gl_FragColor = vec4(.25*(sampleCore(p)+sampleCore(p+ivec2(1,0))+
                   sampleCore(p+ivec2(0,1))+sampleCore(p+ivec2(1,1))),1.);
    }`,
  );
  const pass = screen(
    {
      frame,
      mask: { value: mask.texture },
      radius: { value: 1 },
      sceneDepth: { value: target.depthTexture },
      pixelated: { value: false },
      depthThreshold: { value: 0 },
      hasGlow: { value: false },
    },
    `
    ${pixelPass}
    uniform sampler2D frame,mask;
    uniform bool hasGlow;
    uniform float radius;
    vec3 veil(vec2 uv,float size) {
      float lod = max(0.,log2(.5*size));
      vec2 d = size*.46 / vec2(textureSize(frame,0));
      vec2 e = vec2(d.x,-d.y);
      return .25*(textureLod(mask,uv+d,lod).rgb +
                  textureLod(mask,uv-d,lod).rgb +
                  textureLod(mask,uv+e,lod).rgb +
                  textureLod(mask,uv-e,lod).rgb);
    }
    void main() {
      vec2 resolution=vec2(textureSize(frame,0));
      vec2 uv=pixelated?(floor(coord*resolution)+.5)/resolution:coord;
      vec3 rgb=texture2D(frame,uv).rgb;
      if(hasGlow){
        vec3 halo=.4*veil(uv,radius*.34)+.65*veil(uv,radius)+.72*veil(uv,radius*2.1);
        rgb+=(1.-rgb)*min(halo,vec3(1.));
      }
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
      if(pixelated) gl_FragColor.rgb=pixelColor(gl_FragColor.rgb,rim(uv,1./resolution));
    }`,
  );
  const size = new T.Vector2();
  let enabled = false,
    pixels = 0;
  function setPixels(n) {
    pixels = n === 2 || n === 3 ? n : 0;
    if (!pixels && !originals.size) target.setSize(1, 1);
  }

  function reset() {
    for (const [mesh, mat] of originals) mesh.material = mat;
    originals.clear();
    bulbs.clear();
  }

  function set(on) {
    enabled = on;
    sun.color.set(on ? 0xb6bbff : day.sun);
    sun.intensity = on ? 0.82 : day.direct;
    sky.color.set(on ? 0x8296ef : day.sky);
    sky.groundColor.set(on ? 0xb782aa : day.ground);
    sky.intensity = on ? 0.91 : day.fill;
  }

  function collect(meshes) {
    for (const mesh of meshes) {
      if (mesh.material.transparent || !mesh.count) continue;
      const finish = mesh.userData.finish;
      const override = finish?.startsWith("emit:");
      if (
        !override &&
        !(enabled && (finish === "glass" || finish === "lantern"))
      )
        continue;
      const [, tone, kind] = override
        ? finish.split(":")
        : ["", "amber", "lamp"];
      originals.set(mesh, mesh.material);
      mesh.material = override ? custom[tone] : glass;
      if (finish === "glass") continue;
      const geo = mesh.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      geo.boundingBox.getCenter(point);
      for (let i = 0; i < mesh.count; i++) {
        const key = mesh.userData.ids[i];
        let bulb = bulbs.get(key);
        if (!bulb) {
          bulb = { pos: new T.Vector3(), count: 0, tone, kind, override };
          bulbs.set(key, bulb);
        }
        mesh.getMatrixAt(i, transform);
        bulb.pos.add(point.clone().applyMatrix4(transform));
        bulb.count++;
      }
    }
    for (const b of bulbs.values()) {
      b.pos.divideScalar(b.count);
      if (b.kind !== "lamp") b.pos.y += 0.28;
    }
    if (bulbs.size && !lights[0].parent) world.add(...lights);
    if (!bulbs.size && lights[0].parent) world.remove(...lights);
    if (!originals.size) {
      if (!pixels) target.setSize(1, 1);
      mask.setSize(1, 1);
    }
  }

  function draw(cam) {
    if (!originals.size && !pixels) return renderer.render(world, cam);
    const sources = [...bulbs.values()];
    if (sources.length > lights.length) {
      for (const bulb of sources) {
        point.copy(bulb.pos).project(cam);
        bulb.priority =
          point.x * point.x + point.y * point.y - (bulb.override ? 0.4 : 0);
      }
      sources.sort((a, b) => a.priority - b.priority);
    }
    lights.forEach((light, i) => {
      const b = sources[i];
      if (!b) {
        light.intensity = 0;
        return;
      }
      const lamp = b.kind === "lamp";
      light.color.set(palette[b.tone][0]);
      light.position.copy(b.pos);
      light.distance = lamp ? 5.6 : 2.65;
      light.intensity = lamp ? 15 : enabled ? 2.4 : 5;
    });
    // Render the world only once, directly at the requested CSS pixel scale.
    if (pixels) {
      renderer.getSize(size);
      size.divideScalar(pixels).ceil().clampScalar(1, Infinity);
    } else renderer.getDrawingBufferSize(size);
    const uniforms = pass.material.uniforms;
    uniforms.hasGlow.value = originals.size > 0;
    uniforms.pixelated.value = pixels > 0;
    const units = (cam.top - cam.bottom) / (cam.zoom * size.y);
    uniforms.depthThreshold.value =
      Math.max(0.08, units * 1.25) / (cam.far - cam.near);
    target.setSize(size.x, size.y);
    if (originals.size)
      mask.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
    pass.material.uniforms.radius.value = T.MathUtils.clamp(
      (size.y / (cam.top - cam.bottom)) * 0.64,
      4,
      74,
    );
    const alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(1);
    renderer.setRenderTarget(target);
    renderer.render(world, cam);
    if (originals.size) {
      renderer.setRenderTarget(mask);
      extract.render(renderer);
    }
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(alpha);
    pass.render(renderer);
  }
  return {
    set,
    setPixels,
    reset,
    collect,
    draw,
    accent,
    supports: (kind) => Object.hasOwn(accents, kind),
  };
}
