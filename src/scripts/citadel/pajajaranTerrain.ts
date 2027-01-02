import * as THREE from 'three';
import type { SharedAtmosUniforms, TimeMood } from './CitadelScene';

// Deterministic fast 2D value-noise & FBM for authentic Sundanese terrain & volcanic ridges
function hash2(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2(x: number, z: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

/** Meandering ancient river centerline X(z) inspired by Sungai Cimanuk / Cilutung across Majalengka plains */
function riverCenterX(z: number): number {
  return -28 + Math.sin(z * 0.012 + 0.6) * 78 + Math.cos(z * 0.006 - 0.9) * 44;
}

/**
 * Evaluates exact world elevation & terrain metadata for Majalengka (Pajajaran Era) high altitude (~8,000-10,000ft below!):
 * - Lower baseY (-165) & broader horizon make smooth canopy textures & distant Ciremai feel 100% natural!
 * - Mount Ciremai stratovolcano rising on the East flank (+215, +30) up to y ≈ -72 far beneath the clouds
 */
function samplePajajaranHeight(x: number, z: number): {
  y: number;
  riverMask: number;
  volcanoMask: number;
} {
  const baseY = -165.0;

  // 1) Broad Majalengka valley & rolling Sundanese forest hills
  const nBroad = fbm2(x * 0.0042 + 4.1, z * 0.0042 - 2.3, 4);
  const nDetail = fbm2(x * 0.015 - 7.4, z * 0.015 + 5.2, 3);
  let h = nBroad * 20.0 + nDetail * 5.8;

  // 2) Secondary western foothills ridge (-235, +45) framing the wide valley
  const dwx = x + 235;
  const dwz = z - 45;
  const dWest = Math.hypot(dwx, dwz * 0.78);
  const westRidge = Math.max(0, 1 - dWest / 220);
  h += Math.pow(westRidge, 1.85) * 44.0 * (0.78 + 0.44 * nDetail);

  // 3) Distant southern highland range (Priangan foothills)
  const southFactor = THREE.MathUtils.smoothstep(z, 120, 400);
  h += southFactor * (18.0 + nBroad * 22.0);

  // 4) GUNUNG CIREMAI — Majestic East-Majalengka Stratovolcano (+215, +30) seen from high altitude!
  const cx = x - 215;
  const cz = z - 30;
  const dCir = Math.hypot(cx, cz);
  const angCir = Math.atan2(cz, cx);
  const ridgeNoise =
    0.5 +
    0.3 * Math.sin(angCir * 9.0 + nBroad * 2.2) +
    0.2 * Math.cos(angCir * 17.0 - dCir * 0.032);
  const cirProfile = Math.exp(-Math.pow(dCir / 118.0, 1.62));
  let cirHeight = cirProfile * (88.0 + ridgeNoise * 12.0);
  const caldera = Math.exp(-Math.pow(dCir / 11.5, 2.2)) * 6.0;
  cirHeight = Math.max(0, cirHeight - caldera);
  h += cirHeight;

  const volcanoMask = THREE.MathUtils.clamp(cirProfile * 1.45, 0, 1);

  // 5) Slender Winding Ancient River Valley (Cimanuk / Cilutung) — thinner from high altitude!
  const rx = riverCenterX(z);
  const distRiver = Math.abs(x - rx);
  const riverWidth = 8.2 + Math.sin(z * 0.025) * 2.0;
  const riverAllowed = 1.0 - THREE.MathUtils.smoothstep(volcanoMask, 0.12, 0.35);
  const riverMask = (1.0 - THREE.MathUtils.smoothstep(distRiver, riverWidth * 0.45, riverWidth)) * riverAllowed;
  const valleyFlatten = (1.0 - THREE.MathUtils.smoothstep(distRiver, riverWidth, riverWidth * 4.5)) * riverAllowed;

  h = THREE.MathUtils.lerp(h, 3.0, valleyFlatten * 0.78);
  h -= riverMask * 2.2;

  return { y: baseY + h, riverMask, volcanoMask };
}

/**
 * Pajajaran-Era Majalengka Landscape ~3,000ft Beneath the Floating Acropolis:
 * - Single high-craft 3D procedural terrain mesh (1 draw call!) featuring Mount Ciremai,
 *   lush tropical rainforest canopy, rolling Sundanese hills, and a meandering sunlit/moonlit river
 * - Subtle tiny warm hearth-fires of ancient Pajajaran riverside settlements glowing softly at Dusk & Night
 * - Full aerial-perspective fog + circular horizon fade synced live with Dawn/Day/Dusk/Night!
 */
export class PajajaranTerrainBelow {
  readonly root = new THREE.Group();

  private terrainMat: THREE.ShaderMaterial;
  private villageMat: THREE.PointsMaterial;
  private nightFactorTarget = 0.0;
  private nightFactorCurrent = 0.0;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(sharedAtmos: SharedAtmosUniforms, spriteTex: THREE.CanvasTexture, initialMood: TimeMood) {
    // 1) Build 128x128 3D terrain mesh spanning 1140 x 1140 world units high above Majalengka!
    const size = 1140;
    const segs = 128;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI * 0.5);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const count = pos.count;
    // Custom vertex attribute packing: x = riverMask, y = volcanoMask, z = normalized elevation (0..1)
    const metaArr = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const s = samplePajajaranHeight(vx, vz);
      pos.setY(i, s.y);
      metaArr[i * 3 + 0] = s.riverMask;
      metaArr[i * 3 + 1] = s.volcanoMask;
      metaArr[i * 3 + 2] = THREE.MathUtils.clamp((s.y + 165.0) / 92.0, 0, 1);
    }

    geo.setAttribute('aMeta', new THREE.BufferAttribute(metaArr, 3));
    geo.computeVertexNormals();
    this.disposables.push(geo);

    // 2) Atmospheric 3,000ft Aerial-View Rainforest & Mount Ciremai Shader!
    this.terrainMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uKeyDir: sharedAtmos.uKeyDir,
        uKeyColor: sharedAtmos.uKeyColor,
        uKeyIntensity: sharedAtmos.uKeyIntensity,
        uAmbLow: sharedAtmos.uAmbLow,
        uAmbHigh: sharedAtmos.uAmbHigh,
        uAmbIntensity: sharedAtmos.uAmbIntensity,
        uFogColor: sharedAtmos.uFogColor,
        uFogDensity: sharedAtmos.uFogDensity,
        uTime: { value: 0 },
        uNightFactor: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aMeta;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec3 vMeta;
        void main() {
          vMeta = aMeta;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uKeyDir;
        uniform vec3 uKeyColor;
        uniform float uKeyIntensity;
        uniform vec3 uAmbLow;
        uniform vec3 uAmbHigh;
        uniform float uAmbIntensity;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uTime;
        uniform float uNightFactor;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        varying vec3 vMeta;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          // Circular smooth horizon fade so the terrain melts seamlessly into the sky abyss (ZERO square edges!)
          float radialDist = length(vWorldPos.xz);
          float edgeFade = 1.0 - smoothstep(340.0, 540.0, radialDist);
          if (edgeFade < 0.01) discard;

          vec3 n = normalize(vWorldNormal);
          vec3 l = normalize(uKeyDir);
          vec3 v = normalize(cameraPosition - vWorldPos);

          float riverMask = vMeta.x;
          float volcanoMask = vMeta.y;
          float elev = vMeta.z;

          // Finer high-altitude tropical rainforest canopy grain (natural soft aerial look!)
          float canopy1 = vNoise(vWorldPos.xz * 0.095);
          float canopy2 = vNoise(vWorldPos.xz * 0.28 + 11.4);
          float canopy = canopy1 * 0.62 + canopy2 * 0.38;

          // Authentic Sundanese / Majalengka Pajajaran palette:
          // Deep lowland rainforest -> sunlit mossy ridges -> volcanic dark cloud-forest -> rocky Ciremai peak
          vec3 jungleDark  = vec3(0.045, 0.135, 0.088);
          vec3 jungleMid   = vec3(0.088, 0.225, 0.125);
          vec3 mossSun     = vec3(0.145, 0.275, 0.140);
          vec3 basaltPeak  = vec3(0.125, 0.140, 0.165);
          vec3 craterAsh   = vec3(0.240, 0.245, 0.255);

          vec3 landCol = mix(jungleDark, jungleMid, canopy);
          landCol = mix(landCol, mossSun, smoothstep(0.55, 0.88, canopy) * 0.55 * (1.0 - volcanoMask * 0.6));

          // Steep upper volcanic slopes & rocky caldera rim of Gunung Ciremai
          float steep = 1.0 - clamp(n.y, 0.0, 1.0);
          float rockMask = smoothstep(0.46, 0.82, elev) * volcanoMask + smoothstep(0.32, 0.58, steep) * volcanoMask * 0.7;
          landCol = mix(landCol, basaltPeak, clamp(rockMask, 0.0, 0.88));
          landCol = mix(landCol, craterAsh, smoothstep(0.84, 0.98, elev) * volcanoMask * 0.55);

          // Winding ancient river surface with soft sky reflection & sunlit/moonlit shimmer
          vec3 riverBase = mix(vec3(0.06, 0.19, 0.26), uAmbHigh * 0.42, 0.45);
          vec3 halfV = normalize(l + v);
          float riverSpec = pow(max(dot(vec3(0.0, 1.0, 0.0), halfV), 0.0), 28.0);
          float ripple = 0.75 + 0.25 * sin(vWorldPos.z * 0.32 + uTime * 0.8 + canopy1 * 6.0);
          vec3 riverCol = riverBase + uKeyColor * (riverSpec * 0.85 * ripple);

          vec3 albedo = mix(landCol, riverCol, smoothstep(0.25, 0.72, riverMask));

          // Soft directional terrain shading (gentle relief so mountains & ridges read clearly from 3,000ft!)
          float ndl = max(dot(n, l), 0.0);
          float hemi = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 amb = mix(uAmbLow, uAmbHigh, hemi) * (uAmbIntensity * 0.92);
          vec3 lit = albedo * (amb + uKeyColor * (ndl * uKeyIntensity * 1.15));

          // Low valley mist pooling gently in deep lowlands & around Mount Ciremai's upper flanks
          float valleyMist = (1.0 - smoothstep(0.02, 0.26, elev)) * 0.24;
          float ciremaiHalo = smoothstep(0.55, 0.96, elev) * volcanoMask * 0.22;
          lit = mix(lit, uFogColor * 1.06, clamp(valleyMist + ciremaiHalo, 0.0, 0.42));

          // High-altitude atmospheric scattering veil (softer distant look -> completely natural without micro-tree detail!)
          float dist = length(cameraPosition - vWorldPos);
          float fogAmt = 1.0 - exp(-pow(dist * uFogDensity * 0.56, 1.65));
          float aerialVeil = clamp(0.36 + fogAmt * 0.48, 0.36, 0.82);
          vec3 finalCol = mix(lit, uFogColor, aerialVeil);

          // Slightly darker deep-night grounding so distant hearth-fires stand out subtly at night
          finalCol *= mix(1.0, 0.78, uNightFactor);

          gl_FragColor = vec4(finalCol, edgeFade);
        }
      `,
    });
    this.disposables.push(this.terrainMat);

    const terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    terrainMesh.renderOrder = -3; // Render cleanly BEFORE drifting cloud sea layers!
    terrainMesh.frustumCulled = false;
    this.root.add(terrainMesh);

    // 3) Subtle Ancient Pajajaran Riverside Settlement Hearth-Fires (tiny warm embers visible only at Dawn/Dusk/Night!)
    this.villageMat = this.buildAncientVillageFires(spriteTex);
    this.setMood(initialMood);
  }

  private buildAncientVillageFires(spriteTex: THREE.CanvasTexture): THREE.PointsMaterial {
    // 5 organic riverside & foothill ancient settlements scattered naturally across Majalengka plains
    const clusters: Array<{ cx: number; cz: number; spread: number; count: number }> = [
      { cx: riverCenterX(-145) + 22, cz: -145, spread: 30, count: 22 },
      { cx: riverCenterX(-40) - 24, cz: -40, spread: 28, count: 20 },
      { cx: riverCenterX(65) + 26, cz: 65, spread: 32, count: 24 },
      { cx: -145, cz: -70, spread: 32, count: 18 },
      { cx: 95, cz: -95, spread: 30, count: 18 },
    ];

    const pts: number[] = [];
    const cols: number[] = [];
    let seed = 4099;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (const cl of clusters) {
      for (let i = 0; i < cl.count; i++) {
        const ang = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 0.7) * cl.spread;
        const px = cl.cx + Math.cos(ang) * r;
        const pz = cl.cz + Math.sin(ang) * r;
        const s = samplePajajaranHeight(px, pz);
        // Never place village torches inside the river or high up on Mount Ciremai's volcano slopes!
        if (s.riverMask > 0.25 || s.volcanoMask > 0.22) continue;

        pts.push(px, s.y + 1.1, pz);
        const warm = rand();
        const c = new THREE.Color().setHSL(0.08 + warm * 0.04, 0.92, 0.62 + warm * 0.16);
        cols.push(c.r, c.g, c.b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));

    const mat = new THREE.PointsMaterial({
      size: 3.4,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.disposables.push(geo, mat);

    const points = new THREE.Points(geo, mat);
    points.renderOrder = -2; // Above terrain, below clouds so drifting clouds subtly veil village fires!
    this.root.add(points);
    return mat;
  }

  setMood(mood: TimeMood): void {
    this.nightFactorTarget = mood === 'night' ? 1.0 : mood === 'dusk' ? 0.62 : mood === 'dawn' ? 0.45 : 0.0;
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    this.nightFactorCurrent += (this.nightFactorTarget - this.nightFactorCurrent) * Math.min(dt * 1.8, 1);
    this.terrainMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
    this.terrainMat.uniforms.uNightFactor.value = this.nightFactorCurrent;

    // Tiny hearth-fires twinkle softly from 3,000ft below during Dawn, Dusk & Night (invisible in bright Day!)
    const twinkle = reducedMotion ? 1.0 : 0.88 + 0.12 * Math.sin(elapsed * 2.1);
    this.villageMat.opacity = this.nightFactorCurrent * 0.72 * twinkle;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
