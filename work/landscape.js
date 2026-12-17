import { weatherMaterial } from "./climate.js";
import {
  Texture,
  RepeatWrapping,
  NearestFilter,
  LinearFilter,
  LinearMipMapLinearFilter,
  Vector4,
} from "three";
import gravel from "./waterArt/v1/riverbed.png";
import light from "./waterArt/v1/refraction.png";

const bed = new Texture(),
  reflections = new Texture();
const weather = { value: new Vector4(0, 0, 0, 0) };
export const wake = { value: new Vector4(0, 0, 0, 0) };
const drift = { value: 0 };
let previousTime;
export function updateWaterWeather(seconds, wind, rain, snow) {
  // Integrate speed so adjusting the wind never teleports the reflections.
  const dt = Math.max(0, seconds - (previousTime ?? seconds));
  previousTime = seconds;
  // Both texture streams repeat after 64 metres along (1, .25).
  drift.value =
    (drift.value + dt * (0.055 + 0.53 * wind) * (1 - 0.45 * snow)) % 64;
  weather.value.set(seconds, wind, rain, snow);
}
export const waterReady = Promise.all(
  [bed, reflections].map(async (map, i) => {
    const image = new Image();
    image.src = i ? light : gravel;
    await image.decode();
    map.image = image;
    map.flipY = false;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.magFilter = i ? LinearFilter : NearestFilter;
    map.minFilter = LinearMipMapLinearFilter;
    map.needsUpdate = true;
  }),
);

// Keep the painted detail fixed in map space across adjacent instances,
// including rotated path segments. Work in linear colour before lighting.
const vertex = /* glsl */ `
  #include <project_vertex>
  vec4 terrainPoint = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    terrainPoint = instanceMatrix * terrainPoint;
  #endif
  vTerrainXZ = (modelMatrix * terrainPoint).xz;
`;

const common = /* glsl */ `
  varying vec2 vTerrainXZ;
  float terrainHash(vec2 cell) {
    vec3 q = fract(cell.xyx * vec3(.1031,.1030,.0973));
    q += dot(q,q.yzx + 33.33);
    return fract((q.x+q.y)*q.z);
  }
  float terrainField(vec2 p) {
    vec2 cell = floor(p), t = fract(p);
    t = t*t*(3.-2.*t);
    return mix(
      mix(terrainHash(cell),terrainHash(cell+vec2(1.,0.)),t.x),
      mix(terrainHash(cell+vec2(0.,1.)),terrainHash(cell+1.),t.x),
      t.y
    );
  }
`;

const water = /* glsl */ `
  // Only the top surface should be visible. Coplanar sides between
  // adjoining tiles otherwise show hairline dark seams with MSAA.
  if (abs(dFdx(vTerrainXZ).x * dFdy(vTerrainXZ).y -
          dFdx(vTerrainXZ).y * dFdy(vTerrainXZ).x) < 1.e-8) discard;
  // Decode the adjacent depths towards this pixel's nearest tile corner.
  // Mixing the same four samples on either side keeps the water continuous.
  vec3 rows = floor(diffuseColor.rgb * 4095. + .5);
  // MSAA can evaluate a boundary fragment just beyond its own tile.
  vec2 local = p - waterCenter;
  float nearRow = local.y < 0. ? rows.r : rows.b;
  float divisor = local.x < 0. ? 1. : 256.;
  vec4 depths = mod(floor(vec4(rows.g,rows.g,nearRow,nearRow) /
      vec4(16.,divisor,16.,divisor)),16.);
  vec4 bank = step(vec4(14.),depths);
  vec2 around = .5 * smoothstep(vec2(.15),vec2(.5),abs(local));
  vec4 weights = vec4(1.-around.x,around.x,1.-around.x,around.x)
      * vec4(1.-around.y,1.-around.y,around.y,around.y);
  float edge = dot(bank,weights);
  float depth = dot(depths,weights * (1. - bank)) / max(.001,1. - edge);
  // Quantize the surface in world space. Filtering along the moving
  // texture keeps the highlights smooth in time but crisp in space.
  float wind = pondWeather.y, rain = pondWeather.z, snow = pondWeather.w;
  vec2 flow = vec2(1.,.25)*pondDrift;
  vec2 dx = dFdx(vTerrainXZ)/8., dz = dFdy(vTerrainXZ)/8.;
  vec3 ripple = textureGrad(pondLight,(p-flow)/8.,dx,dz).rgb;
  vec3 swell = textureGrad(pondLight,(p-.5*flow)/8.+vec2(.41,.72),dx,dz).rgb;
  float crest = smoothstep(.55,.93,swell.g);
  ripple.r = mix(ripple.r,swell.r,.45);
  ripple.g = mix(ripple.g,swell.g,.36);
  ripple.b = ripple.b*(.52+.86*crest) + swell.b*(.18+.4*wind);
  vec2 view = vec2(viewMatrix[0].z, viewMatrix[2].z);
  vec2 offset = view * (.09 + .067*depth) +
    vec2(.04,-.07)*(ripple.g-.5)*(1.+.6*wind);
  vec3 stone = texture2D(pondBed, (vTerrainXZ+offset)/7.).rgb;
  vec3 shallow = vec3(.057,.421,.455);
  vec3 pool = vec3(.021,.212,.35);
  vec3 deep = vec3(.011,.066,.174);
  vec3 lake = mix(shallow,pool,min(1.,depth*.25));
  lake = mix(lake,deep,clamp((depth-4.)*.125,0.,1.));
  float bankLight = smoothstep(.04,.52,edge + .09*(ripple.g-.5));
  float clarity = exp2(-depth*.33);
  vec3 bottom = stone * stone * vec3(.44,.94,.87) + vec3(.005,.16,.24);
  lake = mix(lake,bottom,.54*clarity);
  lake = mix(lake,vec3(.22,.62,.49),bankLight*.56);
  lake *= .86 + .27*ripple.g;
  lake += vec3(.15,.26,.19)*ripple.r*(.12+.88*clarity);
  float foam = smoothstep(.27,.42,edge)*smoothstep(.4,.87,ripple.g);
  lake *= 1. + wind*(swell.g-.5)*.27;
  lake = mix(lake,vec3(.54,.76,.82),snow*(.055+.42*foam));
  float silver = (.59*ripple.b+.29*foam)*(1.-.3*rain);
  if (rain > .001) {
    // Each splash fits inside its own patch. Stagger the starts and
    // choose a new centre each cycle so no repeat grid is visible.
    vec2 patchPos = p*1.25;
    vec2 cell = floor(patchPos);
    float cycle = pondWeather.x*1.16 + terrainHash(cell);
    float age = fract(cycle);
    vec2 eventId = cell + vec2(17.,37.)*mod(floor(cycle),1024.);
    vec2 center = .32 + .36*vec2(terrainHash(eventId+5.),terrainHash(eventId+21.));
    vec2 impact = fract(patchPos)-center;
    float dist = length(impact);
    float radius = .016+.27*age;
    float width = max(.021, .56*max(footprint.x,footprint.y)/16.);
    float ring = 1.-smoothstep(.006,width+.009,abs(dist-radius));
    float tail = 1.-smoothstep(.01,width+.01,abs(dist-radius+.09));
    // Vary the number of active impacts, keeping individual drops legible.
    float chance = terrainHash(eventId+71.);
    float hit = smoothstep(chance-.04,chance+.04,rain*1.08-.04)*sqrt(rain);
    float strength = hit * smoothstep(0.,.065,age)*(1.-smoothstep(.24,.98,age));
    lake *= 1.-.22*strength*tail;
    silver += strength*(.44*ring+.16*tail*smoothstep(.32,.5,age));
    if (age < .43 && hit > 0. && dist < .32) {
      // A short white crown opens into a pair of beads. Resolve the
      // upward arc in camera space so orbiting keeps the splash upright.
      vec2 right = vec2(viewMatrix[0].x,viewMatrix[2].x);
      vec2 q = vec2(dot(impact,right),dot(impact,vec2(right.y,-right.x)));
      float lift = .68+.32*length(view);
      float t = min(1., age/.23);
      float fan = 4.*t*(1.-t);
      float h = (.077+.042*rain)*lift*fan;
      float spread = .034+.061*t+.56*max(q.y,0.);
      float rim = abs(abs(q.x)-spread);
      float teeth = min(rim,abs(q.x)+.008);
      float crown = (1.-smoothstep(.014,.038,teeth)) *
        smoothstep(-.035,.005,q.y)*(1.-smoothstep(h,h+.03,q.y))*fan;
      // Each side falls at a different time and rejoins the expanding ring.
      float side = step(0.,q.x);
      float flight = clamp((age-.065)/(.30+.06*side),0.,1.);
      float arc = 4.*flight*(1.-flight);
      float height = (.151+.06*chance+.026*side)*lift*arc;
      vec2 bead = abs(vec2(abs(q.x)-(.055+.107*flight),q.y-height));
      float spray = (1.-smoothstep(.015,.039,max(bead.x,bead.y*.84))) *
        smoothstep(.02,.18,flight)*(1.-smoothstep(.79,1.,flight));
      float flash = (1.-smoothstep(.02,.085,dist))*(1.-smoothstep(.01,.12,age));
      silver += hit * max(flash,max(crown,spray)) * (.56+.3*fine);
    }
  }
  if(playerWake.w>0.){
    vec2 wave=p-playerWake.xy;
    float r=length(wave);
    float moving=playerWake.w;
    float phase=fract(playerWake.z*1.48);
    for(int i=0;i<2;i++){
      float age=fract(phase+.5*float(i));
      float ring=abs(r-.27-age*(.47+.45*moving));
      float glint=(1.-smoothstep(.015,.062,ring))*step(.23,terrainHash(floor(pixel/3.)+float(i)));
      silver+=glint*(1.-age)*(.3+moving*.8);
    }
    silver+=step(.78,terrainHash(floor(pixel/2.)+floor(playerWake.z*10.)))*moving*(1.-smoothstep(.27,.56,r));
  }
  diffuseColor.rgb = mix(lake,vec3(.76,.99,1.),min(.9,silver));
`;

const path = /* glsl */ `
  // Low ochre patches interspersed with compacted, pale sandy areas.
  float wear = terrainField(p * 1.35 + 23.);
  float grit = terrainField(p * 4.5);
  float patchTone = floor(6.*(.63*wear + .37*grit)) / 5.;
  diffuseColor.rgb *= mix(vec3(.79,.66,.52),vec3(1.08,1.09,1.11),patchTone);
  float chip = terrainHash(floor(pixel / vec2(2.,1.)));
  diffuseColor.rgb *= 1. + fine*(.115*step(.953,chip) - .15*step(chip,.04));
`;

export function terrainMaterial(kind, baseMaterial) {
  const material = baseMaterial.clone();
  material.customProgramCacheKey = () => "hearth-terrain-" + kind;
  material.onBeforeCompile = (shader) => {
    if (kind === "water") {
      shader.uniforms.playerWake = wake;
      shader.uniforms.pondBed = { value: bed };
      shader.uniforms.pondLight = { value: reflections };
      shader.uniforms.pondWeather = weather;
      shader.uniforms.pondDrift = drift;
    }
    const center = kind === "water" ? "varying vec2 waterCenter;\n" : "";
    shader.vertexShader =
      center +
      "varying vec2 vTerrainXZ;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        vertex +
          (kind === "water"
            ? "waterCenter = (modelMatrix * instanceMatrix[3]).xz;\n"
            : ""),
      );
    shader.fragmentShader =
      (kind === "water"
        ? "uniform vec4 playerWake;uniform sampler2D pondBed, pondLight; uniform vec4 pondWeather; uniform float pondDrift;\n"
        : "") +
      center +
      common +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      {
        const float resolution = ${kind === "water" ? "32." : "16."};
        vec2 pixel = floor(vTerrainXZ * resolution);
        vec2 p = (pixel + .5) / resolution;
        vec2 footprint = fwidth(vTerrainXZ) * 16.;
        float fine = 1. - smoothstep(.9,2.8,max(footprint.x,footprint.y));
        ${kind === "water" ? water : path}
      }`,
      );
  };
  if (kind === "path") weatherMaterial(material, "path");
  return material;
}
