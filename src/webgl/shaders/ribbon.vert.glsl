precision highp float;

attribute float aTier;
attribute float aFacetKind;

uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
uniform float uReducedMotion;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalPos;
varying vec2 vUv;
varying float vTier;
varying float vFacetKind;

void main() {
  vUv = uv;
  vTier = aTier;
  vFacetKind = aFacetKind;

  vec3 pos = position;
  float motionScale = 1.0 - uReducedMotion;

  pos.z += sin(uTime * 0.95 + pos.y * 1.15 + pos.x * 0.65) * 0.016 * motionScale;
  pos.z += (uPointer.x * 0.032 * pos.y - uPointer.y * 0.024 * pos.x) * motionScale;
  pos.y += (aTier - 1.0) * (uScroll * 0.14) * motionScale;

  vLocalPos = pos;

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
