uniform float uTime;
uniform float uPixelRatio;
uniform float uPointSize;
uniform float uScrollProgress;
uniform vec2 uPointer;
uniform float uSpeed;
uniform float uNoiseScale;

attribute float aScale;
attribute float aPhase;
attribute vec3 aColor;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 pos = position;

  // Organic wave displacement driven by time & phase
  float waveX = sin(uTime * uSpeed + pos.y * uNoiseScale + aPhase) * 0.24;
  float waveY = cos(uTime * uSpeed * 0.8 + pos.x * uNoiseScale + aPhase) * 0.24;
  float waveZ = sin(uTime * uSpeed * 0.6 + pos.z * uNoiseScale + aPhase) * 0.3;

  pos.x += waveX;
  pos.y += waveY;
  pos.z += waveZ;

  // Gentle downward background drift as visitor descends toward the horizon
  pos.y -= uScrollProgress * 0.95;

  // Gentle attraction / warp near cursor in world space
  vec2 pointerWorld = uPointer * vec2(4.5, 3.0);
  vec2 delta = pos.xy - pointerWorld;
  float dist = length(delta);
  float influence = smoothstep(2.4, 0.0, dist);
  pos.xy += normalize(delta + 0.0001) * influence * 0.35;
  pos.z += influence * 0.55;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float depthSize = uPointSize * aScale * uPixelRatio * (1.0 / max(-mvPosition.z, 0.6));
  gl_PointSize = clamp(depthSize, 1.5, 42.0);

  vColor = aColor;
  // Soft depth fade so distant particles blend smoothly into obsidian background
  vAlpha = smoothstep(14.0, 2.5, -mvPosition.z) * (0.55 + 0.45 * influence);
}
