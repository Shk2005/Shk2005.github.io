precision highp float;
uniform float uThemeBlend;
uniform vec2 uPointer;
varying vec2 vUv;

void main() {
  vec2 centered = (vUv - 0.5) * 2.0;
  float edgeMask = smoothstep(0.82, 0.15, length(centered));

  vec2 shadowUv = centered * vec2(1.45, 2.25) - vec2(uPointer.x * 0.08, 0.0);
  float dist = length(shadowUv);
  float softShadow = exp(-dist * dist * 3.8);
  float coreShadow = exp(-dist * dist * 9.5);

  vec2 causticUv = centered * vec2(1.75, 2.55) + vec2(0.14 - uPointer.x * 0.10, -0.02);
  float causticDist = length(causticUv);
  float caustic = exp(-causticDist * causticDist * 6.4);

  vec3 shadowInk = mix(vec3(0.07, 0.09, 0.11), vec3(0.0, 0.01, 0.02), uThemeBlend);
  vec3 tealCaustic = vec3(0.00, 0.56, 0.68);

  vec3 col = mix(shadowInk, tealCaustic, caustic * 0.48);
  float alpha = (softShadow * 0.11 + coreShadow * 0.075 + caustic * 0.055) * edgeMask * (1.0 - uThemeBlend * 0.55);

  if (alpha < 0.002) discard;
  gl_FragColor = vec4(col, alpha);
}
