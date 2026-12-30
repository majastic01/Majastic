// Seamless Deepening Obsidian Cosmic Sky & Subtle Stardust Shader
// Continuously transitions from the moonlit Hero horizon down into calm deep obsidian
// with zero section-boundary seams, plus whisper-soft cosmic dust tinted by active #services tab.

uniform float uTime;
uniform vec2 uPointer;
uniform float uScrollProgress;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorBase;
uniform float uIntensity;
uniform float uNebulaDensity;
uniform float uRealmMix;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amp * noise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = vUv;
  float breathe = sin(uTime * 0.2) * 0.035;

  // Natural continuous scroll darkening: bright atmospheric Hero -> deeper calm obsidian below
  float depthFade = 1.0 - smoothstep(0.06, 0.82, uScrollProgress) * 0.72;
  vec3 deepBase = mix(uColorBase, vec3(0.011, 0.015, 0.026), smoothstep(0.15, 0.9, uScrollProgress));

  // Soft directional horizon glows (drift subtly downward with scroll & pointer, zero box clipping)
  vec2 glowCenterA = vec2(0.76 + uPointer.x * 0.04, 0.26 - uScrollProgress * 0.16 + breathe);
  vec2 glowCenterB = vec2(0.18 + uPointer.x * 0.03, 0.8 - uScrollProgress * 0.12 - breathe);

  float rimPrimary = smoothstep(0.84, 0.0, distance((uv - glowCenterA) * vec2(0.88, 1.12), vec2(0.0)));
  float rimGold = smoothstep(0.72, 0.0, distance((uv - glowCenterB) * vec2(0.95, 1.1), vec2(0.0)));
  float centerLift = smoothstep(0.68, 0.0, distance((uv - vec2(0.54, 0.48)) * vec2(0.75, 1.05), vec2(0.0)));

  // Delicate drifting cosmic dust veil (samples +uv.y so clouds glide calmly downward with scroll)
  float drift = uTime * 0.012;
  float dustA = fbm(uv * vec2(2.6, 2.2) + vec2(drift, uScrollProgress * 0.45));
  float dustB = fbm(uv * vec2(4.2, 3.4) + vec2(-drift * 0.7, uScrollProgress * 0.24 + 4.2));
  float dustMask = smoothstep(0.36, 0.84, dustA * 0.65 + dustB * 0.35);
  float band = smoothstep(0.78, 0.08, abs(uv.y - (0.52 - (uv.x - 0.5) * 0.28)));
  float cosmicDust = dustMask * band * (0.45 + 0.55 * depthFade);

  // Compose seamless obsidian sky
  vec3 color = deepBase;
  color += uColorA * centerLift * 0.32 * uIntensity * uNebulaDensity * (0.42 + 0.58 * depthFade);
  color += uColorB * pow(rimPrimary, 2.15) * 0.42 * uIntensity * uNebulaDensity * (0.34 + 0.66 * depthFade);
  color += uColorB * cosmicDust * 0.2 * uIntensity * uNebulaDensity;
  color += vec3(0.32, 0.26, 0.14) * pow(rimGold, 2.8) * 0.2 * uIntensity * uNebulaDensity * (1.0 - smoothstep(0.15, 0.72, uScrollProgress));

  // Whisper-soft cursor illumination
  vec2 pointerUv = uPointer * 0.5 + 0.5;
  float cursorGlow = smoothstep(0.48, 0.0, distance(uv, pointerUv));
  color += uColorB * pow(cursorGlow, 2.5) * 0.065 * uIntensity * depthFade;

  // Preserve subtle sanctum mix hook if ever used
  if (uRealmMix > 0.001) {
    vec3 sanctumBase = vec3(0.008, 0.011, 0.02);
    float sanctumCore = smoothstep(0.56, 0.0, distance(uv, vec2(0.5, 0.5)));
    vec3 realmSanctum = sanctumBase + vec3(0.04, 0.14, 0.18) * pow(sanctumCore, 2.4) * 0.42;
    color = mix(color, realmSanctum, uRealmMix);
  }

  // Soft outer framing vignette keeping edges tranquil deep obsidian
  float vig = smoothstep(1.18, 0.24, distance(uv, vec2(0.5)));
  color *= 0.74 + 0.26 * vig;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}