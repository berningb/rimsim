// Orthographic depth is linear. Opposite samples cancel the gradient on
// sloping roofs and hills, leaving a thin line on the near side of a step.
export const pixelPass = /* glsl */ `
  uniform highp sampler2D sceneDepth;
  uniform bool pixelated;
  uniform float depthThreshold;
  float rim(vec2 uv,vec2 texel) {
    float center = texture2D(sceneDepth,uv).r;
    float across = texture2D(sceneDepth,uv+vec2(texel.x,0.)).r
                 + texture2D(sceneDepth,uv-vec2(texel.x,0.)).r;
    float along = texture2D(sceneDepth,uv+vec2(0.,texel.y)).r
                + texture2D(sceneDepth,uv-vec2(0.,texel.y)).r;
    return smoothstep(depthThreshold,depthThreshold*3.,max(across,along)-2.*center);
  }
  vec3 pixelColor(vec3 srgb,float line) {
    vec3 ink = srgb * mix(vec3(1.),vec3(.67,.69,.74),line);
    return floor(ink*31.+.5)/31.;
  }
`;
