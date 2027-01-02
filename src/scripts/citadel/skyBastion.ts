import * as THREE from 'three';
import type { SharedAtmosUniforms, TimeMood } from './CitadelScene';

interface PatrolSkiff {
  group: THREE.Group;
  orbitRx: number;
  orbitRz: number;
  baseY: number;
  speed: number;
  phase: number;
  bobAmp: number;
  rotor: THREE.Object3D;
}

interface SearchlightHandle {
  pivot: THREE.Group;
  mat: THREE.ShaderMaterial;
  baseYaw: number;
  sweepAmp: number;
  sweepSpeed: number;
  phase: number;
}

interface TurretHandle {
  yawPivot: THREE.Group;
  baseYaw: number;
  sweepAmp: number;
  sweepSpeed: number;
  phase: number;
  coreGem: THREE.Object3D;
}

interface BastionMats {
  basalt: THREE.ShaderMaterial;
  andesite: THREE.ShaderMaterial;
  marble: THREE.ShaderMaterial;
  roofSlate: THREE.ShaderMaterial;
  roofTeal: THREE.ShaderMaterial;
  brass: THREE.ShaderMaterial;
  darkVault: THREE.MeshBasicMaterial;
  warmGlow: THREE.MeshBasicMaterial;
  cyanGlow: THREE.MeshBasicMaterial;
  pearlGlow: THREE.MeshBasicMaterial;
}

// Arch_Peak_SW summit plateau in Three.js Y-up coords (rx = 24, rz = 19, topY = 24.0, depth = 56.0)
const BASTION_CENTER = new THREE.Vector3(-78.0, 24.0, 118.0);

/** Atmospheric architectural material matching the exact Acropolis GLB lighting & distance fog! */
function createBastionAtmosMat(
  shared: SharedAtmosUniforms,
  opts: {
    color: string;
    rim: string;
    rimStrength?: number;
    emissive?: string;
    emissiveStrength?: number;
  }
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uKeyDir: shared.uKeyDir,
      uKeyColor: shared.uKeyColor,
      uKeyIntensity: shared.uKeyIntensity,
      uAmbLow: shared.uAmbLow,
      uAmbHigh: shared.uAmbHigh,
      uAmbIntensity: shared.uAmbIntensity,
      uRimScale: shared.uRimScale,
      uFogColor: shared.uFogColor,
      uFogDensity: shared.uFogDensity,
      uColor: { value: new THREE.Color(opts.color) },
      uRim: { value: new THREE.Color(opts.rim) },
      uRimStrength: { value: opts.rimStrength ?? 0.44 },
      uEmissive: { value: new THREE.Color(opts.emissive ?? '#000000') },
      uEmissiveStrength: { value: opts.emissiveStrength ?? 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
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
      uniform float uRimScale;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uColor;
      uniform vec3 uRim;
      uniform float uRimStrength;
      uniform vec3 uEmissive;
      uniform float uEmissiveStrength;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 v = normalize(cameraPosition - vWorldPos);

        float ndl = max(dot(n, normalize(uKeyDir)), 0.0);
        float hemi = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 amb = mix(uAmbLow, uAmbHigh, hemi) * uAmbIntensity;
        vec3 lit = uColor * (amb + uKeyColor * (ndl * uKeyIntensity * 1.1));

        float fres = pow(1.0 - max(dot(n, v), 0.0), 2.5);
        lit += uRim * (fres * uRimStrength * max(uRimScale, 0.5));
        lit += uEmissive * uEmissiveStrength;

        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity * 0.72, 2.0));
        vec3 col = mix(lit, uFogColor, clamp(fogAmt * (1.0 - uEmissiveStrength * 0.35), 0.0, 0.76));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** Soft volumetric additive searchlight cone sweeping through mist at Dusk/Night! */
function createSearchlightMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.24 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        float lenFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
        float edgeSoft = pow(abs(dot(normalize(vWorldNormal), normalize(vViewDir))), 1.35);
        float alpha = lenFade * edgeSoft * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/** Analytical fallback cliff radius matching add_sculpted_cliff_island (rx=24, rz=19, depth=56) */
function fallbackCliffRadius(angle: number, yLocal: number): number {
  const depthFrac = THREE.MathUtils.clamp(-yLocal / 56.0, 0, 1);
  let rScale = 1.0;
  if (depthFrac <= 0.10) rScale = THREE.MathUtils.lerp(1.0, 1.05, depthFrac / 0.10);
  else if (depthFrac <= 0.28) rScale = THREE.MathUtils.lerp(1.05, 0.94, (depthFrac - 0.10) / 0.18);
  else if (depthFrac <= 0.52) rScale = THREE.MathUtils.lerp(0.94, 0.76, (depthFrac - 0.28) / 0.24);
  else rScale = THREE.MathUtils.lerp(0.76, 0.46, Math.min(1, (depthFrac - 0.52) / 0.26));

  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const baseR = (24.0 * 19.0) / Math.hypot(19.0 * ca, 24.0 * sa);
  return baseR * rScale;
}

/**
 * Full Carved Cliff-Fortress ("Pulau Benteng Cakrawala") built directly INTO Arch_Peak_SW (-78, 24, 118):
 * - Raycasts directly onto the live Arch_Peak_SW GLB rock surface at every elevation & angle!
 * - Zero floating parts, zero summit overhangs:
 *   • 8 continuous vertical cliff-buttress ribs embedded deep into the rock slope (+0.4 -> -26m)
 *   • 5 recessed upper-cliff guard bunkers with dark hollowed vaults, warm windows & heavy sloped under-corbels
 *   • 3 mid-cliff carved arcane cannon casemates with braced firing decks & rotating crystal turrets
 *   • 1 lower-mid cliff carved patrol hangar tunnel with sloped under-wedge & 3 orbiting Guardian Patrol Skiffs
 *   • Inset summit parapet & twin searchlight watch-bastions sitting 100% INSIDE the verified plateau rim!
 */
export class SkyBastionFortress {
  readonly root = new THREE.Group();

  private mats: BastionMats;
  private built = false;
  private turrets: TurretHandle[] = [];
  private searchlights: SearchlightHandle[] = [];
  private wardRings: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  private skiffs: PatrolSkiff[] = [];
  private beamOpacityTarget = 0.24;
  private beamOpacityCurrent = 0.24;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(sharedAtmos: SharedAtmosUniforms, initialMood: TimeMood) {
    this.root.position.copy(BASTION_CENTER);

    this.mats = {
      basalt: createBastionAtmosMat(sharedAtmos, { color: '#243045', rim: '#88bcf2', rimStrength: 0.44 }),
      andesite: createBastionAtmosMat(sharedAtmos, { color: '#3f4b61', rim: '#a4cbff', rimStrength: 0.38 }),
      marble: createBastionAtmosMat(sharedAtmos, { color: '#d8d2c6', rim: '#fff4de', rimStrength: 0.34 }),
      roofSlate: createBastionAtmosMat(sharedAtmos, { color: '#223752', rim: '#82d0ff', rimStrength: 0.56 }),
      roofTeal: createBastionAtmosMat(sharedAtmos, { color: '#225968', rim: '#78f2e8', rimStrength: 0.58 }),
      brass: createBastionAtmosMat(sharedAtmos, {
        color: '#dfaf52',
        rim: '#ffe9b2',
        rimStrength: 0.62,
        emissive: '#6e4e18',
        emissiveStrength: 0.24,
      }),
      darkVault: new THREE.MeshBasicMaterial({ color: '#090e18' }),
      warmGlow: new THREE.MeshBasicMaterial({ color: '#ffcf74' }),
      cyanGlow: new THREE.MeshBasicMaterial({ color: '#6ef0ff' }),
      pearlGlow: new THREE.MeshBasicMaterial({ color: '#e6fbff' }),
    };

    Object.values(this.mats).forEach((m) => this.disposables.push(m));
    this.setMood(initialMood);
  }

  /**
   * Called right after GLB loads: raycasts directly against the real Arch_Peak_SW cliff mesh
   * so EVERY carved bunker, buttress, casemate, hangar & inset summit wall fits the rock with ZERO gaps or floating pieces!
   */
  buildOnCliff(cliffObj: THREE.Object3D | null): void {
    if (this.built) return;
    this.built = true;

    const cliffMeshes: THREE.Mesh[] = [];
    if (cliffObj) {
      cliffObj.updateMatrixWorld(true);
      cliffObj.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) cliffMeshes.push(o as THREE.Mesh);
      });
    }

    const raycaster = new THREE.Raycaster();
    const origin = new THREE.Vector3();
    const dir = new THREE.Vector3();

    /** Exact radial distance from BASTION_CENTER axis to the real rock wall at (angle, yLocal)! */
    const sampleCliffRadius = (angle: number, yLocal: number): number => {
      if (cliffMeshes.length > 0) {
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        origin.set(BASTION_CENTER.x + ca * 48, BASTION_CENTER.y + yLocal, BASTION_CENTER.z + sa * 48);
        dir.set(-ca, 0, -sa);
        raycaster.set(origin, dir);
        const hits = raycaster.intersectObjects(cliffMeshes, false);
        if (hits.length > 0) {
          const hp = hits[0].point;
          const r = Math.hypot(hp.x - BASTION_CENTER.x, hp.z - BASTION_CENTER.z);
          if (r > 5.0 && r < 34.0) return r;
        }
      }
      return fallbackCliffRadius(angle, yLocal);
    };

    const m = this.mats;

    // =========================================================================
    // 1) 8 ARMORED VERTICAL CLIFF-BUTTRESS RIBS hugging the real mountain slope!
    // =========================================================================
    const buttressY = [0.2, -4.5, -10.0, -16.0, -21.8, -27.5];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.18;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const yaw = Math.atan2(ca, sa);

      const radii = buttressY.map((yl) => sampleCliffRadius(ang, yl));

      for (let k = 0; k < buttressY.length - 1; k++) {
        const y0 = buttressY[k];
        const y1 = buttressY[k + 1];
        const r0 = radii[k];
        const r1 = radii[k + 1];

        const midY = (y0 + y1) * 0.5;
        const midR = (r0 + r1) * 0.5;
        const dy = y0 - y1;
        const dr = r0 - r1;
        const segLen = Math.hypot(dy, dr) + 0.9;
        const slopeTilt = Math.atan2(dr, dy);

        // Deeply embedded rib (6.5m deep into rock, projecting cleanly 1.5m outside the slope!)
        const ribWidth = THREE.MathUtils.lerp(2.6, 1.5, k / (buttressY.length - 1));
        const ribDepth = 7.6;
        const centerR = midR - ribDepth * 0.5 + 1.55;

        const g = new THREE.Group();
        g.position.set(ca * centerR, midY, sa * centerR);
        g.rotation.y = yaw;

        const rib = new THREE.Mesh(new THREE.BoxGeometry(ribWidth, segLen, ribDepth), m.basalt);
        rib.rotation.x = slopeTilt;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(ribWidth * 0.42, segLen * 0.96, 0.36), m.brass);
        trim.position.set(0, 0, ribDepth * 0.5 + 0.05);
        trim.rotation.x = slopeTilt;
        g.add(rib, trim);
        this.root.add(g);
      }
    }

    // =========================================================================
    // 2) 5 CARVED UPPER-CLIFF GUARD BUNKERS (yLocal = -6.2) with deep recessed windows & heavy corbels!
    // =========================================================================
    // Angles facing Acropolis/Bifrost (-0.68), North-East (-1.35), South-East (+0.05), North-West (-2.25), West (+2.45)
    const bunkerAngles = [-0.68, -1.38, 0.08, -2.22, 2.38];
    for (const ang of bunkerAngles) {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const yaw = Math.atan2(ca, sa);
      const yBunk = -6.2;
      const rSurf = sampleCliffRadius(ang, yBunk);

      const g = new THREE.Group();
      // Place local origin right on the rock surface; -Z goes deep INTO the mountain, +Z projects cleanly out!
      g.position.set(ca * rSurf, yBunk, sa * rSurf);
      g.rotation.y = yaw;

      // Solid armored stone block anchored 9.5m DEEP inside the cliff!
      const coreBlock = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 11.2), m.basalt);
      coreBlock.position.set(0, 0, -4.1);
      // Heavy marble & brass brow cornice framing the carved bunker face
      const brow = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.95, 3.2), m.marble);
      brow.position.set(0, 2.75, 0.8);
      const browTrim = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, 3.4), m.brass);
      browTrim.position.set(0, 2.25, 0.9);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.85, 3.6), m.andesite);
      sill.position.set(0, -2.65, 1.0);
      g.add(coreBlock, brow, browTrim, sill);

      // Deep dark recessed gallery opening + 3 warm glowing carved guardroom embrasures!
      const vault = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.8), m.darkVault);
      vault.position.set(0, -0.1, 1.32);
      g.add(vault);

      for (const wx of [-2.1, 0, 2.1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.95, 0.35), m.warmGlow);
        win.position.set(wx, -0.15, 1.62);
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.3, 0.95), m.andesite);
        mullion.position.set(wx + 1.05, -0.1, 1.65);
        g.add(win);
        if (wx < 2.0) g.add(mullion);
      }

      // Twin Heavy Sloped Stone Corbel Brackets under the bunker bracing directly back into the lower cliff!
      for (const cx of [-3.1, 3.1]) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(1.65, 6.4, 5.2), m.basalt);
        corbel.position.set(cx, -5.2, -1.3);
        corbel.rotation.x = 0.48; // slopes diagonally straight back INTO the rock below!
        g.add(corbel);
      }

      this.root.add(g);
    }

    // =========================================================================
    // 3) 3 MID-CLIFF CARVED ARCANE CANNON CASEMATES (yLocal = -14.2) with braced decks & rotating turrets!
    // =========================================================================
    const casemateAngles = [-0.32, -1.12, -1.85];
    casemateAngles.forEach((ang, i) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const yaw = Math.atan2(ca, sa);
      const yCase = -14.2;
      const rSurf = sampleCliffRadius(ang, yCase);

      const g = new THREE.Group();
      g.position.set(ca * rSurf, yCase, sa * rSurf);
      g.rotation.y = yaw;

      // Recessed gun-port bunker block embedded 10m DEEP into the mountain!
      const rearWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.4, 11.0), m.basalt);
      rearWall.position.set(0, 0.6, -4.6);
      const cave = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 0.8), m.darkVault);
      cave.position.set(0, 0.5, 0.72);
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.15, 3.2), m.marble);
      archTop.position.set(0, 3.1, 0.8);
      const runeBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 0.5), m.cyanGlow);
      runeBar.position.set(0, 2.35, 1.35);

      // Solid cantilevered gun deck embedded 8m into rock + supported by massive tapered under-wedge!
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.35, 12.2), m.andesite);
      deck.position.set(0, -1.55, -2.4);
      const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 4.4), m.brass);
      deckTrim.position.set(0, -0.95, 1.65);

      // Thick sloped stone support bastion underneath bracing straight into the tapering cliff below!
      const underBrace = new THREE.Mesh(new THREE.BoxGeometry(6.4, 8.2, 7.6), m.basalt);
      underBrace.position.set(0, -5.2, -1.8);
      underBrace.rotation.x = 0.54;
      g.add(rearWall, cave, archTop, runeBar, deck, deckTrim, underBrace);

      // Rotating Arcane Sky-Turret mounted solidly on the braced firing deck!
      const turretMount = new THREE.Group();
      turretMount.position.set(0, -0.6, 1.65);
      turretMount.scale.setScalar(1.38);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.9, 8), m.basalt);
      ped.position.y = 0.35;
      const yawPivot = new THREE.Group();
      yawPivot.position.y = 1.05;

      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.0, 2.2), m.andesite);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 2.35), m.brass);
      shield.position.y = 0.54;
      yawPivot.add(housing, shield);

      for (const sx of [-0.46, 0.46]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 3.6, 6), m.brass);
        barrel.rotation.x = Math.PI * 0.46;
        barrel.position.set(sx, 0.36, 1.95);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 3.0), m.cyanGlow);
        glow.rotation.x = -0.12;
        glow.position.set(sx, 0.36, 1.9);
        yawPivot.add(barrel, glow);
      }
      const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), m.cyanGlow);
      coreGem.position.set(0, 0.56, 1.2);
      yawPivot.add(coreGem);

      turretMount.add(ped, yawPivot);
      g.add(turretMount);
      this.root.add(g);

      this.turrets.push({
        yawPivot,
        baseYaw: 0, // local +Z already faces directly outward along `ang`!
        sweepAmp: 0.52,
        sweepSpeed: 0.38 + i * 0.11,
        phase: i * 1.9,
        coreGem,
      });
    });

    // =========================================================================
    // 4) LOWER-MID CLIFF PATROL HANGAR BAY (yLocal = -20.8, facing Acropolis & Bifrost!)
    // =========================================================================
    {
      const ang = -0.74;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const yaw = Math.atan2(ca, sa);
      const yHang = -20.8;
      const rSurf = sampleCliffRadius(ang, yHang);

      const hg = new THREE.Group();
      hg.position.set(ca * rSurf, yHang, sa * rSurf);
      hg.rotation.y = yaw;

      // Deep carved hangar tunnel housing buried 12m into the lower mountain core
      const housing = new THREE.Mesh(new THREE.BoxGeometry(11.6, 7.2, 13.5), m.basalt);
      housing.position.set(0, 0.6, -5.8);
      const tunnelVoid = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.6, 1.2), m.darkVault);
      tunnelVoid.position.set(0, 0.2, 0.62);
      // Warm interior hangar deck glow & cyan runway guide rails
      const interiorGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 0.4), m.warmGlow);
      interiorGlow.position.set(0, -1.2, 1.05);

      for (const sx of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 7.6, 3.8), m.marble);
        pylon.position.set(sx * 4.9, 0.8, 0.9);
        const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 4.4), m.cyanGlow);
        guideRail.position.set(sx * 3.1, -1.85, 2.2);
        hg.add(pylon, guideRail);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.45, 4.2), m.andesite);
      lintel.position.set(0, 3.85, 1.0);
      const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.36, 4.4), m.brass);
      lintelTrim.position.set(0, 3.15, 1.1);

      // Solid landing apron + massive sloped stone support pier bracing back into the lower rock taper!
      const apron = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.4, 13.5), m.andesite);
      apron.position.set(0, -2.5, -2.4);
      const underPier = new THREE.Mesh(new THREE.BoxGeometry(9.6, 9.2, 9.5), m.basalt);
      underPier.position.set(0, -6.4, -2.4);
      underPier.rotation.x = 0.62;

      hg.add(housing, tunnelVoid, interiorGlow, lintel, lintelTrim, apron, underPier);
      this.root.add(hg);
    }

    // =========================================================================
    // 5) SUMMIT CITADEL CROWN (yLocal = 0.0) — 100% INSET INSIDE THE VERIFIED CLIFF RIM!
    // =========================================================================
    const wallCount = 12;
    const insetWallPts: THREE.Vector3[] = [];
    for (let i = 0; i < wallCount; i++) {
      const a = (i / wallCount) * Math.PI * 2;
      // Sample exact rim just below top lip and inset to 78% -> GUARANTEED 3.5-5m INSIDE solid rock plateau!
      const rimR = sampleCliffRadius(a, -0.45);
      const safeR = Math.max(10.8, rimR * 0.78);
      insetWallPts.push(new THREE.Vector3(Math.cos(a) * safeR, 0.0, Math.sin(a) * safeR));
    }

    // Grounded stone courtyard deck inside the inset parapet (100% inside plateau, sunk 1.4m deep!)
    const courtGeo = new THREE.CylinderGeometry(14.5, 15.6, 2.0, 12);
    const court = new THREE.Mesh(courtGeo, m.andesite);
    court.scale.set(1.0, 1.0, 0.78);
    court.position.y = -0.65;
    this.root.add(court);
    this.disposables.push(courtGeo);

    for (let i = 0; i < wallCount; i++) {
      const p0 = insetWallPts[i];
      const p1 = insetWallPts[(i + 1) % wallCount];
      const mid = p0.clone().lerp(p1, 0.5);
      const segLen = p0.distanceTo(p1);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);

      const wg = new THREE.Group();
      wg.position.set(mid.x, 0.0, mid.z);
      wg.rotation.y = yaw;

      // Sunk 1.5m into summit rock + rising 4.6m high with crenellations!
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.0, segLen + 0.45), m.basalt);
      wall.position.y = 1.6;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.48, segLen + 0.5), m.marble);
      cornice.position.y = 4.68;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, segLen + 0.5), m.brass);
      trim.position.y = 4.25;
      wg.add(wall, cornice, trim);

      for (let k = 0; k < 3; k++) {
        const zOff = ((k + 0.5) / 3 - 0.5) * (segLen - 1.1);
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 1.35), m.andesite);
        merlon.position.set(0, 5.45, zOff);
        wg.add(merlon);
      }

      this.root.add(wg);
    }

    // 2 Solid Searchlight Watch-Bastions rooted 100% INSIDE the front summit shoulders (0.68 x rim)!
    const watchAngles = [-1.42, 0.14];
    watchAngles.forEach((ang, idx) => {
      const safeR = Math.max(9.8, sampleCliffRadius(ang, -0.45) * 0.68);
      const px = Math.cos(ang) * safeR;
      const pz = Math.sin(ang) * safeR;

      const tg = new THREE.Group();
      tg.position.set(px, 0.0, pz);

      // Sunk 2.5m deep into the rock plateau so zero chance of floating!
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.8, 6.2, 8), m.basalt);
      base.position.y = 0.8;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.1, 6.0, 8), m.andesite);
      shaft.position.y = 6.6;
      const gal = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 2.8, 1.4, 8), m.marble);
      gal.position.y = 10.1;
      const band = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 6, 18), m.brass);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = 10.8;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 2.2, 8), m.warmGlow);
      lantern.position.y = 11.9;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 3.5, 4), idx === 0 ? m.roofSlate : m.roofTeal);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.y = 14.3;
      const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), m.brass);
      fin.position.y = 16.4;

      tg.add(base, shaft, gal, band, lantern, roof, fin);
      this.root.add(tg);

      // Volumetric sweeping searchlight beam mounted right at the watch-bastion lantern!
      const slPivot = new THREE.Group();
      slPivot.position.set(px, 11.9, pz);

      const coneLen = 64.0;
      const coneGeo = new THREE.ConeGeometry(8.5, coneLen, 16, 1, true);
      coneGeo.translate(0, -coneLen * 0.5, 0);
      coneGeo.rotateX(-Math.PI * 0.5);
      const slMat = createSearchlightMaterial(idx === 0 ? '#8ef5ff' : '#ffd98a');
      const cone = new THREE.Mesh(coneGeo, slMat);
      cone.rotation.x = 0.20;
      slPivot.add(cone);

      this.root.add(slPivot);
      this.disposables.push(coneGeo, slMat);
      this.searchlights.push({
        pivot: slPivot,
        mat: slMat,
        baseYaw: idx === 0 ? 1.85 : 2.65,
        sweepAmp: 0.62,
        sweepSpeed: idx === 0 ? 0.34 : 0.27,
        phase: idx * 1.9,
      });
    });

    // =========================================================================
    // 6) PHYSICALLY ANCHORED AERIAL DEFENSE WARD RING on Central Command Spire!
    // =========================================================================
    const wardMount = new THREE.Group();
    wardMount.position.set(0, 19.6, 0);
    // 4 solid brass anchor brackets connecting the spire crown cleanly to the ward ring!
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 7.6, 6), m.brass);
      strut.position.set(Math.cos(a) * 3.8, 0.0, Math.sin(a) * 3.8);
      strut.rotation.z = Math.PI * 0.5;
      strut.rotation.y = -a;
      wardMount.add(strut);
    }
    const wardStaticFrame = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.22, 8, 36), m.brass);
    wardStaticFrame.rotation.x = Math.PI * 0.5;
    const wardSpinRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.14, 8, 32), m.cyanGlow);
    wardSpinRing.rotation.x = Math.PI * 0.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), m.pearlGlow);
      node.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0);
      wardSpinRing.add(node);
    }
    wardMount.add(wardStaticFrame, wardSpinRing);
    this.root.add(wardMount);
    this.wardRings.push({ obj: wardSpinRing, axis: 'z', speed: 0.55 });

    // =========================================================================
    // 7) 3 GUARDIAN PATROL SKIFFS orbiting smoothly around the Cliff-Fortress!
    // =========================================================================
    const skiffSpecs = [
      { rx: 32.0, rz: 27.0, y: -15.0, speed: 0.25, phase: 0.3, bobAmp: 0.65 }, // mid-cliff patrol near hangar & casemates!
      { rx: 34.5, rz: 29.0, y: -4.5, speed: -0.20, phase: 2.5, bobAmp: 0.72 }, // upper bunker patrol
      { rx: 29.5, rz: 25.0, y: 12.5, speed: 0.27, phase: 4.6, bobAmp: 0.55 }, // summit command air-patrol
    ];
    for (const sp of skiffSpecs) {
      const sg = new THREE.Group();
      sg.scale.setScalar(1.36);
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 4), m.basalt);
      hull.rotation.x = Math.PI * 0.5;
      hull.scale.set(1.0, 1.0, 0.65);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 1.25), m.warmGlow);
      canopy.position.set(0, 0.42, -0.2);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.72), m.brass);
      wing.position.set(0, 0.12, -0.3);
      const tailCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), m.cyanGlow);
      tailCore.position.set(0, 0.12, -2.05);

      const rotor = new THREE.Group();
      rotor.position.set(0, 0.12, -1.85);
      const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 14), m.brass);
      const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.10, 0.06), m.cyanGlow);
      rotor.add(rRing, rBar);

      sg.add(hull, canopy, wing, tailCore, rotor);
      this.root.add(sg);

      this.skiffs.push({
        group: sg,
        orbitRx: sp.rx,
        orbitRz: sp.rz,
        baseY: sp.y,
        speed: sp.speed,
        phase: sp.phase,
        bobAmp: sp.bobAmp,
        rotor,
      });
    }
  }

  setMood(mood: TimeMood): void {
    this.beamOpacityTarget = mood === 'night' ? 0.30 : mood === 'dusk' ? 0.22 : mood === 'dawn' ? 0.16 : 0.04;
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    if (!this.built) return;

    this.beamOpacityCurrent += (this.beamOpacityTarget - this.beamOpacityCurrent) * Math.min(dt * 2.2, 1);

    for (const sl of this.searchlights) {
      sl.mat.uniforms.uOpacity.value = this.beamOpacityCurrent;
      sl.pivot.visible = this.beamOpacityCurrent > 0.015;
      const sweep = reducedMotion ? 0 : Math.sin(elapsed * sl.sweepSpeed + sl.phase) * sl.sweepAmp;
      sl.pivot.rotation.y = sl.baseYaw + sweep;
    }

    if (!reducedMotion) {
      for (const t of this.turrets) {
        t.yawPivot.rotation.y = t.baseYaw + Math.sin(elapsed * t.sweepSpeed + t.phase) * t.sweepAmp;
        t.coreGem.rotation.y += dt * 2.4;
      }

      for (const wr of this.wardRings) {
        wr.obj.rotation[wr.axis] += dt * wr.speed;
      }

      for (const sk of this.skiffs) {
        const ang = elapsed * sk.speed + sk.phase;
        const x = Math.cos(ang) * sk.orbitRx;
        const z = Math.sin(ang) * sk.orbitRz;
        const y = sk.baseY + Math.sin(elapsed * 1.3 + sk.phase) * sk.bobAmp;
        const dx = -Math.sin(ang) * sk.orbitRx * Math.sign(sk.speed);
        const dz = Math.cos(ang) * sk.orbitRz * Math.sign(sk.speed);

        sk.group.position.set(x, y, z);
        sk.group.rotation.y = Math.atan2(dx, dz);
        sk.group.rotation.z = -Math.sign(sk.speed) * 0.18;
        sk.rotor.rotation.z += dt * 11.0;
      }
    } else {
      for (const sk of this.skiffs) {
        const ang = sk.phase;
        sk.group.position.set(Math.cos(ang) * sk.orbitRx, sk.baseY, Math.sin(ang) * sk.orbitRz);
      }
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
