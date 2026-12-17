import { puddles, poolFunctions } from "./puddles.js";
import { Vector4 } from "three";
// xyzw = animation time, wind speed, rain, settled snow
export const animalShadows = {
  value: Array.from({ length: 5 }, () => new Vector4(0, 0, 0, 0)),
};
export const climate = { value: new Vector4(0, 0, 0, 0) };
export function weatherMaterial(material, kind) {
  const old = material.onBeforeCompile;
  const foliage = kind === "foliage" || kind === "grass";
  const terrain = kind === "ground" || kind === "soil";
  const pools = terrain || kind === "path";
  const key =
    kind === "ground" ? "hearth-meadow" : material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-weather-" + kind;
  material.onBeforeCompile = function (shader, renderer) {
    old.call(this, shader, renderer);
    shader.uniforms.weatherState = climate;
    const common = "uniform vec4 weatherState; varying vec3 weatherPoint;\n";
    shader.vertexShader =
      common +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
     #include <project_vertex>
     vec4 wp=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       wp=instanceMatrix*wp;
     #endif
     weatherPoint=(modelMatrix*wp).xyz;
     ${
       foliage
         ? `
     #ifdef USE_INSTANCING
       float t=weatherState.x;
       float phase=dot(weatherPoint.xz,vec2(.84,.21));
       float gust=sin(t*2.7-phase)*.44+.56+.24*sin(5.3*t-phase*1.62);
       float flex=${kind === "grass" ? "smoothstep(-.01,.23,wp.y-instanceMatrix[3].y)*.22" : "(.66+.22*sin(2.*wp.y))*.24"};
       vec3 sway=vec3(1.,-.11,.25)*gust*flex*weatherState.y;
       mvPosition.xyz+=mat3(viewMatrix)*sway;
       gl_Position=projectionMatrix*mvPosition;
     #endif`
         : ""
     }
   `,
      );
    if (pools) {
      shader.uniforms.poolLevel = puddles;
      shader.uniforms.hareShadows = animalShadows;
    }
    shader.fragmentShader =
      common +
      (pools ? poolFunctions + "uniform vec4 hareShadows[5];\n" : "") +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `
     if(weatherState.z+weatherState.w${pools ? "+poolLevel" : ""}>.001){
       vec3 nWeather=normalize(cross(dFdx(weatherPoint),dFdy(weatherPoint)));
       float upward=${terrain ? "step(.82,nWeather.y)" : foliage ? "smoothstep(-.54,.82,nWeather.y)" : "smoothstep(.2,.92,nWeather.y)"};
       diffuseColor.rgb*=1.-weatherState.z*.28*upward;
       ${pools ? "if(poolLevel>.001 && upward>.9) diffuseColor.rgb=wetGround(diffuseColor.rgb,weatherPoint.xz,poolLevel,weatherState.x,weatherState.z);" : ""}
       if(weatherState.w>.001){
         vec2 q=floor(weatherPoint.xz*16.);
         vec2 r=floor(q/4.);
         float snowGrain=fract(52.982*fract(dot(q,vec2(.06711,.00584))));
         float snowPatch=fract(52.982*fract(dot(r,vec2(.06711,.00584))));
         float cover=smoothstep(.02,.36,weatherState.w-.18*snowGrain-.25*snowPatch);
         vec3 ice=vec3(.73,.84,.97)*(.88+.08*snowPatch+.05*step(.88,snowGrain));
         ${terrain ? "ice*=.70+.3*smoothstep(.04,.35,diffuseColor.g);" : ""}
         diffuseColor.rgb=mix(diffuseColor.rgb,ice,upward*cover*${terrain ? ".94" : ".86"});
       }
     }
     ${
       pools
         ? `for(int i=0;i<5;i++){
       vec4 sh=hareShadows[i];if(sh.w<=0.)break;vec2 d=weatherPoint.xz-sh.xy;
       float shadow=1.-smoothstep(sh.z*sh.z*.18,sh.z*sh.z*1.55,dot(d,d));
       diffuseColor.rgb*=1.-shadow*sh.w;
     }`
         : ""
     }
     #include <roughnessmap_fragment>
   `,
      );
  };
  return material;
}
