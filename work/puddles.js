// A repeatable, pixel-aligned depression field. The same low spots refill as
// the storm builds. No changes to saved elevations, collision or painted water.
export const puddles = { value: 0 };
export const poolFunctions = /* glsl */ `
uniform float poolLevel;
float poolHash(vec2 p) {
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
vec3 wetGround(vec3 original,vec2 world,float level,float time,float rain){
 vec2 p=(floor(world*24.)+.5)/24.;
 vec2 id=floor(p/3.5);
 float seed=poolHash(id+71.);
 if(poolHash(id+193.)>.15)return original;
 float low=poolHash(id+29.)*.74;
 if(level<low)return original;
 vec2 center=(id+.5)*3.5+(vec2(poolHash(id+6.),poolHash(id+20.))-.5)*.88;
 vec2 q=p-center;
 vec2 dir=normalize(vec2(seed-.5,poolHash(id+19.)-.5)+.001);
 vec2 a=vec2(dot(dir,q),dot(vec2(-dir.y,dir.x),q));
 float size=.24+.75*(level-low);
 a.y*=1.24+seed*.7;
 float basin=min(length(a),min(length(a-vec2(.53,.31)*size)+size*.33,length(a+vec2(.42,.4)*size)+size*.36));
 float jitter=poolHash(floor(p*4.))*.116+poolHash(floor(p*10.))*.047;
 float d=size-basin-jitter;
 if(d<-.12)return original;
 float fill=smoothstep(low,low+.12,level);
 if(d<0.)return original*(1.-.38*fill*smoothstep(-.12,0.,d));
 vec2 view=vec2(viewMatrix[0].z,viewMatrix[2].z);
 vec2 streak=floor((p+view*.33)*vec2(3.,14.));
 float flicker=poolHash(streak);
 float shine=step(.953,flicker+.036*sin(2.8*time+streak.y));
 float rim=step(d,.064);
 vec3 reflected=mix(vec3(.16,.32,.39),vec3(.35,.55,.63),clamp(.48+q.y*.4+flicker*.17,0.,1.));
 reflected+=shine*vec3(.21,.26,.29);
 reflected=mix(reflected,vec3(.10,.20,.23),.57*rim);
 // Small expanding impact rings in pooled rainwater.
 vec2 cell=floor(p*1.52);
 float phase=poolHash(cell);
 float age=fract(time*(1.1+rain)+phase);
 float r=length(fract(p*1.52)-.5+(vec2(phase,poolHash(cell+8.))-.5)*.3);
 float ring=(1.-smoothstep(.016,.054,abs(r-age*.43)))*(1.-age);
 reflected+=vec3(.65,.83,.98)*ring*rain;
 return mix(original,reflected,.56*fill);
}
`;
