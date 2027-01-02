import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import {
  CITADEL_DISTRICTS,
  CITADEL_SUB_TARGETS,
  type CitadelDistrict,
  type CitadelSubTarget,
  type CitadelTourStop,
  type DistrictId,
} from '@data/citadelDistricts';
import { prefersReducedMotion } from '../webgl/quality';
import type { TechFleetItem } from '@data/citadelContent';
import { SkyShipFleet, type SkyShipHandle } from './skyShips';
import { SovereignFleet } from './sovereignFleet';
import { SkyBastionFortress } from './skyBastion';
import { PajajaranTerrainBelow } from './pajajaranTerrain';
import { AetherSkyTrams, AtmosphereTheatre, KalawarsaAstrolabeClock } from './worldLife';

export type TimeMood = 'dawn' | 'day' | 'dusk' | 'night';
export type TimeMode = 'auto' | TimeMood;

export interface CitadelSceneCallbacks {
  onSelectDistrict: (id: DistrictId) => void;
  onSelectSubTarget: (sub: CitadelSubTarget) => void;
  onHoverDistrict: (id: DistrictId | null) => void;
  onHoverShip?: (tool: TechFleetItem | null, x: number, y: number) => void;
  onFirstInteract?: () => void;
  onLoadProgress?: (pct: number) => void;
  onLoadComplete?: () => void;
  onLoadError?: () => void;
  onTimeMoodResolved?: (mood: TimeMood, mode: TimeMode) => void;
}

interface DistrictRuntime {
  spec: CitadelDistrict;
  center: THREE.Vector3;
  pinAnchor: THREE.Vector3;
  meshes: THREE.Mesh[];
}

interface SubRuntime {
  spec: CitadelSubTarget;
  center: THREE.Vector3;
  pinAnchor: THREE.Vector3;
  meshes: THREE.Mesh[];
}

interface MeshMeta {
  districtId: DistrictId;
  subId?: string;
}

interface HoverState {
  uniform: { value: THREE.Color };
  strength: { value: number };
}

interface AtmospherePreset {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  skyAbyss: string;
  fogColor: string;
  fogDensity: number;
  keyDir: [number, number, number];
  keyColor: string;
  keyIntensity: number;
  duskColor: string;
  duskIntensity: number;
  ambLow: string;
  ambHigh: string;
  ambIntensity: number;
  rimScale: number;
  cloudTints: [string, string, string];
  cloudHighlight: string;
  cloudOpacityMult: number;
  starOpacity: number;
  lanternOpacity: number;
  haloOpacity: number;
  shaftOpacityMult: number;
  blueprintOpacity: number;
}

/** 4 hand-crafted real-time atmospheric moods — magical in daylight, dusk, dawn & night! */
const ATMOSPHERE_PRESETS: Record<TimeMood, AtmospherePreset> = {
  dawn: {
    skyTop: '#161b3a',
    skyMid: '#3a325c',
    skyHorizon: '#d98a70',
    skyAbyss: '#222140',
    fogColor: '#3a3454',
    fogDensity: 0.0028,
    keyDir: [0.68, 0.36, -0.62],
    keyColor: '#ffccb0',
    keyIntensity: 0.88,
    duskColor: '#98c2ff',
    duskIntensity: 0.34,
    ambLow: '#484068',
    ambHigh: '#f0c8b8',
    ambIntensity: 0.72,
    rimScale: 0.92,
    cloudTints: ['#9b6d7c', '#634f78', '#332f54'],
    cloudHighlight: '#ffdfc8',
    cloudOpacityMult: 1.05,
    starOpacity: 0.36,
    lanternOpacity: 0.82,
    haloOpacity: 0.65,
    shaftOpacityMult: 0.85,
    blueprintOpacity: 0.56,
  },
  day: {
    skyTop: '#1a4c8a',
    skyMid: '#3e7ec0',
    skyHorizon: '#b9ddf4',
    skyAbyss: '#4a7ba8',
    fogColor: '#7eb2d8',
    fogDensity: 0.0020,
    keyDir: [-0.42, 0.86, -0.30],
    keyColor: '#fff8ec',
    keyIntensity: 1.02,
    duskColor: '#8ed6ff',
    duskIntensity: 0.36,
    ambLow: '#5f82a6',
    ambHigh: '#f2f8ff',
    ambIntensity: 0.86,
    rimScale: 0.58,
    cloudTints: ['#dcecf8', '#b8d4ea', '#86aecf'],
    cloudHighlight: '#ffffff',
    cloudOpacityMult: 1.08,
    starOpacity: 0.0,
    lanternOpacity: 0.22,
    haloOpacity: 0.30,
    shaftOpacityMult: 0.52,
    blueprintOpacity: 0.44,
  },
  dusk: {
    skyTop: '#131632',
    skyMid: '#4c2c52',
    skyHorizon: '#e88b50',
    skyAbyss: '#201a38',
    fogColor: '#482d46',
    fogDensity: 0.0027,
    keyDir: [-0.72, 0.30, -0.60],
    keyColor: '#ffb572',
    keyIntensity: 0.94,
    duskColor: '#90b2ff',
    duskIntensity: 0.34,
    ambLow: '#442f52',
    ambHigh: '#f2b88c',
    ambIntensity: 0.72,
    rimScale: 1.02,
    cloudTints: ['#b26862', '#68446c', '#2d2348'],
    cloudHighlight: '#ffd29e',
    cloudOpacityMult: 1.05,
    starOpacity: 0.48,
    lanternOpacity: 0.92,
    haloOpacity: 0.82,
    shaftOpacityMult: 0.95,
    blueprintOpacity: 0.62,
  },
  night: {
    skyTop: '#040814',
    skyMid: '#0c1930',
    skyHorizon: '#1c3454',
    skyAbyss: '#081224',
    fogColor: '#091326',
    fogDensity: 0.0031,
    keyDir: [-0.56, 0.72, -0.41],
    keyColor: '#dcecff',
    keyIntensity: 0.80,
    duskColor: '#ffc27a',
    duskIntensity: 0.30,
    ambLow: '#475784',
    ambHigh: '#dcebff',
    ambIntensity: 0.58,
    rimScale: 1.0,
    cloudTints: ['#4f76a8', '#335584', '#1b3152'],
    cloudHighlight: '#a6ccfa',
    cloudOpacityMult: 1.0,
    starOpacity: 0.84,
    lanternOpacity: 0.95,
    haloOpacity: 0.86,
    shaftOpacityMult: 1.0,
    blueprintOpacity: 0.68,
  },
};

export function resolveMoodForLocalHour(hour = new Date().getHours()): TimeMood {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'dusk';
  return 'night';
}

/** Stylized nocturnal/daylight architectural palette (zero PBR texture fetches!) */
const STYLIZED_PALETTE: Record<
  string,
  { color: string; rim: string; rimPower: number; rimStrength: number; emissive?: string; emissiveStrength?: number }
> = {
  M_Cliff_Obsidian:     { color: '#1b2438', rim: '#6ca8e8', rimPower: 2.6, rimStrength: 0.48 },
  M_Cliff_Moss:         { color: '#1c3b36', rim: '#6ce2c8', rimPower: 2.5, rimStrength: 0.42 },
  M_Basalt_Cut:         { color: '#263147', rim: '#88bcf2', rimPower: 2.8, rimStrength: 0.44 },
  M_Andesite:           { color: '#424d63', rim: '#a4cbff', rimPower: 2.8, rimStrength: 0.38 },
  M_Marble_White:       { color: '#ddd8ce', rim: '#fff4de', rimPower: 3.0, rimStrength: 0.34 },
  M_Marble_Warm:        { color: '#9e9384', rim: '#f2dec2', rimPower: 3.0, rimStrength: 0.30 },
  M_Plaster_Sanctum:    { color: '#78726a', rim: '#e6d7c0', rimPower: 3.0, rimStrength: 0.25 },
  M_Roof_ObsidianSlate: { color: '#2a4160', rim: '#82d0ff', rimPower: 2.4, rimStrength: 0.56 },
  M_Roof_ClayAged:      { color: '#7f3c32', rim: '#f4a272', rimPower: 2.5, rimStrength: 0.48 },
  M_Roof_TealBronze:    { color: '#2b6a78', rim: '#78f2e8', rimPower: 2.4, rimStrength: 0.58 },
  M_Brass:              { color: '#dfaf52', rim: '#ffe9b2', rimPower: 2.2, rimStrength: 0.62, emissive: '#6e4e18', emissiveStrength: 0.24 },
  M_Teak:               { color: '#382217', rim: '#a87b56', rimPower: 3.2, rimStrength: 0.20 },
  M_Pine_Dark:          { color: '#112e2a', rim: '#56c2a8', rimPower: 2.6, rimStrength: 0.38 },
  M_Pine_Light:         { color: '#1b473d', rim: '#76e0c2', rimPower: 2.5, rimStrength: 0.42 },
};

const PURE_EMISSIVE: Record<string, string> = {
  M_Logo_PureWhite: '#f8fbff',
  M_Sanctum_Warm: '#ffcf74',
  M_Fire_Gold: '#ffaa44',
  M_Arcane_Seal: '#6ef0ff',
  M_Crystal_Pearl: '#dcf8ff',
};

export interface SharedAtmosUniforms {
  uKeyDir: { value: THREE.Vector3 };
  uDuskDir: { value: THREE.Vector3 };
  uKeyColor: { value: THREE.Color };
  uKeyIntensity: { value: number };
  uDuskColor: { value: THREE.Color };
  uDuskIntensity: { value: number };
  uAmbLow: { value: THREE.Color };
  uAmbHigh: { value: THREE.Color };
  uAmbIntensity: { value: number };
  uRimScale: { value: number };
  uFogColor: { value: THREE.Color };
  uFogDensity: { value: number };
}

function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) out.push(obj as THREE.Mesh);
  });
  return out;
}

function createSharedAtmosUniforms(p: AtmospherePreset): SharedAtmosUniforms {
  return {
    uKeyDir: { value: new THREE.Vector3(...p.keyDir).normalize() },
    uDuskDir: { value: new THREE.Vector3(0.62, 0.35, 0.70).normalize() },
    uKeyColor: { value: new THREE.Color(p.keyColor) },
    uKeyIntensity: { value: p.keyIntensity },
    uDuskColor: { value: new THREE.Color(p.duskColor) },
    uDuskIntensity: { value: p.duskIntensity },
    uAmbLow: { value: new THREE.Color(p.ambLow) },
    uAmbHigh: { value: new THREE.Color(p.ambHigh) },
    uAmbIntensity: { value: p.ambIntensity },
    uRimScale: { value: p.rimScale },
    uFogColor: { value: new THREE.Color(p.fogColor) },
    uFogDensity: { value: p.fogDensity },
  };
}

/**
 * Custom ultra-fast stylized shader wired directly to live shared atmosphere uniforms!
 * Switching Dawn/Day/Dusk/Night updates ALL architecture smoothly at 0 extra GPU cost.
 */
function createStylizedMaterial(name: string, shared: SharedAtmosUniforms): THREE.ShaderMaterial {
  const spec = STYLIZED_PALETTE[name] ?? {
    color: '#46546e',
    rim: '#94c4f8',
    rimPower: 2.8,
    rimStrength: 0.35,
  };
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(spec.color) },
      uRimColor: { value: new THREE.Color(spec.rim) },
      uRimPower: { value: spec.rimPower },
      uRimStrength: { value: spec.rimStrength },
      uEmissive: { value: new THREE.Color(spec.emissive ?? '#000000') },
      uEmissiveStrength: { value: spec.emissiveStrength ?? 0.0 },
      uHoverColor: { value: new THREE.Color('#5ce9f7') },
      uHoverStrength: { value: 0.0 },
      uKeyDir: shared.uKeyDir,
      uDuskDir: shared.uDuskDir,
      uKeyColor: shared.uKeyColor,
      uKeyIntensity: shared.uKeyIntensity,
      uDuskColor: shared.uDuskColor,
      uDuskIntensity: shared.uDuskIntensity,
      uAmbLow: shared.uAmbLow,
      uAmbHigh: shared.uAmbHigh,
      uAmbIntensity: shared.uAmbIntensity,
      uRimScale: shared.uRimScale,
      uFogColor: shared.uFogColor,
      uFogDensity: shared.uFogDensity,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      uniform float uRimPower;
      uniform float uRimStrength;
      uniform vec3 uEmissive;
      uniform float uEmissiveStrength;
      uniform vec3 uHoverColor;
      uniform float uHoverStrength;
      uniform vec3 uKeyDir;
      uniform vec3 uDuskDir;
      uniform vec3 uKeyColor;
      uniform float uKeyIntensity;
      uniform vec3 uDuskColor;
      uniform float uDuskIntensity;
      uniform vec3 uAmbLow;
      uniform vec3 uAmbHigh;
      uniform float uAmbIntensity;
      uniform float uRimScale;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float keyDot = max(dot(N, uKeyDir), 0.0);
        float duskDot = max(dot(N, uDuskDir), 0.0);
        float hemi = N.y * 0.5 + 0.5;

        float elev = clamp((vWorldPos.y + 24.0) / 36.0, 0.0, 1.0);
        float ao = mix(0.50, 1.08, pow(elev, 0.72));

        vec3 ambient = mix(uAmbLow, uAmbHigh, hemi) * uAmbIntensity;
        vec3 keyLight = uKeyColor * smoothstep(0.0, 0.95, keyDot) * uKeyIntensity;
        vec3 duskLight = uDuskColor * smoothstep(0.05, 0.95, duskDot) * uDuskIntensity;

        vec3 col = uColor * (ambient + keyLight + duskLight) * ao;

        // Atmospheric Fresnel silhouette rim glow
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), uRimPower);
        col += mix(uRimColor, uKeyColor, 0.32) * fresnel * uRimStrength * uRimScale * (0.45 + 0.55 * elev);

        col += uEmissive * uEmissiveStrength;
        col += uHoverColor * (uHoverStrength * (0.28 + fresnel * 0.65));

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createMirrorWaterMaterial(shared: SharedAtmosUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFogColor: shared.uFogColor,
      uFogDensity: shared.uFogDensity,
      uKeyColor: shared.uKeyColor,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uKeyColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fres = pow(1.0 - max(V.y, 0.0), 2.2);
        float ripple = sin(length(vWorldPos.xz - vec2(0.0, 1.5)) * 1.4 - uTime * 1.5) * 0.5 + 0.5;
        vec3 deep = vec3(0.03, 0.16, 0.28);
        vec3 glow = mix(vec3(0.24, 0.72, 0.92), uKeyColor, 0.24);
        vec3 col = mix(deep, glow, clamp(fres * 0.68 + ripple * 0.10, 0.0, 1.0));
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createSkyDome(p: AtmospherePreset): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
  const geo = new THREE.SphereGeometry(360, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(p.skyTop) },
      uMid: { value: new THREE.Color(p.skyMid) },
      uHorizon: { value: new THREE.Color(p.skyHorizon) },
      uAbyss: { value: new THREE.Color(p.skyAbyss) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uAbyss;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uAbyss, uHorizon, smoothstep(0.26, 0.50, h));
        col = mix(col, uMid, smoothstep(0.49, 0.68, h));
        col = mix(col, uTop, smoothstep(0.66, 0.96, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

function createMistSpriteTexture(): THREE.CanvasTexture {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.32, 'rgba(215, 238, 255, 0.42)');
    grad.addColorStop(0.70, 'rgba(130, 185, 235, 0.10)');
    grad.addColorStop(1.0, 'rgba(20, 40, 72, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSeamlessCloudNoiseTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const img = ctx.createImageData(size, size);
  const data = img.data;

  const hash = (ix: number, iy: number, period: number) => {
    const wx = ((ix % period) + period) % period;
    const wy = ((iy % period) + period) % period;
    const s = Math.sin(wx * 127.1 + wy * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  const smoothNoise = (u: number, v: number, period: number) => {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, period);
    const b = hash(ix + 1, iy, period);
    const c = hash(ix, iy + 1, period);
    const d = hash(ix + 1, iy + 1, period);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let val = 0;
      val += smoothNoise(u, v, 4) * 0.50;
      val += smoothNoise(u, v, 8) * 0.28;
      val += smoothNoise(u, v, 16) * 0.14;
      val += smoothNoise(u, v, 32) * 0.08;
      const g = Math.max(0, Math.min(255, Math.round(val * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = g;
      data[idx + 1] = g;
      data[idx + 2] = g;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createLightCloudMaterial(
  noiseTex: THREE.CanvasTexture,
  opacity: number,
  speedX: number,
  speedZ: number,
  repeat: number,
  tintHex: string,
  highlightHex: string,
  seed: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uSpeed: { value: new THREE.Vector2(speedX, speedZ) },
      uRepeat: { value: repeat },
      uColor: { value: new THREE.Color(tintHex) },
      uHighlight: { value: new THREE.Color(highlightHex) },
      uSeed: { value: seed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uOpacity;
      uniform vec2 uSpeed;
      uniform float uRepeat;
      uniform vec3 uColor;
      uniform vec3 uHighlight;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float dist = length(c);
        float radial = smoothstep(1.0, 0.22, dist);
        if (radial <= 0.002) discard;

        vec2 uv1 = vUv * uRepeat + uTime * uSpeed + vec2(uSeed, -uSeed * 0.5);
        vec2 uv2 = vUv * (uRepeat * 1.42) - uTime * uSpeed * 0.62 + vec2(-uSeed * 0.3, uSeed);
        float n1 = texture2D(uNoise, uv1).r;
        float n2 = texture2D(uNoise, uv2).r;
        float wisp = mix(n1, n2, 0.45);
        float cloud = smoothstep(0.32, 0.78, wisp);
        vec3 col = mix(uColor, uHighlight, smoothstep(0.52, 0.85, wisp) * 0.55);

        gl_FragColor = vec4(col, cloud * radial * uOpacity);
      }
    `,
  });
}

function createWaterfallShaderMaterial(noiseTex: THREE.CanvasTexture, isSpray: boolean, isDistant = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uIsSpray: { value: isSpray ? 1.0 : 0.0 },
      uIsDistant: { value: isDistant ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uIsSpray;
      uniform float uIsDistant;
      varying vec3 vWorldPos;

      void main() {
        float wy = vWorldPos.y;
        if (uIsDistant > 0.5) {
          float flowCoord = wy * 0.055 + uTime * 0.34;
          float s1 = texture2D(uNoise, vec2(vWorldPos.z * 0.16, flowCoord)).r;
          float bottomFade = smoothstep(-26.0, -4.0, wy);
          vec3 col = mix(vec3(0.24, 0.66, 0.92), vec3(0.84, 0.96, 1.0), smoothstep(0.30, 0.80, s1));
          gl_FragColor = vec4(col, (0.48 + s1 * 0.30) * bottomFade);
          return;
        }
        float wz = vWorldPos.z + 9.5;
        float dropT = clamp((3.90 - wy) / 26.5, 0.0, 1.0);
        float spread = mix(1.26, 2.55, dropT) * (uIsSpray > 0.5 ? 1.28 : 1.0);
        float edge = smoothstep(spread, spread * 0.22, abs(wz));
        float bottomFade = smoothstep(-23.5, -9.5, wy);

        float distFromLip = abs(vWorldPos.x) - 29.5;
        float flowCoord = (dropT < 0.03 ? -distFromLip * 0.14 : wy * 0.062) + uTime * (uIsSpray > 0.5 ? 0.30 : 0.44);
        float s1 = texture2D(uNoise, vec2(wz * 0.22, flowCoord)).r;
        float s2 = texture2D(uNoise, vec2(wz * 0.44 + 0.37, flowCoord * 1.45)).r;
        float flow = mix(s1, s2, 0.45);

        if (uIsSpray > 0.5) {
          vec3 col = mix(vec3(0.42, 0.78, 0.98), vec3(0.90, 0.97, 1.0), smoothstep(0.32, 0.82, flow));
          gl_FragColor = vec4(col, smoothstep(0.28, 0.80, flow) * edge * bottomFade * 0.44);
        } else {
          vec3 deep = vec3(0.18, 0.64, 0.94);
          vec3 foam = vec3(0.80, 0.97, 1.0);
          vec3 col = mix(deep, foam, smoothstep(0.34, 0.80, flow + (1.0 - dropT) * 0.12));
          gl_FragColor = vec4(col, (0.78 + flow * 0.20) * edge * (0.35 + bottomFade * 0.65));
        }
      }
    `,
  });
}

function createSpillChannelShaderMaterial(noiseTex: THREE.CanvasTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        float wz = vWorldPos.z + 9.5;
        float absX = abs(vWorldPos.x);
        float flowCoord = -absX * 0.14 + uTime * 0.44;
        float s1 = texture2D(uNoise, vec2(wz * 0.22, flowCoord)).r;
        float s2 = texture2D(uNoise, vec2(wz * 0.44 + 0.37, flowCoord * 1.45)).r;
        float flow = mix(s1, s2, 0.45);
        float lipBoost = smoothstep(23.0, 30.8, absX) * 0.24;
        vec3 deep = vec3(0.14, 0.56, 0.86);
        vec3 foam = vec3(0.80, 0.97, 1.0);
        vec3 col = mix(deep, foam, smoothstep(0.34, 0.82, flow + lipBoost));
        gl_FragColor = vec4(col, 0.94);
      }
    `,
  });
}

function createLightShaft(
  radiusBottom: number,
  radiusTop: number,
  height: number,
  colorHex: string,
  maxOpacity: number
): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; baseOpacity: number } {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 18, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: maxOpacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
        float edge = pow(abs(dot(vNormalW, vViewDir)), 1.7);
        gl_FragColor = vec4(uColor, vFade * edge * uOpacity);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat, baseOpacity: maxOpacity };
}

/**
 * Circular arcane energy membrane sitting inside the stationary Portal Majastic Web ring.
 * - Idle (uCharge = 0): gentle luminous cyan-silver swirling energy curtain.
 * - Ignited (uCharge -> 1): blooms from center outward into blazing opaque PURE WHITE (#ffffff)
 *   so the camera physically flies INTO an already-glowing white portal!
 */
function createPortalApertureMaterial(noiseTex: THREE.CanvasTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uCharge: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uCharge;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float ang = atan(p.y, p.x);
        vec2 swirlUv = vec2(ang / 6.28318 + 0.5 + uTime * 0.045, r * 1.4 - uTime * 0.16);
        vec2 swirlUv2 = vec2(ang / 6.28318 + 0.25 - uTime * 0.032, r * 2.2 - uTime * 0.22);
        float n1 = texture2D(uNoise, swirlUv).r;
        float n2 = texture2D(uNoise, swirlUv2).r;
        float swirl = mix(n1, n2, 0.45);

        // Idle subtle glowing cyan portal curtain
        float idleCore = exp(-r * r * 3.4);
        float idleRing = smoothstep(0.68, 0.96, r) * (1.0 - smoothstep(0.95, 1.0, r));
        vec3 idleCol = mix(vec3(0.24, 0.78, 0.98), vec3(0.90, 0.99, 1.0), clamp(idleCore * 0.78 + swirl * 0.35 + idleRing * 0.55, 0.0, 1.0));
        float idleAlpha = clamp(0.22 + swirl * 0.22 + idleCore * 0.36 + idleRing * 0.44, 0.0, 0.85) * smoothstep(1.0, 0.94, r);

        // Ignited pure-white portal light expanding radially from center to fill the entire ring!
        float waveRadius = mix(0.05, 1.38, smoothstep(0.0, 0.88, uCharge));
        float whiteWave = smoothstep(waveRadius, waveRadius - 0.36, r);
        float solidWhite = smoothstep(0.55, 0.98, uCharge);
        float igniteMix = clamp(max(whiteWave * smoothstep(0.02, 0.35, uCharge), solidWhite), 0.0, 1.0);

        vec3 finalCol = mix(idleCol, vec3(1.0, 1.0, 1.0), igniteMix);
        float edgeFeather = mix(smoothstep(1.0, 0.94, r), smoothstep(1.0, 0.985, r), igniteMix);
        float finalAlpha = mix(idleAlpha, 1.0, igniteMix) * edgeFeather;

        gl_FragColor = vec4(finalCol, finalAlpha);
      }
    `,
  });
}

/** Soft additive luminous aura framing the circular portal doorway when it ignites! */
function createPortalAuraMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uCharge: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCharge;
      varying vec2 vUv;
      void main() {
        float r = length(vUv * 2.0 - 1.0);
        float glow = exp(-r * r * 4.2) * smoothstep(1.0, 0.25, r);
        vec3 col = mix(vec3(0.38, 0.88, 1.0), vec3(1.0, 1.0, 1.0), smoothstep(0.15, 0.85, uCharge));
        float alpha = glow * mix(0.18, 0.92, uCharge);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Stage 1 Massive Upgrade — Stylized Acropolis of Majastic:
 * - Distant Floating Archipelago (8 horizon sky-islands + beacon towers + waterfalls, ~106 draw calls total!)
 * - Constrained Cinematic Orbit (±73° scenic front sweep) + smooth micro mouse parallax
 * - Real-time World Time-of-Day Cycle (Dawn / Day / Dusk / Night, auto local clock + HUD toggle)
 * - Living World Motion: fake-bloom glow halos, rising sky lanterns, gliding aether fireflies
 * - 1-Click Guided Cinematic Tour camera support
 */
export class CitadelScene {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: CitadelSceneCallbacks;

  private pinElements = new Map<DistrictId, HTMLElement>();
  private subPinElements = new Map<string, HTMLElement>();
  private slotPinElements = new Map<string, { el: HTMLElement; anchor: THREE.Vector3 }>();

  private districts = new Map<DistrictId, DistrictRuntime>();
  private subTargets = new Map<string, SubRuntime>();
  private hitMeshes: THREE.Mesh[] = [];
  private meshMeta = new WeakMap<THREE.Mesh, MeshMeta>();
  private hoverUniforms = new WeakMap<THREE.Mesh, HoverState>();

  private sharedAtmos: SharedAtmosUniforms;
  private skyMat: THREE.ShaderMaterial;
  private timeMode: TimeMode = 'auto';
  private activeMood: TimeMood;

  private oracleRing: THREE.Mesh | null = null;
  private animAstrolabes: Array<{ obj: THREE.Object3D; speedX: number; speedY: number; speedZ: number }> = [];
  private animOracleCore: Array<{ obj: THREE.Object3D; baseY: number }> = [];
  private animShards: Array<{ obj: THREE.Object3D; baseY: number; phase: number; amp: number }> = [];
  private cloudNoiseTex: THREE.CanvasTexture;
  private spriteTex: THREE.CanvasTexture;
  private cloudLayers: Array<{ mat: THREE.ShaderMaterial; baseOpacity: number }> = [];
  private lightShafts: Array<{ mat: THREE.ShaderMaterial; baseOpacity: number }> = [];
  private waterfallMaterials: THREE.ShaderMaterial[] = [];
  private waterMaterials: THREE.ShaderMaterial[] = [];
  private blueprintLineMats: Array<{ mat: THREE.LineBasicMaterial; scale: number }> = [];
  private leyLineShaderMats: Array<{ mat: THREE.ShaderMaterial; scale: number }> = [];
  private oracleBeams: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; age: number; maxAge: number }> = [];
  private skyTrams: AetherSkyTrams;
  private astrolabeClock: KalawarsaAstrolabeClock;
  private theatre: AtmosphereTheatre;
  private sovereignFleet: SovereignFleet;
  private skyBastion: SkyBastionFortress;
  private pajajaranTerrain: PajajaranTerrainBelow;
  private openingDone = false;
  private portalApertureMat: THREE.ShaderMaterial | null = null;
  private portalAuraMat: THREE.ShaderMaterial | null = null;
  private portalRingMat: THREE.MeshBasicMaterial | null = null;
  private warping = false;
  private warpTimers: number[] = [];
  private portalChargeTween: gsap.core.Tween | null = null;

  private mistParticles: {
    points: THREE.Points;
    positions: Float32Array;
    meta: Array<{ bx: number; bz: number; baseY: number; rise: number; speed: number; phase: number }>;
  } | null = null;
  private skyLanterns: {
    points: THREE.Points;
    mat: THREE.PointsMaterial;
    positions: Float32Array;
    meta: Array<{ bx: number; bz: number; baseY: number; rise: number; speed: number; phase: number; sway: number }>;
  } | null = null;
  private aetherMotes: {
    points: THREE.Points;
    mat: THREE.PointsMaterial;
    positions: Float32Array;
    meta: Array<{ cx: number; cy: number; cz: number; rx: number; rz: number; speed: number; phase: number }>;
  } | null = null;
  private haloMat: THREE.PointsMaterial | null = null;
  private dustPoints: THREE.Points | null = null;
  private dustMat: THREE.PointsMaterial | null = null;
  private hoveredMeshes: THREE.Mesh[] = [];
  private skyShipFleet: SkyShipFleet;
  private hoveredShip: SkyShipHandle | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(-10, -10);
  private parallaxTarget = { x: 0, y: 0 };
  private parallaxCurrent = { x: 0, y: 0 };
  private hoveredDistrictId: DistrictId | null = null;
  private activePrecinct: 'activities' | 'team' | null = null;
  private drawerOpen = false;
  private tourActive = false;
  private showcaseMode = false;
  private glbLoaded = false;

  // Signature hero framing capturing Sky Harbor cleanly above dock -> North Gate -> Village -> Viaduct -> Oracle -> Keraton Logo!
  private readonly defaultSpherical = { azimuth: -2.72, polar: 1.07, distance: 176 };
  private readonly defaultLookAt = new THREE.Vector3(0, 3.0, -20.5);
  private readonly mobileDefaultSpherical = { azimuth: -2.72, polar: 0.90, distance: 222 };
  private readonly mobileDefaultLookAt = new THREE.Vector3(0, 3.5, -18.5);
  private targetSpherical = { azimuth: -2.72, polar: 1.07, distance: 176 };
  private currentSpherical = { azimuth: -2.72, polar: 1.07, distance: 176 };
  private targetLookAt = new THREE.Vector3(0, 3.0, -20.5);
  private currentLookAt = new THREE.Vector3(0, 3.0, -20.5);

  private isDragging = false;
  private dragMoved = false;
  private dragStart = { x: 0, y: 0 };
  private lastPointer = { x: 0, y: 0 };
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private lastTapTimeMs = 0;
  private userInteracted = false;

  private flyTween: gsap.core.Tween | null = null;
  private lookTween: gsap.core.Tween | null = null;
  private rafId = 0;
  private startTimeMs = 0;
  private lastFrameMs = 0;
  private reducedMotion = prefersReducedMotion();
  private disposed = false;

  private projVec = new THREE.Vector3();
  private rightVec = new THREE.Vector3();
  private forwardVec = new THREE.Vector3();
  private cleanups: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement, callbacks: CitadelSceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.activeMood = resolveMoodForLocalHour();
    const initialPreset = ATMOSPHERE_PRESETS[this.activeMood];
    this.sharedAtmos = createSharedAtmosUniforms(initialPreset);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initialPreset.skyAbyss);

    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(height, 1);
    this.camera = new THREE.PerspectiveCamera(this.computeResponsiveFov(aspect), aspect, 0.35, 1380);
    if (aspect < 1.0) {
      const mSph = this.getDefaultSpherical();
      const mLook = this.getDefaultLookAt();
      this.targetSpherical = { ...mSph };
      this.currentSpherical = { ...mSph };
      this.targetLookAt.copy(mLook);
      this.currentLookAt.copy(mLook);
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;

    this.cloudNoiseTex = createSeamlessCloudNoiseTexture();
    this.spriteTex = createMistSpriteTexture();

    const sky = createSkyDome(initialPreset);
    this.skyMat = sky.mat;
    this.scene.add(sky.mesh);

    this.buildAmbientStarlight(initialPreset);
    this.pajajaranTerrain = new PajajaranTerrainBelow(this.sharedAtmos, this.spriteTex, this.activeMood);
    this.scene.add(this.pajajaranTerrain.root);
    this.buildLightCloudSea(initialPreset);
    this.buildLightShafts(initialPreset);
    this.buildIslandArcaneCircuits(initialPreset);
    this.buildGlowHalos(initialPreset);
    this.buildSkyLanterns(initialPreset);
    this.buildAetherMotes();
    this.buildWaterfallMistSprites();
    this.skyShipFleet = new SkyShipFleet();
    this.scene.add(this.skyShipFleet.root);
    this.skyTrams = new AetherSkyTrams();
    this.scene.add(this.skyTrams.root);
    this.astrolabeClock = new KalawarsaAstrolabeClock();
    this.scene.add(this.astrolabeClock.root);
    this.theatre = new AtmosphereTheatre(this.activeMood);
    this.scene.add(this.theatre.root);
    this.sovereignFleet = new SovereignFleet(this.activeMood);
    this.scene.add(this.sovereignFleet.root);
    this.skyBastion = new SkyBastionFortress(this.sharedAtmos, this.activeMood);
    this.scene.add(this.skyBastion.root);
    this.loadStylizedGlb();
    this.bindEvents();

    this.callbacks.onTimeMoodResolved?.(this.activeMood, this.timeMode);
    this.applyOrbitCamera(true);
    this.startTimeMs = performance.now();
    this.lastFrameMs = this.startTimeMs;
    this.animate();
  }

  registerPinElement(id: DistrictId, el: HTMLElement): void {
    this.pinElements.set(id, el);
  }

  registerSubPinElement(subId: string, el: HTMLElement): void {
    this.subPinElements.set(subId, el);
  }

  registerSlotPinElement(slotId: string, el: HTMLElement, pos: [number, number, number]): void {
    this.slotPinElements.set(slotId, { el, anchor: new THREE.Vector3(...pos) });
  }

  setShowcaseMode(active: boolean): void {
    this.showcaseMode = active;
    this.updatePinVisibilityImmediate();
  }

  setPrecinctMode(precinct: 'activities' | 'team' | null): void {
    this.activePrecinct = precinct;
    this.updatePinVisibilityImmediate();
  }

  setTourMode(active: boolean): void {
    this.tourActive = active;
    if (active) {
      this.drawerOpen = false;
      this.activePrecinct = null;
    }
    this.updatePinVisibilityImmediate();
  }

  private computeResponsiveFov(aspect: number): number {
    // Expand vertical FOV gracefully on portrait mobile screens so the sky realm isn't cropped like a keyhole!
    if (aspect >= 1.0) return 40;
    const t = THREE.MathUtils.clamp((1.0 - aspect) / 0.56, 0, 1);
    return THREE.MathUtils.lerp(42, 58, t);
  }

  private isPortrait(): boolean {
    return window.innerWidth < window.innerHeight;
  }

  private getDefaultSpherical(): { azimuth: number; polar: number; distance: number } {
    if (!this.isPortrait()) return this.defaultSpherical;
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const pull = THREE.MathUtils.clamp(0.56 / Math.max(aspect, 0.38), 0.88, 1.32);
    return {
      azimuth: this.mobileDefaultSpherical.azimuth,
      polar: this.mobileDefaultSpherical.polar,
      distance: Math.round(this.mobileDefaultSpherical.distance * pull),
    };
  }

  private getDefaultLookAt(): THREE.Vector3 {
    return this.isPortrait() ? this.mobileDefaultLookAt : this.defaultLookAt;
  }

  private getMobileDistanceScale(): number {
    if (!this.isPortrait()) return 1.0;
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    return THREE.MathUtils.clamp(0.68 / Math.max(aspect, 0.40), 1.25, 1.55);
  }

  flyToTourStop(stop: CitadelTourStop): void {
    this.tourActive = true;
    this.drawerOpen = false;
    this.activePrecinct = null;
    const distScale = this.getMobileDistanceScale();
    this.tweenCameraTo(
      { azimuth: stop.azimuth, polar: stop.polar, distance: stop.distance * distScale },
      new THREE.Vector3(...stop.lookAt),
      1.45
    );
    this.updatePinVisibilityImmediate();
  }

  /**
   * Two-stage cinematic portal entry:
   * 1) Camera centers dead-front while the stationary portal aperture ITSELF ignites to blazing pure white!
   * 2) Camera flies straight INTO the already-bright pure-white portal disk until white light fills 100% of the screen!
   */
  flyIntoWebPortal(onComplete: () => void): void {
    this.clearWarpTimers();
    this.warping = true;
    this.tourActive = false;
    this.drawerOpen = true;
    this.activePrecinct = null;
    this.updatePinVisibilityImmediate();

    const portalCenter = new THREE.Vector3(-38, 7.4, -28);
    // Portal front normal faces (+0.50, 0, -0.87) -> azimuth +2.62 looks dead-center through the ring!
    if (this.reducedMotion) {
      if (this.portalApertureMat) this.portalApertureMat.uniforms.uCharge.value = 1.0;
      if (this.portalAuraMat) this.portalAuraMat.uniforms.uCharge.value = 1.0;
      if (this.portalRingMat) this.portalRingMat.color.set('#ffffff');
      this.tweenCameraTo({ azimuth: 2.62, polar: 1.56, distance: 0.9 }, portalCenter, 0.05);
      this.warpTimers.push(window.setTimeout(onComplete, 90));
      return;
    }

    // Phase 1 (0.0s -> 0.62s): Frame the portal dead-center and ignite the portal aperture to pure white!
    this.tweenCameraTo({ azimuth: 2.62, polar: 1.48, distance: 18.0 }, portalCenter, 0.52, 'power2.out');

    this.portalChargeTween?.kill();
    const chargeState = { v: (this.portalApertureMat?.uniforms.uCharge.value as number | undefined) ?? 0 };
    const ringStart = new THREE.Color('#6ef0ff');
    const ringWhite = new THREE.Color('#ffffff');
    this.portalChargeTween = gsap.to(chargeState, {
      v: 1.0,
      duration: 0.60,
      ease: 'power2.out',
      onUpdate: () => {
        if (this.portalApertureMat) this.portalApertureMat.uniforms.uCharge.value = chargeState.v;
        if (this.portalAuraMat) this.portalAuraMat.uniforms.uCharge.value = chargeState.v;
        if (this.portalRingMat) this.portalRingMat.color.copy(ringStart).lerp(ringWhite, chargeState.v);
      },
    });

    // Phase 2 (0.64s -> 1.38s): Fly dead-level straight INSIDE the already-blazing pure white portal!
    this.warpTimers.push(
      window.setTimeout(() => {
        if (this.disposed || !this.warping) return;
        this.tweenCameraTo({ azimuth: 2.62, polar: 1.57, distance: 0.88 }, portalCenter, 0.72, 'power2.in');
      }, 640)
    );

    // Phase 3 (1.32s): Portal disk now fills 100% of the viewport in pure #ffffff -> seamlessly reveal Majastic Web!
    this.warpTimers.push(
      window.setTimeout(() => {
        if (this.disposed || !this.warping) return;
        onComplete();
      }, 1320)
    );
  }

  /** Smoothly cools the portal aperture back down to calm cyan shimmer when returning to Acropolis. */
  resetPortalState(): void {
    this.clearWarpTimers();
    this.warping = false;
    this.portalChargeTween?.kill();
    const chargeState = { v: (this.portalApertureMat?.uniforms.uCharge.value as number | undefined) ?? 0 };
    const ringIdle = new THREE.Color('#6ef0ff');
    const ringWhite = new THREE.Color('#ffffff');
    this.portalChargeTween = gsap.to(chargeState, {
      v: 0.0,
      duration: this.reducedMotion ? 0.02 : 0.75,
      ease: 'power2.out',
      onUpdate: () => {
        if (this.portalApertureMat) this.portalApertureMat.uniforms.uCharge.value = chargeState.v;
        if (this.portalAuraMat) this.portalAuraMat.uniforms.uCharge.value = chargeState.v;
        if (this.portalRingMat) this.portalRingMat.color.copy(ringIdle).lerp(ringWhite, chargeState.v);
      },
    });
  }

  private clearWarpTimers(): void {
    for (const tid of this.warpTimers) window.clearTimeout(tid);
    this.warpTimers = [];
  }

  getTimeState(): { mode: TimeMode; mood: TimeMood } {
    return { mode: this.timeMode, mood: this.activeMood };
  }

  /** Smoothly transition the entire Acropolis world between Auto / Dawn / Day / Dusk / Night! */
  setTimeMode(mode: TimeMode): void {
    this.timeMode = mode;
    const nextMood: TimeMood = mode === 'auto' ? resolveMoodForLocalHour() : mode;
    this.activeMood = nextMood;
    this.callbacks.onTimeMoodResolved?.(nextMood, mode);
    this.tweenAtmosphereTo(ATMOSPHERE_PRESETS[nextMood]);
  }

  private tweenAtmosphereTo(p: AtmospherePreset): void {
    const dur = this.reducedMotion ? 0.05 : 1.35;
    const ease = 'power2.inOut';
    const tweenCol = (target: THREE.Color, hex: string) => {
      const dst = new THREE.Color(hex);
      gsap.to(target, { r: dst.r, g: dst.g, b: dst.b, duration: dur, ease });
    };

    tweenCol(this.skyMat.uniforms.uTop.value as THREE.Color, p.skyTop);
    tweenCol(this.skyMat.uniforms.uMid.value as THREE.Color, p.skyMid);
    tweenCol(this.skyMat.uniforms.uHorizon.value as THREE.Color, p.skyHorizon);
    tweenCol(this.skyMat.uniforms.uAbyss.value as THREE.Color, p.skyAbyss);

    const kDir = new THREE.Vector3(...p.keyDir).normalize();
    gsap.to(this.sharedAtmos.uKeyDir.value, { x: kDir.x, y: kDir.y, z: kDir.z, duration: dur, ease });
    tweenCol(this.sharedAtmos.uKeyColor.value, p.keyColor);
    gsap.to(this.sharedAtmos.uKeyIntensity, { value: p.keyIntensity, duration: dur, ease });
    tweenCol(this.sharedAtmos.uDuskColor.value, p.duskColor);
    gsap.to(this.sharedAtmos.uDuskIntensity, { value: p.duskIntensity, duration: dur, ease });
    tweenCol(this.sharedAtmos.uAmbLow.value, p.ambLow);
    tweenCol(this.sharedAtmos.uAmbHigh.value, p.ambHigh);
    gsap.to(this.sharedAtmos.uAmbIntensity, { value: p.ambIntensity, duration: dur, ease });
    gsap.to(this.sharedAtmos.uRimScale, { value: p.rimScale, duration: dur, ease });
    tweenCol(this.sharedAtmos.uFogColor.value, p.fogColor);
    gsap.to(this.sharedAtmos.uFogDensity, { value: p.fogDensity, duration: dur, ease });

    this.cloudLayers.forEach((cl, idx) => {
      tweenCol(cl.mat.uniforms.uColor.value as THREE.Color, p.cloudTints[idx] ?? p.cloudTints[0]);
      tweenCol(cl.mat.uniforms.uHighlight.value as THREE.Color, p.cloudHighlight);
      gsap.to(cl.mat.uniforms.uOpacity, { value: cl.baseOpacity * p.cloudOpacityMult, duration: dur, ease });
    });

    for (const s of this.lightShafts) {
      gsap.to(s.mat.uniforms.uOpacity, { value: s.baseOpacity * p.shaftOpacityMult, duration: dur, ease });
    }
    if (this.dustMat) gsap.to(this.dustMat, { opacity: p.starOpacity, duration: dur, ease });
    if (this.skyLanterns) gsap.to(this.skyLanterns.mat, { opacity: p.lanternOpacity, duration: dur, ease });
    if (this.haloMat) gsap.to(this.haloMat, { opacity: p.haloOpacity, duration: dur, ease });
    for (const lm of this.blueprintLineMats) {
      gsap.to(lm.mat, { opacity: p.blueprintOpacity * lm.scale, duration: dur, ease });
    }
    for (const sm of this.leyLineShaderMats) {
      gsap.to(sm.mat.uniforms.uBaseOpacity, { value: p.blueprintOpacity * sm.scale, duration: dur, ease });
    }
    this.astrolabeClock.setMood(this.activeMood);
    this.theatre.setMood(this.activeMood);
    this.sovereignFleet.setMood(this.activeMood);
    this.skyBastion.setMood(this.activeMood);
    this.pajajaranTerrain.setMood(this.activeMood);
  }

  private buildAmbientStarlight(p: AtmospherePreset): void {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#c2f6ff'),
      new THREE.Color('#f0d494'),
      new THREE.Color('#f6f3ee'),
      new THREE.Color('#92c6ff'),
    ];

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const r = 72 + rand() * 175;
      const theta = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = 8 + rand() * 88;
      positions[i * 3 + 2] = Math.sin(theta) * r;
      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.2,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: p.starOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustMat = mat;
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  private buildLightCloudSea(p: AtmospherePreset): void {
    const specs = [
      { y: -5.6, size: 220, x: 0, z: -2, opacity: 0.34, sx: 0.014, sz: 0.008, rep: 3.1, seed: 0.09 },
      { y: -11.0, size: 320, x: -6, z: 12, opacity: 0.48, sx: -0.009, sz: 0.007, rep: 2.4, seed: 0.42 },
      { y: -18.0, size: 440, x: 6, z: 22, opacity: 0.54, sx: 0.006, sz: -0.008, rep: 1.8, seed: 0.78 },
    ];

    specs.forEach((l, idx) => {
      const geo = new THREE.PlaneGeometry(l.size, l.size, 1, 1);
      const mat = createLightCloudMaterial(
        this.cloudNoiseTex,
        l.opacity * p.cloudOpacityMult,
        l.sx,
        l.sz,
        l.rep,
        p.cloudTints[idx],
        p.cloudHighlight,
        l.seed
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.position.set(l.x, l.y, l.z);
      mesh.renderOrder = -1;
      this.scene.add(mesh);
      this.cloudLayers.push({ mat, baseOpacity: l.opacity });
    });
  }

  private buildLightShafts(p: AtmospherePreset): void {
    const shafts = [
      { rB: 3.6, rT: 8.4, h: 28, color: '#5ce9f7', op: 0.14, pos: [0, 17.5, 1.5] as [number, number, number] },
      { rB: 6.5, rT: 12.0, h: 30, color: '#e6d8b4', op: 0.10, pos: [0, 25.0, 37.0] as [number, number, number] },
      { rB: 3.8, rT: 7.0, h: 16, color: '#ef8a5a', op: 0.08, pos: [-22.2, 13.5, 17.8] as [number, number, number] },
    ];
    for (const s of shafts) {
      const created = createLightShaft(s.rB, s.rT, s.h, s.color, s.op * p.shaftOpacityMult);
      created.mesh.position.set(...s.pos);
      this.scene.add(created.mesh);
      this.lightShafts.push({ mat: created.mat, baseOpacity: s.op });
    }
  }

  /** Soft additive fake-bloom halos over lanterns, Keraton doorway, Logo 3D & distant beacons (1 draw call!). */
  private buildGlowHalos(p: AtmospherePreset): void {
    const pts: Array<[number, number, number, string]> = [
      // Core sanctuary glow centers (Three.js Y-up: x, bz, -by)
      [0, 25.8, 37.0, '#d8f4ff'],   // Pure-white Logo 3D crown
      [0, 12.5, 34.0, '#ffca72'],   // Keraton sanctum doorway
      [0, 7.2, 1.5, '#6cf2ff'],     // Oracle crystal core
      [-21.2, 8.2, 15.8, '#ff9848'],// Benteng Games fire gate
      [-3.1, 4.7, -30.6, '#ffc868'],// Bridge braziers
      [3.1, 4.7, -30.6, '#ffc868'],
      [-3.1, 2.6, -39.6, '#ffc868'],
      [3.1, 2.6, -39.6, '#ffc868'],
      // Stage 2 Satellite Monuments (Portal Web, Kronik Tower, Balai Kemitraan, Sky Harbor Beacon!)
      [-38.0, 7.6, -28.0, '#6cf2ff'],
      [36.5, 15.2, 24.5, '#ffca72'],
      [38.5, 6.2, -29.0, '#72f0c2'],
      [-6.8, 9.2, -83.2, '#ffca72'],
      [-15.6, 4.6, -81.9, '#ffaa44'],
      [15.6, 4.6, -81.9, '#ffaa44'],
      // Distant Archipelago Beacon Watchtowers (magical twinkling depth on the horizon!)
      [-78.0, 41.0, 118.0, '#ffc86e'],
      [84.0, 45.0, 126.0, '#ffc86e'],
      [-96.0, 18.0, 66.0, '#ffbe64'],
      [102.0, 20.0, 72.0, '#ffbe64'],
      [-108.0, 14.5, 8.0, '#88f2ff'],
      [112.0, 16.0, 12.0, '#88f2ff'],
    ];

    const positions = new Float32Array(pts.length * 3);
    const colors = new Float32Array(pts.length * 3);
    pts.forEach(([x, y, z, hex], i) => {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const c = new THREE.Color(hex);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 10.5,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: p.haloOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.haloMat = mat;
    this.scene.add(new THREE.Points(geo, mat));
  }

  /** 42 warm golden Nusantara sky lanterns drifting lazily up from the village & distant sky isles! */
  private buildSkyLanterns(p: AtmospherePreset): void {
    const meta: Array<{ bx: number; bz: number; baseY: number; rise: number; speed: number; phase: number; sway: number }> = [];
    let seed = 812;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 42; i++) {
      const fromVillage = i < 20;
      const bx = fromVillage ? (rand() - 0.5) * 48 : (rand() - 0.5) * 190;
      const bz = fromVillage ? -44 - rand() * 24 : -20 + rand() * 145;
      meta.push({
        bx,
        bz,
        baseY: fromVillage ? 2.5 + rand() * 6 : 4 + rand() * 16,
        rise: 26 + rand() * 24,
        speed: 0.018 + rand() * 0.018,
        phase: rand(),
        sway: 1.5 + rand() * 2.5,
      });
    }

    const positions = new Float32Array(meta.length * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 2.35,
      map: this.spriteTex,
      color: new THREE.Color('#ffbe62'),
      transparent: true,
      opacity: p.lanternOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.skyLanterns = { points, mat, positions, meta };
  }

  /** 34 luminous cyan & gold aether fireflies / light birds gliding in gentle orbits around the sanctuary! */
  private buildAetherMotes(): void {
    const meta: Array<{ cx: number; cy: number; cz: number; rx: number; rz: number; speed: number; phase: number }> = [];
    const colors = new Float32Array(34 * 3);
    let seed = 955;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 34; i++) {
      meta.push({
        cx: (rand() - 0.5) * 44,
        cy: 5.5 + rand() * 18,
        cz: -14 + rand() * 52,
        rx: 5 + rand() * 11,
        rz: 5 + rand() * 11,
        speed: (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.16),
        phase: rand() * Math.PI * 2,
      });
      const c = new THREE.Color(i % 2 === 0 ? '#7ef4ff' : '#ffd88a');
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const positions = new Float32Array(meta.length * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.45,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.aetherMotes = { points, mat, positions, meta };
  }

  /**
   * Crisp glowing arcane-circuit ley-lines + luminous pinpoint junction nodes
   * etched across EVERY island's top surface ("setiap kulit pulau") in 2 total draw calls!
   */
  private buildIslandArcaneCircuits(p: AtmospherePreset): void {
    const linePts: number[] = [];
    const nodePts: number[] = [];

    const pushSeg = (x1: number, z1: number, x2: number, z2: number, py: number) => {
      linePts.push(x1, py, z1, x2, py, z2);
    };
    const pushPoly = (pts: Array<[number, number]>, py: number, addNodes = true) => {
      for (let i = 0; i < pts.length - 1; i++) {
        pushSeg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], py);
      }
      if (addNodes && pts.length > 0) {
        const end = pts[pts.length - 1];
        nodePts.push(end[0], py + 0.05, end[1]);
      }
    };
    const pushArc = (
      cx: number,
      cz: number,
      rx: number,
      rz: number,
      a0: number,
      a1: number,
      segs: number,
      py: number,
      rotY = 0
    ) => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const toW = (lx: number, lz: number): [number, number] => [
        cx + lx * cosR + lz * sinR,
        cz - lx * sinR + lz * cosR,
      ];
      for (let i = 0; i < segs; i++) {
        const t0 = a0 + (i / segs) * (a1 - a0);
        const t1 = a0 + ((i + 1) / segs) * (a1 - a0);
        const [x0, z0] = toW(Math.cos(t0) * rx, Math.sin(t0) * rz);
        const [x1, z1] = toW(Math.cos(t1) * rx, Math.sin(t1) * rz);
        pushSeg(x0, z0, x1, z1, py);
      }
    };
    const pushLocalTrace = (
      cx: number,
      cz: number,
      rotY: number,
      pts: Array<[number, number]>,
      py: number,
      nodeAtEnd = true
    ) => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const worldPts: Array<[number, number]> = pts.map(([lx, lz]) => [
        cx + lx * cosR + lz * sinR,
        cz - lx * sinR + lz * cosR,
      ]);
      pushPoly(worldPts, py, nodeAtEnd);
    };

    // 1) MAIN ACROPOLIS PLAZA ISLAND (center 0, 1.5, deck y = 3.86)
    const yMain = 3.86;
    const cz = 1.5;
    pushArc(0, cz, 11.35, 11.35, 0, Math.PI * 2, 64, yMain);
    pushArc(0, cz, 12.85, 12.85, -Math.PI * 0.45, Math.PI * 0.45, 24, yMain);
    pushArc(0, cz, 12.85, 12.85, Math.PI * 0.55, Math.PI * 1.45, 24, yMain);
    // Outer main terrace perimeter circuit segments hugging the circular stone rim!
    pushArc(0, cz, 22.8, 22.8, Math.PI * 0.58, Math.PI * 0.88, 16, yMain);
    pushArc(0, cz, 22.8, 22.8, Math.PI * 1.12, Math.PI * 1.42, 16, yMain);
    pushArc(0, cz, 22.8, 22.8, Math.PI * 1.56, Math.PI * 1.72, 10, yMain);
    pushArc(0, cz, 22.8, 22.8, Math.PI * 0.28, Math.PI * 0.44, 10, yMain);

    const mainTraces: Array<Array<[number, number]>> = [
      // North axis -> Bridgehead
      [[0, cz - 11.35], [0, -18.5], [-1.35, -19.85]],
      [[0, -18.5], [1.35, -19.85]],
      [[-2.1, -20.5], [-2.1, -29.8]],
      [[2.1, -20.5], [2.1, -29.8]],
      // South axis -> Keraton Grand Stairs
      [[-1.8, cz + 11.2], [-1.8, 13.9]],
      [[1.8, cz + 11.2], [1.8, 13.9]],
      [[-4.2, cz + 10.6], [-6.8, 15.2], [-10.5, 15.2]],
      [[4.2, cz + 10.6], [6.8, 15.2], [10.5, 15.2]],
      // West & East branches -> Stoa Web, Agora & waterfall channels
      [[-11.35, cz], [-13.4, cz]],
      [[-8.2, cz - 7.9], [-11.5, cz - 11.2], [-18.2, cz - 11.2]],
      [[-8.2, cz + 7.9], [-11.8, cz + 11.5], [-17.5, cz + 11.5]],
      [[11.35, cz], [14.1, cz]],
      [[9.2, cz - 6.6], [12.4, cz - 9.8], [14.8, cz - 9.8]],
      [[9.2, cz + 6.6], [12.4, cz + 9.8], [14.8, cz + 9.8]],
      // Subtle geometric runes framing West & East waterfall spill channels
      [[-19.8, -7.8], [-23.5, -7.8], [-25.0, -6.3]],
      [[19.8, -7.8], [23.5, -7.8], [25.0, -6.3]],
    ];
    for (const tr of mainTraces) pushPoly(tr, yMain, true);
    for (let i = 0; i < 8; i++) {
      const a = i * (Math.PI / 4);
      nodePts.push(Math.cos(a) * 11.35, yMain + 0.05, cz + Math.sin(a) * 11.35);
    }

    // 2) SUMMIT KERATON TERRACE (center 0, 36.5, marble top y = 9.57)
    const ySum = 9.57;
    pushArc(0, 36.5, 12.95, 12.95, 0, Math.PI * 2, 16, ySum);
    for (const sx of [-1, 1]) {
      pushPoly(
        [
          [sx * 1.4, 24.1],
          [sx * 1.4, 27.2],
          [sx * 5.8, 29.5],
          [sx * 11.2, 29.5],
          [sx * 11.6, 36.5],
          [sx * 10.2, 44.2],
        ],
        ySum,
        true
      );
      nodePts.push(sx * 11.6, ySum + 0.05, 36.5);
      nodePts.push(sx * 1.4, ySum + 0.05, 24.1);
    }

    // 3) BENTENG MAJASTIC GAMES SPUR (center -22.2, 17.8, y = 6.16, rotY = -0.78)
    const yKeep = 6.16;
    pushArc(-22.2, 17.8, 9.05, 9.05, 0, Math.PI * 2, 8, yKeep, -0.78);
    for (const sx of [-1, 1]) {
      pushLocalTrace(-22.2, 17.8, -0.78, [[sx * 1.6, -3.5], [sx * 2.8, -5.6], [sx * 2.8, -8.3]], yKeep, true);
      pushLocalTrace(-22.2, 17.8, -0.78, [[sx * 6.8, -1.8], [sx * 8.4, -0.2]], yKeep, true);
    }

    // 4) NORTH FORECOURT VILLAGE ISLAND (center 0, -55.5, oval slab y = 1.72)
    const yVil = 1.72;
    const vz = -55.5;
    // Elliptical perimeter circuit hugging the entire village island crust!
    pushArc(0, vz, 25.4, 11.4, 0.14, Math.PI * 0.42, 16, yVil);
    pushArc(0, vz, 25.4, 11.4, Math.PI * 0.58, Math.PI * 0.86, 16, yVil);
    pushArc(0, vz, 25.4, 11.4, Math.PI * 1.14, Math.PI * 1.42, 16, yVil);
    pushArc(0, vz, 25.4, 11.4, Math.PI * 1.58, Math.PI * 1.86, 16, yVil);
    // Framing circuit around central mirror pond + South bridgehead link
    for (const sx of [-1, 1]) {
      pushPoly(
        [
          [sx * 3.7, vz + 6.4],
          [sx * 3.7, vz - 6.4],
          [sx * 1.8, vz - 8.2],
          [sx * 1.8, vz - 10.2],
        ],
        yVil,
        true
      );
      pushPoly(
        [
          [sx * 3.7, vz + 6.4],
          [sx * 2.1, vz + 8.6],
          [sx * 2.1, -40.2],
        ],
        yVil + 0.03,
        true
      );
      nodePts.push(sx * 3.7, yVil + 0.05, vz + 6.4);
      nodePts.push(sx * 3.7, yVil + 0.05, vz - 6.4);
    }
    // Branching West Web Villa circuits
    pushPoly([[-3.7, vz], [-8.8, vz], [-10.4, vz + 1.6]], yVil, true);
    pushPoly([[-6.8, vz - 4.2], [-12.2, vz - 4.2], [-15.8, vz - 7.4], [-20.5, vz - 7.4]], yVil, true);
    pushPoly([[-6.8, vz + 4.2], [-12.2, vz + 4.2], [-15.8, vz + 7.2], [-20.2, vz + 7.2]], yVil, true);
    // Branching East Game Village circuits
    pushPoly([[3.7, vz], [8.4, vz], [10.4, vz - 1.8], [16.5, vz - 1.8]], yVil, true);
    pushPoly([[6.8, vz - 4.2], [11.8, vz - 4.2], [15.4, vz - 7.4], [20.6, vz - 7.4]], yVil, true);
    pushPoly([[6.8, vz + 4.2], [11.8, vz + 4.2], [15.4, vz + 7.2], [20.6, vz + 7.2]], yVil, true);

    // 5) SATELLITE ISLE 1 — PORTAL MAJASTIC WEB (center -38.0, -28.0, y = 3.09, rotY = -0.52)
    const yPw = 3.09;
    pushArc(-38.0, -28.0, 6.45, 6.45, 0, Math.PI * 2, 12, yPw, -0.52);
    pushArc(-38.0, -28.0, 4.75, 4.75, 0, Math.PI * 2, 24, yPw, -0.52);
    for (const sx of [-1, 1]) {
      pushLocalTrace(-38.0, -28.0, -0.52, [[sx * 1.4, -6.4], [sx * 1.4, -2.4], [sx * 2.5, -1.3]], yPw, true);
      pushLocalTrace(-38.0, -28.0, -0.52, [[sx * 1.4, 6.4], [sx * 1.4, 2.4], [sx * 2.5, 1.3]], yPw, true);
      pushLocalTrace(-38.0, -28.0, -0.52, [[sx * 4.75, 0], [sx * 6.45, 0]], yPw, true);
    }

    // 6) SATELLITE ISLE 2 — MENARA KRONIK (center 36.5, 24.5, y = 6.18 & 7.32, rotY = +0.58)
    const yKr1 = 6.18;
    const yKr2 = 7.32;
    pushArc(36.5, 24.5, 7.45, 7.45, 0, Math.PI * 2, 8, yKr1, 0.58);
    pushArc(36.5, 24.5, 5.45, 5.45, 0, Math.PI * 2, 8, yKr2, 0.58);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + Math.PI * 0.25;
      pushLocalTrace(
        36.5,
        24.5,
        0.58,
        [
          [Math.cos(a) * 5.8, Math.sin(a) * 5.8],
          [Math.cos(a) * 7.45, Math.sin(a) * 7.45],
        ],
        yKr1,
        true
      );
    }

    // 7) SATELLITE ISLE 3 — BALAI KEMITRAAN (center 38.5, -29.0, y = 3.33, rotY = +0.48)
    const yKm = 3.33;
    pushArc(38.5, -29.0, 6.62, 6.62, 0, Math.PI * 2, 12, yKm, 0.48);
    for (const sx of [-1, 1]) {
      pushLocalTrace(38.5, -29.0, 0.48, [[sx * 1.6, -6.5], [sx * 1.6, -3.6], [sx * 3.8, -3.6]], yKm, true);
      pushLocalTrace(38.5, -29.0, 0.48, [[sx * 4.8, 1.5], [sx * 6.4, 2.2]], yKm, true);
    }

    // 8) NORTH SKY-HARBOR PIER (center 0, -81.5, oval deck y = 1.72)
    const ySh = 1.72;
    const shz = -81.5;
    pushArc(0, shz, 9.8, 4.9, 0.14, Math.PI * 0.86, 18, ySh);
    pushArc(0, shz, 9.8, 4.9, Math.PI * 1.14, Math.PI * 1.86, 18, ySh);
    for (const sx of [-1, 1]) {
      pushPoly(
        [
          [sx * 1.9, -67.8],
          [sx * 1.9, -76.5],
          [sx * 4.4, -79.2],
          [sx * 8.6, -81.9],
        ],
        ySh,
        true
      );
      nodePts.push(sx * 8.6, ySh + 0.05, -81.9);
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    const lineMat = this.createLeyLineShaderMaterial(p.blueprintOpacity);
    this.leyLineShaderMats.push({ mat: lineMat, scale: 1.0 });
    this.scene.add(new THREE.LineSegments(lineGeo, lineMat));

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(nodePts, 3));
    const nodeMat = new THREE.PointsMaterial({
      size: 1.38,
      map: this.spriteTex,
      color: 0xbef9ff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scene.add(new THREE.Points(nodeGeo, nodeMat));
  }

  /** Adds matching crisp hexagonal magic-circuit traces directly on top of each floating cliff shard! */
  private attachShardCircuit(shardObj: THREE.Object3D, topY: number, radius: number): void {
    const pts: number[] = [];
    const nodes: number[] = [];
    const r = radius * 0.78;
    const py = topY + 0.06;
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const x0 = Math.cos(a0) * r;
      const z0 = Math.sin(a0) * r * 0.85;
      const x1 = Math.cos(a1) * r;
      const z1 = Math.sin(a1) * r * 0.85;
      pts.push(x0, py, z0, x1, py, z1);
      if (i % 2 === 0) {
        pts.push(x0, py, z0, x0 * 0.35, py, z0 * 0.35);
        nodes.push(x0, py + 0.04, z0);
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lineMat = this.createLeyLineShaderMaterial(ATMOSPHERE_PRESETS[this.activeMood].blueprintOpacity * 0.92);
    this.leyLineShaderMats.push({ mat: lineMat, scale: 0.92 });
    shardObj.add(new THREE.LineSegments(lineGeo, lineMat));

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(nodes, 3));
    const nodeMat = new THREE.PointsMaterial({
      size: 1.15,
      map: this.spriteTex,
      color: 0xbef9ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    shardObj.add(new THREE.Points(nodeGeo, nodeMat));
  }

  private buildArchitecturalEdgeLines(root: THREE.Object3D): void {
    const targetPrefixes = [
      'MONUMENT_Keraton_Induk',
      'MONUMENT_Stoa_Web',
      'MONUMENT_Benteng_Games',
      'MONUMENT_Portal_Web',
      'MONUMENT_Kronik_Tower',
      'MONUMENT_Balai_Kemitraan',
      'MONUMENT_Sky_Harbor',
      'PROJ_',
      'Portal_Arrival_North',
      'MONUMENT_Team_',
    ];
    const verts: number[] = [];
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();

    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.name || !targetPrefixes.some((p) => mesh.name.startsWith(p))) return;
      const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (m instanceof THREE.MeshBasicMaterial) return;

      const edges = new THREE.EdgesGeometry(mesh.geometry, 36);
      const pos = edges.getAttribute('position');
      if (pos) {
        for (let i = 0; i < pos.count; i += 2) {
          tmpA.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          tmpB.fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
          verts.push(tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z);
        }
      }
      edges.dispose();
    });

    if (!verts.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x6eeeff,
      transparent: true,
      opacity: ATMOSPHERE_PRESETS[this.activeMood].blueprintOpacity * 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.blueprintLineMats.push({ mat, scale: 0.34 });
    this.scene.add(new THREE.LineSegments(geo, mat));
  }

  private buildWaterfallMistSprites(): void {
    const meta: Array<{ bx: number; bz: number; baseY: number; rise: number; speed: number; phase: number }> = [];
    let seed = 404;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (const side of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        meta.push({
          bx: side * (32.0 + rand() * 6.5),
          bz: -9.5 + (rand() - 0.5) * 9.5,
          baseY: -20.0 + rand() * 6.0,
          rise: 9.5 + rand() * 6.5,
          speed: 0.09 + rand() * 0.08,
          phase: rand(),
        });
      }
    }

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + rand() * 0.3;
      const dist = 20 + rand() * 34;
      meta.push({
        bx: Math.cos(a) * dist,
        bz: Math.sin(a) * dist,
        baseY: -13.5 + rand() * 5.0,
        rise: 4.0 + rand() * 3.5,
        speed: 0.04 + rand() * 0.05,
        phase: rand(),
      });
    }

    const positions = new Float32Array(meta.length * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 13.5,
      map: this.spriteTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      color: new THREE.Color('#a8d4f8'),
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.mistParticles = { points, positions, meta };
  }

  private loadStylizedGlb(): void {
    const loader = new GLTFLoader();
    loader.load(
      '/models/majastic_acropolis_stylized.glb',
      (gltf) => {
        if (this.disposed) return;
        const root = gltf.scene;

        const sharedStylized = new Map<string, THREE.ShaderMaterial>();
        const sharedBasic = new Map<string, THREE.MeshBasicMaterial>();
        const sharedWater = createMirrorWaterMaterial(this.sharedAtmos);
        this.waterMaterials.push(sharedWater);
        const wfMainMat = createWaterfallShaderMaterial(this.cloudNoiseTex, false, false);
        const wfSprayMat = createWaterfallShaderMaterial(this.cloudNoiseTex, true, false);
        const wfDistantMat = createWaterfallShaderMaterial(this.cloudNoiseTex, false, true);
        const spillMat = createSpillChannelShaderMaterial(this.cloudNoiseTex);
        this.waterfallMaterials.push(wfMainMat, wfSprayMat, wfDistantMat, spillMat);

        root.traverse((obj) => {
          if (!(obj as THREE.Mesh).isMesh) return;
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = false;
          mesh.receiveShadow = false;

          if (mesh.name.startsWith('Waterfall_Main_')) {
            mesh.material = wfMainMat;
            return;
          }
          if (mesh.name.startsWith('Waterfall_Spray_')) {
            mesh.material = wfSprayMat;
            return;
          }
          if (mesh.name.startsWith('Distant_Waterfall_')) {
            mesh.material = wfDistantMat;
            return;
          }
          if (mesh.name.startsWith('Spill_Channel_') || mesh.name.startsWith('Feeder_Channel_')) {
            mesh.material = spillMat;
            return;
          }

          const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          const matName = rawMat?.name ?? '';

          if (matName === 'M_Mirror_Pool') {
            mesh.material = sharedWater;
            return;
          }

          const emissiveHex = PURE_EMISSIVE[matName];
          if (emissiveHex) {
            let b = sharedBasic.get(matName);
            if (!b) {
              b = new THREE.MeshBasicMaterial({ color: emissiveHex });
              sharedBasic.set(matName, b);
            }
            mesh.material = b;
            return;
          }

          let sMat = sharedStylized.get(matName);
          if (!sMat) {
            sMat = createStylizedMaterial(matName, this.sharedAtmos);
            sharedStylized.set(matName, sMat);
          }
          mesh.material = sMat;
        });

        this.scene.add(root);
        root.updateMatrixWorld(true);
        this.buildArchitecturalEdgeLines(root);

        const nodeByName = new Map<string, THREE.Object3D>();
        root.traverse((obj) => {
          nodeByName.set(obj.name, obj);
          if (obj.name === 'Logo_Astrolabe_1') {
            this.animAstrolabes.push({ obj, speedX: 0.06, speedY: 0.26, speedZ: 0.12 });
          } else if (obj.name === 'Logo_Astrolabe_2') {
            this.animAstrolabes.push({ obj, speedX: -0.08, speedY: -0.19, speedZ: 0.09 });
          } else if (obj.name === 'Oracle_Ast1') {
            this.animAstrolabes.push({ obj, speedX: 0.18, speedY: 0.34, speedZ: 0.08 });
          } else if (obj.name === 'Oracle_Ast2') {
            this.animAstrolabes.push({ obj, speedX: -0.14, speedY: -0.28, speedZ: 0.12 });
          } else if (obj.name === 'Portal_Web_Ring') {
            // Keep Portal_Web_Ring completely stationary & flush concentric with the brass portal arch!
            obj.rotation.set(Math.PI * 0.5, 0, 0);
            const ringMesh = obj as THREE.Mesh;
            const ringMat = new THREE.MeshBasicMaterial({ color: '#6ef0ff' });
            ringMesh.material = ringMat;
            this.portalRingMat = ringMat;
          } else if (obj.name === 'Oracle_CoreT' || obj.name === 'Oracle_CoreB') {
            this.animOracleCore.push({ obj, baseY: obj.position.y });
          } else if (/^Floating_Shard_\d+$/.test(obj.name)) {
            const idx = Number(obj.name.slice(-1)) || 0;
            this.animShards.push({ obj, baseY: obj.position.y, phase: idx * 1.15, amp: 0.48 + (idx % 3) * 0.18 });
            const shardSpecs: Array<[number, number]> = [
              [2.5, 4.2],
              [3.0, 4.6],
              [6.8, 5.0],
              [8.5, 4.8],
              [-0.4, 3.8],
              [0.0, 4.0],
            ];
            const [sTop, sRad] = shardSpecs[idx] ?? [2.5, 4.2];
            this.attachShardCircuit(obj, sTop, sRad);
          }
        });

        // Mount glowing arcane energy aperture + soft rim bloom directly inside MONUMENT_Portal_Web!
        const portalNode = nodeByName.get('MONUMENT_Portal_Web');
        if (portalNode) {
          const apGeo = new THREE.CircleGeometry(2.96, 48);
          const apMat = createPortalApertureMaterial(this.cloudNoiseTex);
          this.portalApertureMat = apMat;
          const apMesh = new THREE.Mesh(apGeo, apMat);
          apMesh.position.set(0, 5.2, 0);
          apMesh.renderOrder = 5;
          portalNode.add(apMesh);

          const auraGeo = new THREE.PlaneGeometry(11.6, 11.6);
          const auraMat = createPortalAuraMaterial();
          this.portalAuraMat = auraMat;
          const auraMesh = new THREE.Mesh(auraGeo, auraMat);
          auraMesh.position.set(0, 5.2, -0.04);
          auraMesh.renderOrder = 4;
          portalNode.add(auraMesh);
        }

        // Inlay authentic SMKN 1 Majalengka emblem onto BOTH faces of the carved medallion atop Balai Kemitraan!
        const smkAnchor = nodeByName.get('ANCHOR_SMK_Emblem');
        if (smkAnchor) {
          const texLoader = new THREE.TextureLoader();
          texLoader.load('/images/kegiatan/mitra/smkn1-majalengka.png', (smkTex) => {
            if (this.disposed) return;
            smkTex.colorSpace = THREE.SRGBColorSpace;
            const plaqueGeo = new THREE.PlaneGeometry(2.65, 2.65);
            const plaqueMat = new THREE.MeshBasicMaterial({
              map: smkTex,
              transparent: true,
              alphaTest: 0.08,
            });
            // Front face (Blender +Y = Three.js -Z) facing hero camera & main plaza
            const frontPlaque = new THREE.Mesh(plaqueGeo, plaqueMat);
            frontPlaque.position.set(0, 0, -0.27);
            frontPlaque.rotation.y = Math.PI;
            smkAnchor.add(frontPlaque);

            // Rear face (Three.js +Z) so orbiting around the East flank also shows the carved crest!
            const backPlaque = new THREE.Mesh(plaqueGeo, plaqueMat);
            backPlaque.position.set(0, 0, 0.27);
            smkAnchor.add(backPlaque);
          });
        }

        for (const sub of CITADEL_SUB_TARGETS) {
          const node = nodeByName.get(sub.meshName);
          if (!node) continue;
          const box = new THREE.Box3().setFromObject(node);
          const center = new THREE.Vector3();
          box.getCenter(center);
          const pinAnchor = new THREE.Vector3(center.x, box.max.y + 1.5, center.z);
          const meshes = collectMeshes(node);
          for (const m of meshes) {
            this.prepareHoverMaterial(m);
            this.meshMeta.set(m, { districtId: sub.parentDistrict, subId: sub.id });
            this.hitMeshes.push(m);
          }
          this.subTargets.set(sub.id, { spec: sub, center, pinAnchor, meshes });
        }

        for (const d of CITADEL_DISTRICTS) {
          const unionBox = new THREE.Box3();
          const districtMeshes: THREE.Mesh[] = [];
          const names = d.clusterMeshes?.length ? d.clusterMeshes : [d.meshName];

          for (const n of names) {
            const node = nodeByName.get(n);
            if (!node) continue;
            unionBox.expandByObject(node);
            if (!d.isPrecinct) {
              const meshes = collectMeshes(node);
              for (const m of meshes) {
                this.prepareHoverMaterial(m);
                this.meshMeta.set(m, { districtId: d.id });
                this.hitMeshes.push(m);
                districtMeshes.push(m);
              }
            } else {
              districtMeshes.push(...collectMeshes(node));
            }
          }

          if (!unionBox.isEmpty()) {
            const center = new THREE.Vector3();
            unionBox.getCenter(center);
            const [ox, oy, oz] = d.pinAnchorOffset ?? [0, 0, 0];
            const pinAnchor = new THREE.Vector3(
              center.x + ox,
              unionBox.max.y + d.pinYOffset + oy,
              center.z + oz
            );
            this.districts.set(d.id, { spec: d, center, pinAnchor, meshes: districtMeshes });
          }
        }

        const oracleRt = this.districts.get('contact');
        if (oracleRt) {
          const ringGeo = new THREE.RingGeometry(8.9, 9.25, 48);
          ringGeo.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0x5ce9f7,
            transparent: true,
            opacity: 0.36,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          this.oracleRing = new THREE.Mesh(ringGeo, ringMat);
          this.oracleRing.position.set(oracleRt.center.x, 4.18, oracleRt.center.z);
          this.scene.add(this.oracleRing);
        }

        this.skyBastion.buildOnCliff(root.getObjectByName('Arch_Peak_SW') ?? null);

        this.glbLoaded = true;
        this.callbacks.onLoadProgress?.(100);
        this.callbacks.onLoadComplete?.();
        this.updatePinVisibilityImmediate();
        this.playOpeningCloudBreak();
      },
      (evt) => {
        if (evt.total > 0) {
          this.callbacks.onLoadProgress?.(Math.min(96, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      () => {
        this.callbacks.onLoadError?.();
      }
    );
  }

  private prepareHoverMaterial(mesh: THREE.Mesh): void {
    const mat = mesh.material;
    if (!(mat instanceof THREE.ShaderMaterial) || !mat.uniforms.uHoverStrength) return;
    const cloned = mat.clone();
    // Preserve shared live atmosphere uniform references after clone!
    cloned.uniforms.uKeyDir = this.sharedAtmos.uKeyDir;
    cloned.uniforms.uDuskDir = this.sharedAtmos.uDuskDir;
    cloned.uniforms.uKeyColor = this.sharedAtmos.uKeyColor;
    cloned.uniforms.uKeyIntensity = this.sharedAtmos.uKeyIntensity;
    cloned.uniforms.uDuskColor = this.sharedAtmos.uDuskColor;
    cloned.uniforms.uDuskIntensity = this.sharedAtmos.uDuskIntensity;
    cloned.uniforms.uAmbLow = this.sharedAtmos.uAmbLow;
    cloned.uniforms.uAmbHigh = this.sharedAtmos.uAmbHigh;
    cloned.uniforms.uAmbIntensity = this.sharedAtmos.uAmbIntensity;
    cloned.uniforms.uRimScale = this.sharedAtmos.uRimScale;
    cloned.uniforms.uFogColor = this.sharedAtmos.uFogColor;
    cloned.uniforms.uFogDensity = this.sharedAtmos.uFogDensity;
    mesh.material = cloned;
    this.hoverUniforms.set(mesh, {
      uniform: cloned.uniforms.uHoverColor as { value: THREE.Color },
      strength: cloned.uniforms.uHoverStrength as { value: number },
    });
  }

  private setHoverMeshes(meshes: THREE.Mesh[], accentHex: string | null): void {
    for (const m of this.hoveredMeshes) {
      const hs = this.hoverUniforms.get(m);
      if (hs) hs.strength.value = 0.0;
    }
    this.hoveredMeshes = [];

    if (!accentHex || !meshes.length) return;
    for (const m of meshes) {
      const hs = this.hoverUniforms.get(m);
      if (hs) {
        hs.uniform.value.set(accentHex);
        hs.strength.value = 0.9;
        this.hoveredMeshes.push(m);
      }
    }
  }

  private computeSphericalFromOffset(offset: [number, number, number]): {
    azimuth: number;
    polar: number;
    distance: number;
  } {
    const vec = new THREE.Vector3(offset[0], offset[1], offset[2]);
    const sph = new THREE.Spherical().setFromVector3(vec);
    return {
      azimuth: sph.theta,
      polar: THREE.MathUtils.clamp(sph.phi, 0.44, 1.24),
      distance: sph.radius,
    };
  }

  private shortestAzimuth(from: number, to: number): number {
    let diff = to - from;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return from + diff;
  }

  /** Constrained cinematic orbit clamp: wide panoramic sweep including rear Bifrost Pier vistas! */
  private clampCinematicAzimuth(az: number): number {
    let rel = az - Math.PI;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const clamped = THREE.MathUtils.clamp(rel, -2.35, 2.35); // ±135° panoramic sweep around Acropolis & Rear Pier
    return this.shortestAzimuth(az, Math.PI + clamped);
  }

  private shiftLookTargetForDrawer(base: THREE.Vector3, camOffset: [number, number, number], shiftRight: number): THREE.Vector3 {
    if (window.innerWidth < 1024 || shiftRight === 0) return base.clone();
    this.forwardVec.set(-camOffset[0], 0, -camOffset[2]).normalize();
    this.rightVec.crossVectors(this.forwardVec, new THREE.Vector3(0, 1, 0)).normalize();
    return base.clone().addScaledVector(this.rightVec, shiftRight);
  }

  private tweenCameraTo(
    sph: { azimuth: number; polar: number; distance: number },
    look: THREE.Vector3,
    duration = 1.05,
    ease = 'power3.inOut'
  ): void {
    this.flyTween?.kill();
    this.lookTween?.kill();

    const targetAz = this.shortestAzimuth(this.currentSpherical.azimuth, sph.azimuth);
    const d = this.reducedMotion ? 0.01 : duration;

    this.flyTween = gsap.to(this.targetSpherical, {
      azimuth: targetAz,
      polar: sph.polar,
      distance: sph.distance,
      duration: d,
      ease,
    });
    this.lookTween = gsap.to(this.targetLookAt, {
      x: look.x,
      y: look.y,
      z: look.z,
      duration: d,
      ease,
    });
  }

  focusDistrict(id: DistrictId, withDrawer: boolean): void {
    const rt = this.districts.get(id);
    if (!rt) return;
    this.tourActive = false;
    this.drawerOpen = withDrawer;
    this.activePrecinct = rt.spec.isPrecinct && !withDrawer ? (id as 'activities' | 'team') : null;

    const sph = this.computeSphericalFromOffset(rt.spec.cameraOffset);
    sph.distance *= this.getMobileDistanceScale();
    const baseLook = new THREE.Vector3(rt.center.x, rt.center.y + rt.spec.lookAtYOffset, rt.center.z);
    const finalLook = withDrawer
      ? this.shiftLookTargetForDrawer(baseLook, rt.spec.cameraOffset, rt.spec.drawerShiftRight ?? 8.0)
      : baseLook;

    if (id !== 'contact') {
      this.fireOracleBeamTo(rt.center, rt.spec.accent);
    }
    this.tweenCameraTo(sph, finalLook, 1.05);
    this.updatePinVisibilityImmediate();
  }

  /** Animated shader sending glowing cyan-gold ley-line waves radiating outward from the central Oracle Altar! */
  private createLeyLineShaderMaterial(baseOpacity: number): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBaseOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uBaseOpacity;
        varying vec3 vWorldPos;
        void main() {
          float dist = length(vWorldPos.xz - vec2(0.0, 1.5));
          float wave = fract(dist * 0.018 - uTime * 0.24);
          float pulse = pow(smoothstep(0.65, 1.0, wave), 2.4);
          vec3 baseCol = vec3(0.42, 0.90, 1.0);
          vec3 pulseCol = vec3(1.0, 0.92, 0.68);
          vec3 col = mix(baseCol, pulseCol, pulse * 0.85);
          float alpha = clamp(uBaseOpacity * (0.78 + pulse * 0.95), 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  /** Fires a swift parabolic golden-cyan energy arc from the Oracle Crystal straight to a clicked landmark! */
  private fireOracleBeamTo(target: THREE.Vector3, accentHex: string): void {
    if (this.reducedMotion) return;
    const start = new THREE.Vector3(0, 7.2, 1.5);
    const mid = start.clone().lerp(target, 0.5);
    mid.y += Math.min(26, 9 + start.distanceTo(target) * 0.28);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, target);
    const geo = new THREE.TubeGeometry(curve, 24, 0.16, 6, false);
    const mat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    this.scene.add(mesh);
    this.oracleBeams.push({ mesh, mat, age: 0, maxAge: 0.85 });
  }

  /** 2.6s cinematic cloud-break opening glide lifting from Sky Harbor to reveal the entire Acropolis! */
  private playOpeningCloudBreak(): void {
    if (this.openingDone || this.reducedMotion || this.userInteracted || this.drawerOpen) return;
    this.openingDone = true;
    const targetSph = this.getDefaultSpherical();
    const targetLook = this.getDefaultLookAt();
    // Start slightly lower & closer near the Harbor cloud mist, then sweep up smoothly to the full panorama!
    this.currentSpherical = {
      azimuth: targetSph.azimuth - 0.14,
      polar: Math.min(1.20, targetSph.polar + 0.12),
      distance: targetSph.distance * (this.isPortrait() ? 0.82 : 0.72),
    };
    this.targetSpherical = { ...this.currentSpherical };
    this.currentLookAt.set(0, 2.5, -52);
    this.targetLookAt.copy(this.currentLookAt);
    this.applyOrbitCamera(true);
    this.tweenCameraTo(targetSph, targetLook, 2.5, 'power3.out');
  }

  focusSubTarget(subId: string): void {
    const rt = this.subTargets.get(subId);
    if (!rt) return;
    this.tourActive = false;
    this.drawerOpen = true;
    const sph = this.computeSphericalFromOffset(rt.spec.cameraOffset);
    sph.distance *= this.getMobileDistanceScale();
    const baseLook = new THREE.Vector3(rt.center.x, rt.center.y + 0.8, rt.center.z);
    const finalLook = this.shiftLookTargetForDrawer(baseLook, rt.spec.cameraOffset, 6.2);
    this.tweenCameraTo(sph, finalLook, 0.92);
    this.updatePinVisibilityImmediate();
  }

  resetAerialView(): void {
    this.tourActive = false;
    this.drawerOpen = false;
    this.activePrecinct = null;
    this.tweenCameraTo(this.getDefaultSpherical(), this.getDefaultLookAt(), 1.1);
    this.updatePinVisibilityImmediate();
  }

  private updatePinVisibilityImmediate(): void {
    const hideAll = this.drawerOpen || this.tourActive || this.showcaseMode || !this.glbLoaded;
    for (const [id, el] of this.pinElements) {
      el.style.pointerEvents = hideAll || this.activePrecinct !== null ? 'none' : 'auto';
      if (hideAll || this.activePrecinct !== null) {
        el.style.opacity = '0';
      } else {
        el.dataset.hovered = id === this.hoveredDistrictId ? 'true' : 'false';
      }
    }
    for (const [subId, el] of this.subPinElements) {
      const rt = this.subTargets.get(subId);
      const show = !hideAll && this.activePrecinct !== null && rt?.spec.parentDistrict === this.activePrecinct;
      el.style.pointerEvents = show ? 'auto' : 'none';
      if (!show) el.style.opacity = '0';
    }
    for (const { el } of this.slotPinElements.values()) {
      const show = !hideAll && this.activePrecinct === 'activities';
      el.style.pointerEvents = show ? 'auto' : 'none';
      if (!show) el.style.opacity = '0';
    }
  }

  private applyOrbitCamera(immediate = false): void {
    const damp = immediate ? 1 : this.warping ? 0.28 : 0.1;
    this.currentSpherical.azimuth += (this.targetSpherical.azimuth - this.currentSpherical.azimuth) * damp;
    this.currentSpherical.polar += (this.targetSpherical.polar - this.currentSpherical.polar) * damp;
    this.currentSpherical.distance += (this.targetSpherical.distance - this.currentSpherical.distance) * damp;
    this.currentLookAt.lerp(this.targetLookAt, damp);

    // Subtle micro mouse parallax when hovering idle (Awwwards cinematic life!)
    const useParallax = !this.reducedMotion && !this.isDragging && !this.drawerOpen && !this.tourActive && !this.warping;
    const pGoalX = useParallax ? this.parallaxTarget.x : 0;
    const pGoalY = useParallax ? this.parallaxTarget.y : 0;
    this.parallaxCurrent.x += (pGoalX - this.parallaxCurrent.x) * 0.05;
    this.parallaxCurrent.y += (pGoalY - this.parallaxCurrent.y) * 0.05;

    const sph = new THREE.Spherical(
      this.currentSpherical.distance,
      THREE.MathUtils.clamp(this.currentSpherical.polar + this.parallaxCurrent.y * 0.032, 0.42, this.warping ? 1.62 : 1.28),
      this.currentSpherical.azimuth + this.parallaxCurrent.x * 0.042
    );
    const offset = new THREE.Vector3().setFromSpherical(sph);
    this.camera.position.copy(this.currentLookAt).add(offset);
    this.camera.lookAt(this.currentLookAt);
  }

  private projectPin(anchor: THREE.Vector3, el: HTMLElement, visible: boolean): void {
    if (!visible) {
      el.style.opacity = '0';
      return;
    }
    this.projVec.copy(anchor).project(this.camera);
    const inFront = this.projVec.z >= -1 && this.projVec.z <= 1;
    if (!inFront) {
      el.style.opacity = '0';
      return;
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    let x = (this.projVec.x * 0.5 + 0.5) * w;
    let y = (-this.projVec.y * 0.5 + 0.5) * h;
    const margin = 48;
    const inBounds = x > -margin && x < w + margin && y > -margin && y < h + margin;
    // On mobile portrait screens, softly clamp pins inside safe margins so ZERO labels clip off the phone edges!
    if (w < 640 && inBounds) {
      x = THREE.MathUtils.clamp(x, 54, w - 54);
      y = THREE.MathUtils.clamp(y, 92, h - 102);
    }
    el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -100%)`;
    el.style.opacity = inBounds ? '1' : '0';
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.animate);

    const now = performance.now();
    const elapsed = (now - this.startTimeMs) * 0.001;
    const dt = Math.min((now - this.lastFrameMs) * 0.001, 0.05);
    this.lastFrameMs = now;

    if (!this.reducedMotion) {
      for (const cl of this.cloudLayers) cl.mat.uniforms.uTime.value = elapsed;
      for (const m of this.waterfallMaterials) m.uniforms.uTime.value = elapsed;
      for (const m of this.waterMaterials) m.uniforms.uTime.value = elapsed;
      if (this.portalApertureMat) this.portalApertureMat.uniforms.uTime.value = elapsed;

      if (this.mistParticles) {
        const { positions, meta, points } = this.mistParticles;
        for (let i = 0; i < meta.length; i++) {
          const p = meta[i];
          const t = (elapsed * p.speed + p.phase) % 1;
          positions[i * 3] = p.bx + Math.sin(elapsed * 0.35 + p.phase * 6.28) * 1.1;
          positions[i * 3 + 1] = p.baseY + t * p.rise;
          positions[i * 3 + 2] = p.bz + Math.cos(elapsed * 0.28 + p.phase * 6.28) * 1.0;
        }
        (points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      if (this.skyLanterns) {
        const { positions, meta, points } = this.skyLanterns;
        for (let i = 0; i < meta.length; i++) {
          const l = meta[i];
          const t = (elapsed * l.speed + l.phase) % 1;
          positions[i * 3] = l.bx + Math.sin(elapsed * 0.42 + l.phase * 6.28) * l.sway;
          positions[i * 3 + 1] = l.baseY + t * l.rise;
          positions[i * 3 + 2] = l.bz + Math.cos(elapsed * 0.31 + l.phase * 6.28) * (l.sway * 0.7);
        }
        (points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      if (this.aetherMotes) {
        const { positions, meta, points } = this.aetherMotes;
        for (let i = 0; i < meta.length; i++) {
          const m = meta[i];
          const a = elapsed * m.speed + m.phase;
          positions[i * 3] = m.cx + Math.cos(a) * m.rx;
          positions[i * 3 + 1] = m.cy + Math.sin(a * 1.7) * 2.2;
          positions[i * 3 + 2] = m.cz + Math.sin(a) * m.rz;
        }
        (points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }

      if (this.oracleRing) {
        this.oracleRing.rotation.y = elapsed * 0.14;
        (this.oracleRing.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(elapsed * 1.4) * 0.1;
      }

      for (const a of this.animAstrolabes) {
        a.obj.rotation.x += dt * a.speedX;
        a.obj.rotation.y += dt * a.speedY;
        a.obj.rotation.z += dt * a.speedZ;
      }

      for (const c of this.animOracleCore) {
        c.obj.rotation.y = -elapsed * 0.45;
        c.obj.position.y = c.baseY + Math.sin(elapsed * 1.55) * 0.24;
      }

      for (const s of this.animShards) {
        s.obj.position.y = s.baseY + Math.sin(elapsed * 0.72 + s.phase) * s.amp;
      }

      if (this.dustPoints) {
        this.dustPoints.rotation.y += dt * 0.008;
      }
      for (const sm of this.leyLineShaderMats) {
        sm.mat.uniforms.uTime.value = elapsed;
      }
    }

    for (let i = this.oracleBeams.length - 1; i >= 0; i--) {
      const b = this.oracleBeams[i];
      b.age += dt;
      const t = b.age / b.maxAge;
      if (t >= 1) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.oracleBeams.splice(i, 1);
      } else {
        b.mat.opacity = Math.sin(t * Math.PI) * 0.9;
      }
    }

    this.skyShipFleet.update(elapsed, dt, this.reducedMotion);
    this.sovereignFleet.update(elapsed, dt, this.reducedMotion);
    this.skyBastion.update(elapsed, dt, this.reducedMotion);
    this.pajajaranTerrain.update(elapsed, dt, this.reducedMotion);
    this.skyTrams.update(elapsed, this.reducedMotion);
    this.astrolabeClock.update(elapsed, dt, this.reducedMotion);
    this.theatre.update(elapsed, dt, this.reducedMotion);

    this.applyOrbitCamera(false);
    this.renderer.render(this.scene, this.camera);

    const wAny = window as unknown as Record<string, unknown>;
    wAny.__CITADEL_STATS__ = {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
    };

    const showMainPins =
      this.glbLoaded && !this.drawerOpen && !this.tourActive && !this.showcaseMode && this.activePrecinct === null;
    for (const [id, el] of this.pinElements) {
      const rt = this.districts.get(id);
      if (rt) this.projectPin(rt.pinAnchor, el, showMainPins);
    }

    const showSubPins =
      this.glbLoaded && !this.drawerOpen && !this.tourActive && !this.showcaseMode && this.activePrecinct !== null;
    for (const [subId, el] of this.subPinElements) {
      const rt = this.subTargets.get(subId);
      if (rt) {
        this.projectPin(rt.pinAnchor, el, showSubPins && rt.spec.parentDistrict === this.activePrecinct);
      }
    }

    const showSlotPins = showSubPins && this.activePrecinct === 'activities';
    for (const { el, anchor } of this.slotPinElements.values()) {
      this.projectPin(anchor, el, showSlotPins);
    }
  };

  private markInteracted(): void {
    if (!this.userInteracted) {
      this.userInteracted = true;
      this.callbacks.onFirstInteract?.();
    }
  }

  private pickTarget(clientX: number, clientY: number): MeshMeta | null {
    if (!this.glbLoaded || this.drawerOpen || this.tourActive || !this.hitMeshes.length) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (!hits.length) return null;
    return this.meshMeta.get(hits[0].object as THREE.Mesh) ?? null;
  }

  private pickShip(clientX: number, clientY: number): SkyShipHandle | null {
    if (!this.glbLoaded || this.drawerOpen || this.tourActive || !this.skyShipFleet.hitMeshes.length) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.skyShipFleet.hitMeshes, false);
    if (!hits.length) return null;
    return this.skyShipFleet.meshToShip.get(hits[0].object as THREE.Mesh) ?? null;
  }

  private bindEvents(): void {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const aspect = w / Math.max(h, 1);
      this.camera.aspect = aspect;
      this.camera.fov = this.computeResponsiveFov(aspect);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
      if (!this.drawerOpen && !this.tourActive && !this.activePrecinct && !this.userInteracted) {
        const dSph = this.getDefaultSpherical();
        const dLook = this.getDefaultLookAt();
        this.targetSpherical = { ...dSph };
        this.targetLookAt.copy(dLook);
      }
    };

    const getPinchDistance = (): number => {
      const pts = Array.from(this.activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (this.drawerOpen) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.flyTween?.kill();
      this.lookTween?.kill();

      if (this.activePointers.size === 2) {
        this.lastPinchDist = getPinchDistance();
        this.dragMoved = true;
        this.markInteracted();
        return;
      }

      this.isDragging = true;
      this.dragMoved = false;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.canvas.style.cursor = 'grabbing';
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture issues on synthetic pointers
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      this.parallaxTarget.x = (e.clientX / w - 0.5) * 2;
      this.parallaxTarget.y = (e.clientY / h - 0.5) * 2;

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.drawerOpen) return;

      // Natural two-finger pinch-to-zoom on touchscreens!
      if (this.activePointers.size >= 2) {
        const dist = getPinchDistance();
        if (this.lastPinchDist > 8 && dist > 8) {
          const delta = this.lastPinchDist - dist;
          const nextDist = this.targetSpherical.distance + delta * 0.65;
          this.targetSpherical.distance = THREE.MathUtils.clamp(nextDist, 34, this.isPortrait() ? 320 : 210);
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.lastPointer = { x: e.clientX, y: e.clientY };
        if (Math.hypot(e.clientX - this.dragStart.x, e.clientY - this.dragStart.y) > 4) {
          this.dragMoved = true;
          this.markInteracted();
        }
        const orbitSens = this.isPortrait() ? 0.0068 : 0.0052;
        const nextAz = this.targetSpherical.azimuth - dx * orbitSens;
        this.targetSpherical.azimuth = this.clampCinematicAzimuth(nextAz);
        this.targetSpherical.polar = THREE.MathUtils.clamp(
          this.targetSpherical.polar - dy * 0.0044,
          0.50,
          1.24
        );
        return;
      }

      const ship = this.pickShip(e.clientX, e.clientY);
      if (ship) {
        this.canvas.style.cursor = 'pointer';
        if (this.hoveredMeshes.length) this.setHoverMeshes([], null);
        if (this.hoveredDistrictId !== null) {
          this.hoveredDistrictId = null;
          this.callbacks.onHoverDistrict(null);
        }
        this.hoveredShip = ship;
        this.skyShipFleet.setHovered(ship);
        this.callbacks.onHoverShip?.(ship.tool, e.clientX, e.clientY);
        return;
      } else if (this.hoveredShip) {
        this.hoveredShip = null;
        this.skyShipFleet.setHovered(null);
        this.callbacks.onHoverShip?.(null, e.clientX, e.clientY);
      }

      const meta = this.pickTarget(e.clientX, e.clientY);
      if (meta) {
        this.canvas.style.cursor = 'pointer';
        if (this.activePrecinct !== null && meta.subId && meta.districtId === this.activePrecinct) {
          const subRt = this.subTargets.get(meta.subId);
          if (subRt) this.setHoverMeshes(subRt.meshes, subRt.spec.accent);
        } else {
          const dRt = this.districts.get(meta.districtId);
          if (dRt) this.setHoverMeshes(dRt.meshes, dRt.spec.accent);
        }
        if (this.hoveredDistrictId !== meta.districtId) {
          this.hoveredDistrictId = meta.districtId;
          this.callbacks.onHoverDistrict(meta.districtId);
        }
      } else {
        this.canvas.style.cursor = 'grab';
        if (this.hoveredMeshes.length) this.setHoverMeshes([], null);
        if (this.hoveredDistrictId !== null) {
          this.hoveredDistrictId = null;
          this.callbacks.onHoverDistrict(null);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.lastPinchDist = 0;
      }
      if (!this.isDragging) return;
      this.isDragging = this.activePointers.size > 0;
      this.canvas.style.cursor = 'grab';
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release errors
      }
      if (!this.dragMoved && this.activePointers.size === 0) {
        const ship = this.pickShip(e.clientX, e.clientY);
        if (ship) {
          this.markInteracted();
          this.callbacks.onHoverShip?.(null, e.clientX, e.clientY);
          this.callbacks.onSelectDistrict('harbor');
          return;
        }
        const meta = this.pickTarget(e.clientX, e.clientY);
        if (meta) {
          this.markInteracted();
          if (this.activePrecinct !== null && meta.subId && meta.districtId === this.activePrecinct) {
            const subRt = this.subTargets.get(meta.subId);
            if (subRt) this.callbacks.onSelectSubTarget(subRt.spec);
          } else {
            this.callbacks.onSelectDistrict(meta.districtId);
          }
          return;
        }
        // Double-tap empty sky on mobile resets cleanly back to full aerial view!
        const nowMs = performance.now();
        if (nowMs - this.lastTapTimeMs < 320) {
          this.resetAerialView();
        }
        this.lastTapTimeMs = nowMs;
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      this.lastPinchDist = 0;
      this.isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (this.drawerOpen) return;
      e.preventDefault();
      this.markInteracted();
      this.flyTween?.kill();
      this.lookTween?.kill();
      const nextDist = this.targetSpherical.distance + e.deltaY * 0.045;
      this.targetSpherical.distance = THREE.MathUtils.clamp(nextDist, 34, this.isPortrait() ? 320 : 210);
    };

    window.addEventListener('resize', onResize);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    this.canvas.addEventListener('wheel', onWheel, { passive: false });

    this.cleanups.push(() => {
      window.removeEventListener('resize', onResize);
      this.canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      this.canvas.removeEventListener('wheel', onWheel);
    });
  }

  dispose(): void {
    this.disposed = true;
    this.clearWarpTimers();
    this.portalChargeTween?.kill();
    window.cancelAnimationFrame(this.rafId);
    this.flyTween?.kill();
    this.lookTween?.kill();
    this.cloudNoiseTex.dispose();
    this.spriteTex.dispose();
    this.skyShipFleet.dispose();
    this.sovereignFleet.dispose();
    this.skyBastion.dispose();
    this.pajajaranTerrain.dispose();
    this.skyTrams.dispose();
    this.astrolabeClock.dispose();
    this.theatre.dispose();
    for (const sm of this.leyLineShaderMats) sm.mat.dispose();
    for (const b of this.oracleBeams) {
      b.mesh.geometry.dispose();
      b.mat.dispose();
    }
    for (const off of this.cleanups) off();
    this.renderer.dispose();
  }
}
