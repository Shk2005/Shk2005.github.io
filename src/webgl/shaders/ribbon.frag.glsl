precision highp float;

uniform float uTime;
uniform float uThemeBlend;
uniform float uActiveTier;
uniform vec2 uPointer;
uniform float uReducedMotion;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalPos;
varying vec2 vUv;
varying float vTier;
varying float vFacetKind;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 sampleStudioSoftboxes(vec3 R, float themeBlend, vec2 pointer) {
  vec3 keyStrip = normalize(vec3(0.42 + pointer.x * 0.45, 0.68 - pointer.y * 0.25, 0.62));
  float keyBox = smoothstep(0.86, 0.99, dot(R, keyStrip));

  vec3 tealStrip = normalize(vec3(-0.78, 0.18, 0.60));
  float tealBox = smoothstep(0.76, 0.97, dot(R, tealStrip));

  vec3 softWhite = mix(vec3(1.0, 0.988, 0.968), vec3(0.80, 0.96, 1.0), themeBlend);
  vec3 rimCyan = vec3(0.216, 0.800, 0.890);

  return softWhite * keyBox * 0.46 + rimCyan * tealBox * 0.38;
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 R = reflect(-V, N);

  vec3 keyDir = normalize(vec3(1.8 + uPointer.x * 1.2, 2.8 - uPointer.y * 0.9, 3.9));
  vec3 fillDir = normalize(vec3(-2.6, -1.1, 2.0));
  vec3 rimDir = normalize(vec3(-1.5 + uPointer.x * 0.5, 2.3, -3.2));

  float NdotL = max(dot(N, keyDir), 0.0);
  float fillDiff = max(dot(N, fillDir), 0.0);
  float NdotV = max(dot(N, V), 0.0);

  float fresnel = pow(1.0 - NdotV, 2.75);
  float grazing = pow(1.0 - NdotV, 5.2);

  vec3 Hkey = normalize(keyDir + V);
  float specSharp = pow(max(dot(N, Hkey), 0.0), 84.0);
  float specSatin = pow(max(dot(N, Hkey), 0.0), 16.0);

  vec3 Hrim = normalize(rimDir + V);
  float specRim = pow(max(dot(N, Hrim), 0.0), 30.0);

  vec3 tealLight = vec3(0.000, 0.565, 0.655);
  vec3 tealCore = vec3(0.000, 0.445, 0.525);
  vec3 tealDeep = vec3(0.012, 0.255, 0.315);
  vec3 tealRim = vec3(0.216, 0.800, 0.890);

  vec3 innerSlateTop = vec3(0.055, 0.145, 0.175);
  vec3 innerSlateDeep = vec3(0.028, 0.068, 0.088);

  vec3 obsidianTop = vec3(0.095, 0.118, 0.140);
  vec3 obsidianBottom = vec3(0.036, 0.044, 0.054);

  float grad = clamp((vLocalPos.x * 0.42 - vLocalPos.y * 0.18) + 0.46, 0.0, 1.0);

  vec3 tealBody = mix(tealLight, mix(tealCore, tealDeep, grad), 0.72);
  vec3 innerBody = mix(innerSlateTop, innerSlateDeep, grad);
  vec3 obsidianBody = mix(obsidianTop, obsidianBottom, grad);

  obsidianBody = mix(obsidianBody, vec3(0.115, 0.155, 0.195), uThemeBlend * 0.75);
  innerBody = mix(innerBody, vec3(0.075, 0.205, 0.255), uThemeBlend * 0.65);
  tealBody = mix(tealBody, mix(tealLight * 1.08, tealRim * 0.84, 0.28), uThemeBlend * 0.72);

  float isCrystalTeal = 1.0 - smoothstep(0.4, 0.6, vFacetKind);
  vec3 baseAlbedo = tealBody;
  if (vFacetKind > 1.5) baseAlbedo = innerBody;
  else if (vFacetKind > 0.5) baseAlbedo = obsidianBody;

  float motionScale = 1.0 - uReducedMotion;
  float sweep = sin(vLocalPos.x * 1.9 - vLocalPos.y * 1.1 - uTime * 0.45 * motionScale + uPointer.x * 1.35);
  float causticBand = smoothstep(0.22, 0.98, sweep * 0.5 + 0.5);
  vec3 glassGlow = tealRim * causticBand * (0.12 + fresnel * 0.30) * isCrystalTeal;

  vec3 ambient = mix(vec3(0.32, 0.31, 0.30), vec3(0.16, 0.21, 0.25), uThemeBlend);
  vec3 color = baseAlbedo * (ambient + NdotL * 0.96 + fillDiff * 0.22);

  vec3 softbox = sampleStudioSoftboxes(R, uThemeBlend, uPointer);
  color += softbox * (0.12 + fresnel * 0.72) * mix(0.65, 1.0, isCrystalTeal);

  color += glassGlow;
  color += mix(vec3(0.98, 0.97, 0.95), vec3(0.80, 0.96, 1.0), 0.55) * specSatin * (0.12 + 0.14 * isCrystalTeal);
  color += vec3(0.95, 0.99, 1.0) * specSharp * (0.58 + 0.24 * isCrystalTeal);

  vec3 rimColor = mix(tealRim, vec3(0.55, 0.94, 1.0), uThemeBlend * 0.45);
  color += rimColor * (fresnel * 0.42 + specRim * 0.44);
  color += vec3(0.96, 0.95, 0.92) * grazing * (1.0 - uThemeBlend) * 0.16;

  float tierMatch = 1.0 - smoothstep(0.0, 0.45, abs(vTier - uActiveTier));
  float tierActive = step(-0.5, uActiveTier) * tierMatch;
  color += tealRim * tierActive * (0.18 + fresnel * 0.38);

  float depthShade = smoothstep(-0.36, 0.20, vLocalPos.z);
  color *= mix(0.84, 1.04, depthShade);

  float grain = (hash12(gl_FragCoord.xy + fract(uTime * 0.04) * 8.0 * motionScale) - 0.5) * 0.016;
  color += grain;

  color = color / (color + vec3(0.88)) * 1.44;
  color = clamp(color, 0.0, 1.0);

  gl_FragColor = vec4(color, 1.0);
}
