precision highp float;

uniform float uTime;
uniform float uSector;
uniform float uBoost;

varying vec3 vDir;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

void main() {
  vec3 d = normalize(vDir);
  float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

  // Deep Star-Wars-style orbital space sky grounded strictly in Obsidian Glass + Signal Teal
  vec3 zenith = vec3(0.018, 0.028, 0.044);
  vec3 midSky = vec3(0.032, 0.068, 0.095);
  vec3 horizonGlow = mix(vec3(0.035, 0.225, 0.285), vec3(0.065, 0.340, 0.410), clamp((uSector - 1.0) * 0.25, 0.0, 1.0));

  vec3 col = mix(horizonGlow, midSky, smoothstep(0.46, 0.64, elev));
  col = mix(col, zenith, smoothstep(0.60, 0.90, elev));

  // Crisp subtle horizon atmospheric band directly ahead of the trench (-Z)
  float forwardFactor = max(0.0, -d.z);
  float horizonBand = exp(-pow((d.y - 0.03) * 8.5, 2.0)) * pow(forwardFactor, 2.0);
  col += vec3(0.14, 0.58, 0.68) * horizonBand * (0.42 + uBoost * 0.18);

  // Subtle distant sunlit ringed planet framed cleanly in the open orbital canyon sky
  vec3 planetDir = normalize(vec3(-0.22, 0.20, -0.95));
  float pAngle = d.z < 0.0 ? length(d - planetDir) : 2.0;
  float planetRadius = 0.145;

  // Planet disk with Warm Alabaster crescent solar rim light
  if (pAngle < planetRadius) {
    vec2 localP = (d.xy - planetDir.xy) / planetRadius;
    float zSurf = sqrt(max(0.0, 1.0 - dot(localP, localP)));
    vec3 pNormal = normalize(vec3(localP.x, localP.y, zSurf));
    vec3 sunDir = normalize(vec3(0.74, 0.52, 0.42));
    float lit = smoothstep(-0.08, 0.85, dot(pNormal, sunDir));
    float rim = pow(1.0 - zSurf, 3.0) * smoothstep(-0.2, 0.65, dot(pNormal, sunDir));
    // Subtle equatorial atmospheric cloud bands
    float bands = sin(localP.y * 15.0 + localP.x * 2.2) * 0.075;
    vec3 darkSide = vec3(0.025, 0.048, 0.072);
    vec3 litSide = vec3(0.18, 0.39, 0.46) + vec3(0.28, 0.25, 0.21) * (0.38 + bands);
    vec3 planetCol = mix(darkSide, litSide, lit) + vec3(0.72, 0.93, 0.98) * rim * 0.72;
    float edgeAA = smoothstep(planetRadius, planetRadius - 0.004, pAngle);
    col = mix(col, planetCol, edgeAA);
  }

  // Tilted architectural planetary ring passing cleanly around the planet
  if (d.z < 0.0) {
    vec2 ringP = d.xy - planetDir.xy;
    vec2 rotRing = vec2(ringP.x * 0.92 - ringP.y * 0.38, ringP.x * 0.38 + ringP.y * 0.92);
    float ringDist = length(vec2(rotRing.x, rotRing.y * 4.2));
    float inRing = smoothstep(0.175, 0.186, ringDist) * (1.0 - smoothstep(0.268, 0.282, ringDist));
    float ringGap = 1.0 - 0.58 * smoothstep(0.220, 0.226, ringDist) * (1.0 - smoothstep(0.230, 0.236, ringDist));
    // Hide rear half of ring behind the planet sphere
    float ringVisible = (pAngle > planetRadius - 0.002 || rotRing.y < 0.0) ? 1.0 : 0.0;
    col += vec3(0.62, 0.84, 0.90) * inRing * ringGap * ringVisible * 0.42;
  }

  // Smaller distant twin moon on upper-right horizon
  vec3 moonDir = normalize(vec3(0.32, 0.17, -0.93));
  float mAngle = d.z < 0.0 ? length(d - moonDir) : 2.0;
  if (mAngle < 0.042) {
    vec2 lm = (d.xy - moonDir.xy) / 0.042;
    float mz = sqrt(max(0.0, 1.0 - dot(lm, lm)));
    vec3 mn = normalize(vec3(lm.x, lm.y, mz));
    float mlit = smoothstep(-0.1, 0.85, dot(mn, normalize(vec3(0.72, 0.5, 0.45))));
    vec3 mCol = mix(vec3(0.03, 0.05, 0.07), vec3(0.80, 0.77, 0.72), mlit);
    col = mix(col, mCol, smoothstep(0.042, 0.038, mAngle));
  }

  // Crisp, restrained distant starfield projected without expensive atan/asin per pixel
  if (d.z < -0.25 && d.y > 0.02 && pAngle > planetRadius) {
    vec2 starUv = (d.xy / max(0.35, -d.z)) * 22.0;
    vec2 cell = floor(starUv);
    vec2 f = fract(starUv) - 0.5;
    float rnd = hash21(cell);
    if (rnd > 0.935) {
      float starDist = length(f - (vec2(hash21(cell + 1.7), hash21(cell + 9.2)) - 0.5) * 0.55);
      float twinkle = 0.78 + 0.22 * sin(uTime * 1.8 + rnd * 40.0);
      float star = smoothstep(0.085, 0.015, starDist) * smoothstep(0.02, 0.22, d.y) * twinkle;
      col += mix(vec3(0.85, 0.95, 1.0), vec3(0.98, 0.94, 0.86), fract(rnd * 13.7)) * star * 0.85;
    }
  }

  gl_FragColor = vec4(col, 1.0);
}
