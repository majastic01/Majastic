import * as THREE from 'three';
import type { TimeMood } from './CitadelScene';

export type SovereignShipId =
  | 'jong-mahakarya'
  | 'argo-trireme'
  | 'skidbladnir'
  | 'jong-bintang'
  | 'solar-barque'
  | 'celestial-pagoda';

interface SovereignSpec {
  id: SovereignShipId;
  name: string;
  civilization: string;
  accent: string;
  secondary: string;
  crestStyle: 'surya' | 'olympus' | 'valknut' | 'star' | 'solar' | 'pagoda';
}

const SOVEREIGN_SPECS: SovereignSpec[] = [
  {
    id: 'jong-mahakarya',
    name: 'Jong Mahakarya',
    civilization: 'Nusantara',
    accent: '#f0c464',
    secondary: '#6ef2ff',
    crestStyle: 'surya',
  },
  {
    id: 'argo-trireme',
    name: 'Argo Trireme',
    civilization: 'Olympus',
    accent: '#ffd478',
    secondary: '#9ce6ff',
    crestStyle: 'olympus',
  },
  {
    id: 'skidbladnir',
    name: 'Skíðblaðnir Longship',
    civilization: 'Asgard',
    accent: '#7ce8ff',
    secondary: '#f2c86e',
    crestStyle: 'valknut',
  },
  {
    id: 'jong-bintang',
    name: 'Jong Bintang',
    civilization: 'Nusantara',
    accent: '#68d4ff',
    secondary: '#e8d9ff',
    crestStyle: 'star',
  },
  {
    id: 'solar-barque',
    name: 'Solar Barque',
    civilization: 'Heliopolis',
    accent: '#ffcf5c',
    secondary: '#4ce8d4',
    crestStyle: 'solar',
  },
  {
    id: 'celestial-pagoda',
    name: 'Celestial Pagoda',
    civilization: 'Kunlun',
    accent: '#4ef0b4',
    secondary: '#ff6e64',
    crestStyle: 'pagoda',
  },
];

interface HullStation {
  z: number;
  halfW: number;
  keelY: number;
  deckY: number;
  flare: number;
}

interface RibbonTrail {
  mesh: THREE.Mesh;
  positions: Float32Array;
  colors: Float32Array;
  history: THREE.Vector3[];
  localOffset: THREE.Vector3;
  baseWidth: number;
  colorHead: THREE.Color;
  initialized: boolean;
}

interface GrandWarpPortal {
  group: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  shardRing: THREE.Group;
  diskMat: THREE.ShaderMaterial;
  age: number;
  duration: number;
}

interface TransferOrb {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  curve: THREE.CatmullRomCurve3;
  progress: number;
  speed: number;
}

interface BerthSlot {
  dockPos: THREE.Vector3;
  dockYaw: number;
  approachCurve: THREE.CatmullRomCurve3;
  departCurve: THREE.CatmullRomCurve3;
  mooringPylons: [THREE.Vector3, THREE.Vector3];
  mooringLines: [THREE.Line, THREE.Line];
  mooringMats: [THREE.LineBasicMaterial, THREE.LineBasicMaterial];
  gangwayBeam: THREE.Mesh;
  gangwayMat: THREE.MeshBasicMaterial;
  ship: SovereignShipRuntime | null;
  state: 'empty' | 'approaching' | 'docked' | 'departing';
  stateTime: number;
  approachDuration: number;
  dockDuration: number;
  departDuration: number;
  cooldown: number;
  entryPortal: GrandWarpPortal | null;
  exitPortal: GrandWarpPortal | null;
  exitPortalSpawned: boolean;
  orbSpawnTimer: number;
}

interface SovereignShipRuntime {
  spec: SovereignSpec;
  group: THREE.Group;
  rotors: THREE.Object3D[];
  spinRings: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }>;
  oars: Array<{ obj: THREE.Object3D; side: number; phase: number }>;
  sails: THREE.Object3D[];
  trails: RibbonTrail[];
  mooringAnchors: [THREE.Vector3, THREE.Vector3]; // local offsets for front/rear hull moorings
  transferOrigin: THREE.Vector3; // local deck point where cargo orbs emerge
  accentColor: THREE.Color;
  phase: number;
  sailTextures: THREE.CanvasTexture[];
  ownedMaterials: THREE.Material[];
}

interface SharedSovereignMats {
  obsidian: THREE.MeshBasicMaterial;
  armorIron: THREE.MeshBasicMaterial;
  armorSteel: THREE.MeshBasicMaterial;
  teakDark: THREE.MeshBasicMaterial;
  teakRich: THREE.MeshBasicMaterial;
  deckWood: THREE.MeshBasicMaterial;
  marble: THREE.MeshBasicMaterial;
  marbleWarm: THREE.MeshBasicMaterial;
  bronze: THREE.MeshBasicMaterial;
  gold: THREE.MeshBasicMaterial;
  goldBright: THREE.MeshBasicMaterial;
  crimson: THREE.MeshBasicMaterial;
  slateBlue: THREE.MeshBasicMaterial;
  cyan: THREE.MeshBasicMaterial;
  jade: THREE.MeshBasicMaterial;
  warmGlow: THREE.MeshBasicMaterial;
  pearl: THREE.MeshBasicMaterial;
  turquoise: THREE.MeshBasicMaterial;
  shieldFace: THREE.MeshBasicMaterial;
}

const TRAIL_SEGMENTS = 22;
const TITAN_SCALE = 1.92; // ~30-32m colossal sky-dreadnought scale!

interface EscortSkiff {
  group: THREE.Group;
  rotor: THREE.Object3D;
  side: -1 | 1;
  curPos: THREE.Vector3;
  curYaw: number;
  initialized: boolean;
}

function shuffleShipIds(excludeFirst?: SovereignShipId): SovereignShipId[] {
  const arr = SOVEREIGN_SPECS.map((s) => s.id);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Avoid repeating the same ship back-to-back across reshuffles
  if (excludeFirst && arr[0] === excludeFirst && arr.length > 1) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

/** Smoothly curved symmetrical lofted ship hull (+Z prow, -Z stern) */
function createLoftedHullGeometry(stations: HullStation[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const stride = 5;

  for (const s of stations) {
    const chineY = s.keelY + (s.deckY - s.keelY) * 0.36;
    const chineW = s.halfW * 0.74;
    const rimW = s.halfW * s.flare;
    positions.push(
      0, s.keelY, s.z,
      -chineW, chineY, s.z,
      -rimW, s.deckY, s.z,
      rimW, s.deckY, s.z,
      chineW, chineY, s.z
    );
  }

  const pushQuad = (a: number, b: number, c: number, d: number) => {
    indices.push(a, b, c, a, c, d);
  };

  for (let i = 0; i < stations.length - 1; i++) {
    const a = i * stride;
    const b = (i + 1) * stride;
    pushQuad(a + 0, a + 1, b + 1, b + 0);
    pushQuad(a + 1, a + 2, b + 2, b + 1);
    pushQuad(a + 2, a + 3, b + 3, b + 2);
    pushQuad(a + 3, a + 4, b + 4, b + 3);
    pushQuad(a + 4, a + 0, b + 0, b + 4);
  }

  // Stern cap & prow cap
  indices.push(0, 2, 1, 0, 3, 2, 0, 4, 3);
  const last = (stations.length - 1) * stride;
  indices.push(last + 0, last + 1, last + 2, last + 0, last + 2, last + 3, last + 0, last + 3, last + 4);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Heavy fantasy armor strake belts, vertical hull ribs & ornate gunwale rails! */
function createHeavyHullArmor(
  stations: HullStation[],
  plateMat: THREE.Material,
  trimMat: THREE.Material,
  glowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Continuous upper & mid armored strake tubes hugging both port & starboard flanks
  for (const side of [-1, 1]) {
    const upperPts = stations.map(
      (s) => new THREE.Vector3(side * s.halfW * s.flare * 1.03, s.deckY + 0.12, s.z)
    );
    const midPts = stations.map(
      (s) =>
        new THREE.Vector3(
          side * s.halfW * (0.86 + (s.flare - 1) * 0.55),
          s.keelY + (s.deckY - s.keelY) * 0.68,
          s.z
        )
    );
    const glowPts = stations
      .slice(1, -1)
      .map(
        (s) =>
          new THREE.Vector3(
            side * s.halfW * (0.94 + (s.flare - 1) * 0.6),
            s.keelY + (s.deckY - s.keelY) * 0.82,
            s.z
          )
      );

    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 18, 0.16, 6, false), trimMat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 18, 0.20, 6, false), plateMat));
    if (glowPts.length >= 2) {
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(glowPts), 14, 0.065, 5, false), glowMat));
    }

    // Thick armored side ribs at interior stations
    for (let i = 1; i < stations.length - 1; i++) {
      const s = stations[i];
      const h = Math.max(0.65, (s.deckY - s.keelY) * 0.66);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, h, 0.36), plateMat);
      rib.position.set(
        side * (s.halfW * s.flare * 0.96),
        s.keelY + (s.deckY - s.keelY) * 0.64,
        s.z
      );
      rib.rotation.z = side * -0.18;
      g.add(rib);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.42), trimMat);
      cap.position.set(side * (s.halfW * s.flare * 1.01), s.deckY + 0.16, s.z);
      g.add(cap);
    }
  }

  // Heavy armored ventral keel spine fin running under the ship!
  const keelPts = stations.map((s) => new THREE.Vector3(0, s.keelY - 0.16, s.z));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(keelPts), 16, 0.24, 6, false), plateMat));

  return g;
}

/** Heavy fantasy armored multi-ring rune-turbine nacelle */
function createHeavyRuneTurbine(
  radius: number,
  armorMat: THREE.Material,
  trimMat: THREE.Material,
  glowMat: THREE.Material
): { pod: THREE.Group; rotor: THREE.Group } {
  const pod = new THREE.Group();

  // Outer armored octagonal cowling
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.02, radius * 1.05, 8, 1, true), armorMat);
  cowl.rotation.x = Math.PI * 0.5;
  pod.add(cowl);

  // Heavy gilded front & rear intake shrouds
  const frontShroud = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.08, radius * 0.16, 8, 22), trimMat);
  frontShroud.position.z = radius * 0.48;
  const rearShroud = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.14, 8, 22), trimMat);
  rearShroud.position.z = -radius * 0.48;
  pod.add(frontShroud, rearShroud);

  // Inner glowing arcane core ring
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, radius * 0.08, 6, 20), glowMat);
  glowRing.position.z = -radius * 0.22;
  pod.add(glowRing);

  // Armored core nosecone
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.30, radius * 1.25, 8), trimMat);
  hub.rotation.x = Math.PI * 0.5;
  pod.add(hub);

  // 6-blade fantasy impeller
  const rotor = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.78, 0.06), trimMat);
    blade.position.set(Math.cos(a) * radius * 0.44, Math.sin(a) * radius * 0.44, 0);
    blade.rotation.z = a + Math.PI * 0.5;
    blade.rotation.y = 0.28;
    rotor.add(blade);
  }
  pod.add(rotor);

  // Top & bottom armored fin stabilizers on the nacelle
  for (const sy of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, radius * 0.58, radius * 0.92), armorMat);
    fin.position.set(0, sy * radius * 1.26, -radius * 0.06);
    pod.add(fin);
  }

  return { pod, rotor };
}

/** High-craft procedural heraldic fantasy sail texture (zero text — pure civilization crest!) */
function createSovereignSailTexture(spec: SovereignSpec): THREE.CanvasTexture {
  const w = 320;
  const h = 400;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const palettes: Record<SovereignSpec['crestStyle'], [string, string, string]> = {
    surya: ['#1f182c', '#141c34', '#0b1022'],
    olympus: ['#1d2f4d', '#14223a', '#0c1629'],
    valknut: ['#17253d', '#0e1a30', '#0a1224'],
    star: ['#0d203d', '#142c54', '#091529'],
    solar: ['#191d2e', '#101d32', '#0a1424'],
    pagoda: ['#4a121b', '#2d0c16', '#1a0810'],
  };

  const [c0, c1, c2] = palettes[spec.crestStyle];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, c0);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1.0, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal woven sail battens
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 3;
  for (let y = 44; y < h; y += 52) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Ornate double-layered border
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 9;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = spec.secondary;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  const cx = w * 0.5;
  const cy = h * 0.5;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = spec.accent;
  ctx.shadowBlur = 18;

  if (spec.crestStyle === 'surya') {
    // Surya Majapahit radiant 8-ray golden sun + Pajajaran inner lozenge
    ctx.strokeStyle = spec.accent;
    ctx.fillStyle = spec.accent;
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.lineTo(14, -42);
      ctx.lineTo(-14, -42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#12182b';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = spec.secondary;
    ctx.lineWidth = 4;
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-26, -26, 52, 52);
  } else if (spec.crestStyle === 'olympus') {
    // Radiant golden laurel wreath + Olympus thunderbolt crest on deep Aegean navy!
    ctx.strokeStyle = '#e8c468';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0.35, Math.PI * 2 - 0.35);
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.moveTo(14, -76);
    ctx.lineTo(-26, 4);
    ctx.lineTo(4, 4);
    ctx.lineTo(-16, 78);
    ctx.lineTo(30, -8);
    ctx.lineTo(0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7ce8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
  } else if (spec.crestStyle === 'valknut') {
    // Asgardian interlocked Valknut triangles + Bifrost prism halo
    const gradRing = ctx.createLinearGradient(-90, -90, 90, 90);
    gradRing.addColorStop(0, '#7ce8ff');
    gradRing.addColorStop(0.5, '#f2c86e');
    gradRing.addColorStop(1, '#c48eff');
    ctx.strokeStyle = gradRing;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 94, 0, Math.PI * 2);
    ctx.stroke();

    const drawTri = (ox: number, oy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        const px = ox + Math.cos(a) * r;
        const py = oy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };
    ctx.strokeStyle = '#f2c86e';
    ctx.lineWidth = 6;
    drawTri(0, -24, 52);
    drawTri(-26, 20, 52);
    drawTri(26, 20, 52);
  } else if (spec.crestStyle === 'star') {
    // Celestial Compass Star & Astrolabe arcs
    ctx.strokeStyle = spec.secondary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 104 : 26;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (spec.crestStyle === 'solar') {
    // Winged Solar Disc of Heliopolis
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.arc(0, -10, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = spec.secondary;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -10, 62, 0, Math.PI * 2);
    ctx.stroke();
    // Stylized wings
    ctx.fillStyle = spec.accent;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * 46, -16);
      ctx.lineTo(sx * 116, -42);
      ctx.lineTo(sx * 104, 10);
      ctx.lineTo(sx * 44, 6);
      ctx.closePath();
      ctx.fill();
    }
    // Geometric Ankh pillar below
    ctx.strokeStyle = spec.secondary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(0, 104);
    ctx.moveTo(-34, 64);
    ctx.lineTo(34, 64);
    ctx.stroke();
  } else {
    // Kunlun Celestial Jade Medallion & Golden Cloud Lattice
    ctx.strokeStyle = '#f2c86e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f2c86e';
    ctx.lineWidth = 5;
    ctx.strokeRect(-22, -22, 44, 44);
    for (const sy of [-102, 102]) {
      ctx.beginPath();
      ctx.arc(0, sy, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Billowing back-to-back curved sail with armored brass yardarms */
function createGrandBillowingSail(
  w: number,
  h: number,
  y: number,
  z: number,
  sailMat: THREE.MeshBasicMaterial,
  trimMat: THREE.Material,
  billowAmt = 0.65
): THREE.Group {
  const sg = new THREE.Group();
  sg.position.set(0, y, z);

  const makeGeo = (zSign: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 8, 6);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) / (w * 0.5);
      const vy = pos.getY(i) / (h * 0.5);
      const b = Math.cos(vy * Math.PI * 0.48) * (1 - vx * vx * 0.22) * billowAmt + 0.05;
      pos.setZ(i, zSign * b);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const front = new THREE.Mesh(makeGeo(1), sailMat);
  const back = new THREE.Mesh(makeGeo(-1), sailMat);
  back.rotation.y = Math.PI;
  sg.add(front, back);

  for (const sy of [h * 0.5 + 0.12, -h * 0.5 - 0.12]) {
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, w + 1.1, 6), trimMat);
    yard.rotation.z = Math.PI * 0.5;
    yard.position.set(0, sy, 0.1);
    sg.add(yard);
    for (const sx of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), trimMat);
      tip.position.set(sx * (w * 0.5 + 0.65), sy, 0.1);
      sg.add(tip);
    }
  }

  return sg;
}

/** Smooth ribbon wake trail in world space */
function createRibbonTrail(localOffset: THREE.Vector3, baseWidth: number, colorHex: string): RibbonTrail {
  const geo = new THREE.BufferGeometry();
  const vertCount = TRAIL_SEGMENTS * 2;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];
  for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
    const a = i * 2;
    const b = (i + 1) * 2;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    positions,
    colors,
    history: Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3()),
    localOffset,
    baseWidth,
    colorHead: new THREE.Color(colorHex),
    initialized: false,
  };
}

/** Colossal multi-ring arcane warp portal sized for 2x HUGE Titan sovereign ships (~36m diameter!) */
function createGrandWarpPortal(accentHex: string, secondaryHex: string): GrandWarpPortal {
  const group = new THREE.Group();
  group.scale.setScalar(0.001);

  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(17.8, 0.68, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#ecc872' })
  );
  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(15.4, 0.48, 10, 48),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );

  // Orbiting diamond rune shards around the colossal portal rim
  const shardRing = new THREE.Group();
  const shardMat = new THREE.MeshBasicMaterial({ color: secondaryHex });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), shardMat);
    gem.position.set(Math.cos(a) * 19.6, Math.sin(a) * 19.6, 0);
    shardRing.add(gem);
  }

  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(accentHex) },
      uColorB: { value: new THREE.Color(secondaryHex) },
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float spiral = 0.5 + 0.5 * sin(ang * 5.0 - r * 11.0 + uTime * 4.5);
        float core = exp(-r * r * 3.2);
        float rim = smoothstep(0.74, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
        vec3 baseCol = mix(uColorA, uColorB, spiral);
        vec3 col = mix(baseCol, vec3(1.0, 0.99, 0.96), clamp(core * 0.92 + rim * 0.58, 0.0, 1.0));
        float a = clamp(core * 0.96 + spiral * 0.30 * (1.0 - r) + rim * 0.88, 0.0, 1.0) * uAlpha;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const disk = new THREE.Mesh(new THREE.CircleGeometry(15.2, 42), diskMat);
  group.add(ringOuter, ringInner, shardRing, disk);

  return {
    group,
    ringOuter,
    ringInner,
    shardRing,
    diskMat,
    age: 0,
    duration: 3.4,
  };
}

/**
 * Builds the 6 HUGE Heavily-Armored Fantasy Cross-Civilization Flagships (~15–16m long)!
 */
function buildSovereignShip(spec: SovereignSpec, m: SharedSovereignMats): SovereignShipRuntime {
  const group = new THREE.Group();
  const rotors: THREE.Object3D[] = [];
  const spinRings: SovereignShipRuntime['spinRings'] = [];
  const oars: SovereignShipRuntime['oars'] = [];
  const sails: THREE.Object3D[] = [];
  const sailTextures: THREE.CanvasTexture[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const sailTex = createSovereignSailTexture(spec);
  sailTextures.push(sailTex);
  const sailMat = new THREE.MeshBasicMaterial({ map: sailTex, side: THREE.FrontSide });
  const accentMat = new THREE.MeshBasicMaterial({ color: spec.accent });
  const secMat = new THREE.MeshBasicMaterial({ color: spec.secondary });
  ownedMaterials.push(sailMat, accentMat, secMat);

  let trailSpecs: Array<{ offset: THREE.Vector3; width: number; color: string }> = [];
  let mooringAnchors: [THREE.Vector3, THREE.Vector3] = [
    new THREE.Vector3(0, 2.2, -3.5),
    new THREE.Vector3(0, 2.2, 3.8),
  ];
  let transferOrigin = new THREE.Vector3(0, 3.4, 0);

  if (spec.id === 'jong-mahakarya') {
    // 1) JONG MAHAKARYA — Heavily Armored Nusantara Royal Sky-Dreadnought (3 tiered sails + 4 turbines!)
    const stations: HullStation[] = [
      { z: -7.2, halfW: 2.35, keelY: 0.55, deckY: 3.15, flare: 1.12 },
      { z: -4.4, halfW: 2.85, keelY: -0.25, deckY: 2.75, flare: 1.18 },
      { z: -1.0, halfW: 3.05, keelY: -0.45, deckY: 2.40, flare: 1.20 },
      { z: 2.6, halfW: 2.65, keelY: -0.20, deckY: 2.55, flare: 1.18 },
      { z: 5.8, halfW: 1.45, keelY: 0.72, deckY: 3.25, flare: 1.14 },
      { z: 7.9, halfW: 0.14, keelY: 2.25, deckY: 4.15, flare: 1.0 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.teakDark));
    group.add(createHeavyHullArmor(stations, m.armorIron, m.gold, m.cyan));

    // Heavy armored deck planking & central golden rune runway
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 9.2), m.deckWood);
    deck.position.set(0, 2.48, -0.4);
    const deckRune = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 8.2), m.cyan);
    deckRune.position.set(0, 2.52, -0.4);
    group.add(deck, deckRune);

    // Armored golden prow ram + sculpted Nusantara crown crest
    const prowBlade = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 4), m.gold);
    prowBlade.rotation.x = Math.PI * 0.44;
    prowBlade.rotation.y = Math.PI * 0.25;
    prowBlade.position.set(0, 3.6, 8.9);
    const prowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), m.cyan);
    prowGem.position.set(0, 4.3, 10.6);
    group.add(prowBlade, prowGem);

    // 2-tier Armored Nusantara Jurai Pagoda Citadel at stern
    const lowerKeep = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 4.2), m.teakRich);
    lowerKeep.position.set(0, 3.8, -4.6);
    const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.34, 4.6), m.gold);
    lowerTrim.position.set(0, 5.0, -4.6);
    const upperKeep = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3.1), m.armorIron);
    upperKeep.position.set(0, 5.95, -4.8);
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.45, 4), m.slateBlue);
    roof1.rotation.y = Math.PI * 0.25;
    roof1.position.set(0, 5.6, -4.6);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.55, 4), m.slateBlue);
    roof2.rotation.y = Math.PI * 0.25;
    roof2.position.set(0, 7.5, -4.8);
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), m.goldBright);
    spire.position.set(0, 8.65, -4.8);
    group.add(lowerKeep, lowerTrim, upperKeep, roof1, roof2, spire);

    for (const wx of [-1.4, 0, 1.4]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.16), m.warmGlow);
      win.position.set(wx, 3.9, -6.74);
      group.add(win);
    }

    // 4 Heavy Armored Shrouded Rune-Turbines (2 forward outrigger pylons + 2 stern wings!)
    for (const sx of [-1, 1]) {
      const fwdArm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 1.15), m.armorIron);
      fwdArm.position.set(sx * 3.55, 1.65, 1.5);
      const fwdTrim = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 1.28), m.gold);
      fwdTrim.position.set(sx * 3.55, 1.94, 1.5);
      const t1 = createHeavyRuneTurbine(1.38, m.armorIron, m.gold, m.cyan);
      t1.pod.position.set(sx * 4.95, 1.68, 1.4);
      rotors.push(t1.rotor);

      const aftArm = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 1.25), m.armorIron);
      aftArm.position.set(sx * 3.45, 2.35, -3.6);
      const t2 = createHeavyRuneTurbine(1.52, m.armorIron, m.gold, m.warmGlow);
      t2.pod.position.set(sx * 4.95, 2.4, -3.8);
      rotors.push(t2.rotor);

      // Sweeping armored stabilizer wing-fins flanking stern
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.95), m.gold);
      wing.position.set(sx * 3.9, 3.8, -5.2);
      wing.rotation.z = sx * -0.18;
      wing.rotation.y = sx * -0.22;
      group.add(fwdArm, fwdTrim, t1.pod, aftArm, t2.pod, wing);
    }

    // Twin counter-rotating under-keel levitation rings
    const lift1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 28), m.cyan);
    lift1.rotation.x = Math.PI * 0.5;
    lift1.position.set(0, -0.78, 0.2);
    const lift2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 8, 24), m.gold);
    lift2.rotation.x = Math.PI * 0.5;
    lift2.position.set(0, -1.05, 0.2);
    group.add(lift1, lift2);
    spinRings.push({ obj: lift1, axis: 'z', speed: 0.9 }, { obj: lift2, axis: 'z', speed: -1.35 });

    // 3 Tiered Armored Masts & Billowing Surya Sails!
    const masts = [
      { z: 4.3, h: 7.4, sw: 4.2, sh: 4.5, sy: 6.1 },
      { z: 0.6, h: 10.6, sw: 6.2, sh: 6.8, sy: 7.5 },
      { z: -2.4, h: 8.2, sw: 4.6, sh: 4.8, sy: 6.8 },
    ];
    for (const ms of masts) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, ms.h, 8), m.gold);
      pole.position.set(0, 2.4 + ms.h * 0.5, ms.z);
      const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), m.cyan);
      topGem.position.set(0, 2.6 + ms.h, ms.z);
      const sail = createGrandBillowingSail(ms.sw, ms.sh, ms.sy, ms.z + 0.25, sailMat, m.gold, 0.72);
      group.add(pole, topGem, sail);
      sails.push(sail);
    }

    trailSpecs = [
      { offset: new THREE.Vector3(-4.95, 1.68, 0.4), width: 0.95, color: '#6ef2ff' },
      { offset: new THREE.Vector3(4.95, 1.68, 0.4), width: 0.95, color: '#6ef2ff' },
      { offset: new THREE.Vector3(-4.95, 2.4, -4.9), width: 1.15, color: '#f0c464' },
      { offset: new THREE.Vector3(4.95, 2.4, -4.9), width: 1.15, color: '#f0c464' },
    ];
    transferOrigin = new THREE.Vector3(0, 4.4, 0.6);
  } else if (spec.id === 'jong-bintang') {
    // 2) JONG BINTANG — Armored Celestial Dreadnought-Explorer with Spinning Deck Astrolabe Observatory!
    const stations: HullStation[] = [
      { z: -7.6, halfW: 2.05, keelY: 0.55, deckY: 2.95, flare: 1.12 },
      { z: -4.2, halfW: 2.55, keelY: -0.25, deckY: 2.50, flare: 1.18 },
      { z: 0.0, halfW: 2.68, keelY: -0.40, deckY: 2.25, flare: 1.22 },
      { z: 4.0, halfW: 2.15, keelY: -0.08, deckY: 2.48, flare: 1.18 },
      { z: 7.0, halfW: 1.05, keelY: 0.95, deckY: 3.30, flare: 1.12 },
      { z: 9.0, halfW: 0.10, keelY: 2.45, deckY: 4.10, flare: 1.0 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.slateBlue));
    group.add(createHeavyHullArmor(stations, m.armorSteel, m.goldBright, m.cyan));

    // Spear-like armored crystal bowsprit with orbiting star ring!
    const sprit = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.30, 5.2, 6), m.goldBright);
    sprit.rotation.x = Math.PI * 0.41;
    sprit.position.set(0, 4.4, 10.6);
    const prowRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.10, 8, 24), m.cyan);
    prowRing.position.set(0, 4.95, 11.9);
    const prowStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), m.pearl);
    prowStar.position.set(0, 4.95, 11.9);
    group.add(sprit, prowRing, prowStar);
    spinRings.push({ obj: prowRing, axis: 'z', speed: 1.6 });

    // Central Spinning Celestial Astrolabe Observatory Dome on Deck!
    const obsBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.35, 1.4, 10), m.armorIron);
    obsBase.position.set(0, 2.95, -0.4);
    const obsDome = new THREE.Mesh(new THREE.SphereGeometry(1.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), m.cyan);
    obsDome.position.set(0, 3.6, -0.4);
    const ast1 = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.13, 8, 30), m.goldBright);
    ast1.position.set(0, 4.3, -0.4);
    const ast2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.10, 8, 30), m.pearl);
    ast2.position.set(0, 4.3, -0.4);
    ast2.rotation.x = 0.7;
    group.add(obsBase, obsDome, ast1, ast2);
    spinRings.push({ obj: ast1, axis: 'y', speed: 1.1 }, { obj: ast2, axis: 'x', speed: -0.95 });

    // Swept armored stern bridge tower
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 3.4), m.armorSteel);
    bridge.position.set(0, 3.9, -5.2);
    const bridgeRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), m.obsidian);
    bridgeRoof.rotation.y = Math.PI * 0.25;
    bridgeRoof.position.set(0, 5.75, -5.2);
    const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.18), m.cyan);
    bridgeWin.position.set(0, 4.1, -6.92);
    group.add(bridge, bridgeRoof, bridgeWin);

    // Swept delta wing-armor & twin massive flanking star-turbines
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 3.4), m.armorSteel);
      wing.position.set(sx * 3.8, 2.0, -2.0);
      wing.rotation.y = sx * -0.25;
      const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 0.35), m.cyan);
      wingTrim.position.set(sx * 3.85, 2.18, -3.5);
      wingTrim.rotation.y = sx * -0.25;
      const t = createHeavyRuneTurbine(1.62, m.armorSteel, m.goldBright, m.cyan);
      t.pod.position.set(sx * 4.85, 2.05, -2.8);
      rotors.push(t.rotor);
      group.add(wing, wingTrim, t.pod);
    }

    // Twin tall star-rune sails (fore + aft)
    for (const ms of [
      { z: 4.1, h: 9.2, sw: 5.2, sh: 5.8, sy: 6.9 },
      { z: -3.2, h: 9.8, sw: 5.6, sh: 6.0, sy: 7.4 },
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, ms.h, 8), m.goldBright);
      pole.position.set(0, 2.3 + ms.h * 0.5, ms.z);
      const sail = createGrandBillowingSail(ms.sw, ms.sh, ms.sy, ms.z + 0.25, sailMat, m.goldBright, 0.68);
      group.add(pole, sail);
      sails.push(sail);
    }

    trailSpecs = [
      { offset: new THREE.Vector3(-4.85, 2.05, -3.9), width: 1.2, color: '#68d4ff' },
      { offset: new THREE.Vector3(4.85, 2.05, -3.9), width: 1.2, color: '#68d4ff' },
      { offset: new THREE.Vector3(0, 2.6, -7.8), width: 0.75, color: '#e8d9ff' },
    ];
    transferOrigin = new THREE.Vector3(0, 5.2, -0.4);
  } else if (spec.id === 'skidbladnir') {
    // 3) SKÍÐBLAÐNIR LONGSHIP — Heavily Armored Asgardian Sky-Drakkar (Dragon Prow + Rune Shields + Bifrost Core!)
    const stations: HullStation[] = [
      { z: -7.8, halfW: 1.25, keelY: 1.10, deckY: 3.45, flare: 1.15 },
      { z: -5.2, halfW: 2.35, keelY: 0.05, deckY: 2.65, flare: 1.22 },
      { z: -1.6, halfW: 2.85, keelY: -0.40, deckY: 2.20, flare: 1.24 },
      { z: 2.0, halfW: 2.80, keelY: -0.35, deckY: 2.25, flare: 1.24 },
      { z: 5.5, halfW: 2.05, keelY: 0.25, deckY: 2.85, flare: 1.20 },
      { z: 8.1, halfW: 0.22, keelY: 2.15, deckY: 4.35, flare: 1.0 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.obsidian));
    group.add(createHeavyHullArmor(stations, m.armorIron, m.goldBright, m.cyan));

    // Armored Viking deck & golden Bifrost deck spine
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 10.6), m.teakRich);
    deck.position.set(0, 2.28, 0.2);
    group.add(deck);

    // Sculpted Armored Golden Asgardian Dragon Head Prow (neck, horned head, glowing eyes!)
    const neckPts = [
      new THREE.Vector3(0, 3.2, 7.6),
      new THREE.Vector3(0, 5.4, 8.9),
      new THREE.Vector3(0, 7.2, 8.5),
      new THREE.Vector3(0, 7.7, 9.8),
    ];
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neckPts), 14, 0.56, 7, false), m.gold));
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 2.35), m.goldBright);
    head.position.set(0, 7.75, 10.35);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.75, 4), m.armorIron);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, 7.62, 12.1);
    const jawGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), m.cyan);
    jawGlow.position.set(0, 7.25, 11.45);
    group.add(head, snout, jawGlow);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.9, 5), m.goldBright);
      horn.position.set(sx * 0.62, 8.85, 9.6);
      horn.rotation.z = sx * -0.45;
      horn.rotation.x = -0.42;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.36), m.cyan);
      eye.position.set(sx * 0.68, 7.95, 10.65);
      group.add(horn, eye);
    }

    // Curled Armored Dragon Tail at Stern + Bifrost Core Ring!
    const tailPts = [
      new THREE.Vector3(0, 3.0, -7.5),
      new THREE.Vector3(0, 5.6, -8.8),
      new THREE.Vector3(0, 7.2, -7.6),
      new THREE.Vector3(0, 6.2, -6.7),
    ];
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 14, 0.44, 7, false), m.gold));
    const bifrostRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.20, 8, 30), m.cyan);
    bifrostRing.position.set(0, 3.8, -8.4);
    const bifrostCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), m.pearl);
    bifrostCore.position.set(0, 3.8, -8.4);
    group.add(bifrostRing, bifrostCore);
    spinRings.push({ obj: bifrostRing, axis: 'z', speed: 1.9 });

    // 12 Armored Glowing Rune Shields lined along BOTH flanks (6 per side!)
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = -4.2 + i * 1.72;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.16, 12), m.goldBright);
        rim.rotation.z = Math.PI * 0.5;
        rim.position.set(sx * 3.46, 2.38, z);
        const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.22, 10), i % 2 === 0 ? m.shieldFace : m.obsidian);
        boss.rotation.z = Math.PI * 0.5;
        boss.position.set(sx * 3.50, 2.38, z);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), m.cyan);
        gem.position.set(sx * 3.64, 2.38, z);
        group.add(rim, boss, gem);
      }

      // Armored Valkyrie Wing-Pylons + Frosted Aether Turbines
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 2.6), m.armorSteel);
      wing.position.set(sx * 4.4, 2.1, -1.6);
      wing.rotation.z = sx * 0.16;
      const featherEdge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.34), m.goldBright);
      featherEdge.position.set(sx * 4.5, 2.3, -2.8);
      featherEdge.rotation.z = sx * 0.16;
      const t = createHeavyRuneTurbine(1.65, m.obsidian, m.goldBright, m.cyan);
      t.pod.position.set(sx * 5.2, 2.15, -2.3);
      rotors.push(t.rotor);
      group.add(wing, featherEdge, t.pod);
    }

    // Colossal Norse Armored Mast & Valknut Sail!
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 11.2, 8), m.gold);
    mast.position.set(0, 7.6, 0.8);
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.8, 4), m.cyan);
    spearTip.position.set(0, 14.0, 0.8);
    const sail = createGrandBillowingSail(7.4, 7.2, 7.8, 1.15, sailMat, m.goldBright, 0.90);
    group.add(mast, spearTip, sail);
    sails.push(sail);

    trailSpecs = [
      { offset: new THREE.Vector3(0, 3.8, -8.8), width: 1.55, color: '#7ce8ff' },
      { offset: new THREE.Vector3(-5.2, 2.15, -3.5), width: 1.05, color: '#f2c86e' },
      { offset: new THREE.Vector3(5.2, 2.15, -3.5), width: 1.05, color: '#f2c86e' },
    ];
    transferOrigin = new THREE.Vector3(0, 4.2, 0.8);
  } else if (spec.id === 'argo-trireme') {
    // 4) ARGO TRIREME — Heavily Armored Olympian Marble-and-Bronze War-Trireme (Rowing Aether Oars + Parthenon Stern!)
    const stations: HullStation[] = [
      { z: -7.5, halfW: 2.15, keelY: 0.50, deckY: 3.10, flare: 1.12 },
      { z: -4.2, halfW: 2.75, keelY: -0.25, deckY: 2.55, flare: 1.16 },
      { z: 0.0, halfW: 2.85, keelY: -0.40, deckY: 2.30, flare: 1.18 },
      { z: 4.0, halfW: 2.35, keelY: -0.15, deckY: 2.45, flare: 1.15 },
      { z: 6.8, halfW: 1.15, keelY: 0.45, deckY: 2.95, flare: 1.08 },
      { z: 8.6, halfW: 0.14, keelY: 1.15, deckY: 3.45, flare: 1.0 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.marbleWarm));
    group.add(createHeavyHullArmor(stations, m.bronze, m.goldBright, m.warmGlow));

    // Massive Triple-Pronged Glowing Bronze Olympian Prow Ram!
    const ramBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 3.6), m.bronze);
    ramBody.position.set(0, 1.45, 9.2);
    for (const ry of [0.95, 1.45, 1.95]) {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 4), m.goldBright);
      prong.rotation.x = Math.PI * 0.5;
      prong.position.set(0, ry, 11.4);
      group.add(prong);
    }
    const ramCore = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.1, 2.4), m.cyan);
    ramCore.position.set(0, 1.45, 9.5);
    group.add(ramBody, ramCore);

    // Sculpted Miniature Parthenon Temple on the Stern Deck + Lightning Orb!
    const sty = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 4.2), m.marbleWarm);
    sty.position.set(0, 3.15, -4.8);
    group.add(sty);
    for (const cx of [-1.8, -0.6, 0.6, 1.8]) {
      for (const cz of [-6.4, -3.2]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.45, 8), m.marbleWarm);
        col.position.set(cx, 4.6, cz);
        group.add(col);
      }
    }
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.42, 4.4), m.bronze);
    architrave.position.set(0, 5.95, -4.8);
    const pediment = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 2.6, 1.35, 3), m.gold);
    pediment.rotation.y = Math.PI * 0.5;
    pediment.scale.set(1.5, 1.0, 1.0);
    pediment.position.set(0, 6.75, -4.8);
    const boltOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), m.cyan);
    boltOrb.position.set(0, 7.95, -4.8);
    const boltRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.10, 8, 24), m.goldBright);
    boltRing.position.set(0, 7.95, -4.8);
    group.add(architrave, pediment, boltOrb, boltRing);
    spinRings.push({ obj: boltRing, axis: 'y', speed: 1.8 });

    // 16 Animated Glowing Olympian Aether-Oars (8 port, 8 starboard) + Twin Bronze Turbines!
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const z = -2.2 + i * 1.08;
        const oarPivot = new THREE.Group();
        oarPivot.position.set(sx * 2.95, 1.35, z);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 5), m.bronze);
        shaft.rotation.z = sx * -Math.PI * 0.42;
        shaft.position.set(sx * 1.65, -0.45, 0);
        const paddle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.36), m.cyan);
        paddle.rotation.z = sx * -0.26;
        paddle.position.set(sx * 3.35, -0.95, 0);
        oarPivot.add(shaft, paddle);
        group.add(oarPivot);
        oars.push({ obj: oarPivot, side: sx, phase: i * 0.52 });
      }

      // Winged bronze turbine pods flanking the stern temple
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.2), m.gold);
      wing.position.set(sx * 3.9, 3.1, -4.6);
      wing.rotation.z = sx * 0.22;
      const t = createHeavyRuneTurbine(1.55, m.bronze, m.goldBright, m.cyan);
      t.pod.position.set(sx * 4.85, 2.45, -5.0);
      rotors.push(t.rotor);
      group.add(wing, t.pod);
    }

    // Twin Olympus Thunderbolt Sails
    for (const ms of [
      { z: 3.4, h: 8.6, sw: 5.0, sh: 5.2, sy: 6.4 },
      { z: -0.4, h: 10.2, sw: 6.4, sh: 6.4, sy: 7.4 },
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, ms.h, 8), m.bronze);
      pole.position.set(0, 2.3 + ms.h * 0.5, ms.z);
      const eagleFin = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), m.goldBright);
      eagleFin.position.set(0, 2.5 + ms.h, ms.z);
      const sail = createGrandBillowingSail(ms.sw, ms.sh, ms.sy, ms.z + 0.25, sailMat, m.goldBright, 0.72);
      group.add(pole, eagleFin, sail);
      sails.push(sail);
    }

    trailSpecs = [
      { offset: new THREE.Vector3(-4.85, 2.45, -6.1), width: 1.15, color: '#ffd478' },
      { offset: new THREE.Vector3(4.85, 2.45, -6.1), width: 1.15, color: '#ffd478' },
      { offset: new THREE.Vector3(0, 1.45, -7.8), width: 0.9, color: '#9ce6ff' },
    ];
    transferOrigin = new THREE.Vector3(0, 5.2, -1.0);
  } else if (spec.id === 'solar-barque') {
    // 5) SOLAR BARQUE — Heavily Armored Heliopolitan Sun-Dreadnought (Levitating Solar Disc + 4 Obelisks!)
    const stations: HullStation[] = [
      { z: -8.2, halfW: 0.24, keelY: 2.35, deckY: 4.55, flare: 1.0 },
      { z: -5.6, halfW: 2.15, keelY: 0.25, deckY: 2.95, flare: 1.16 },
      { z: -2.0, halfW: 2.95, keelY: -0.45, deckY: 2.30, flare: 1.22 },
      { z: 2.0, halfW: 2.95, keelY: -0.45, deckY: 2.30, flare: 1.22 },
      { z: 5.6, halfW: 2.15, keelY: 0.25, deckY: 2.95, flare: 1.16 },
      { z: 8.2, halfW: 0.24, keelY: 2.35, deckY: 4.55, flare: 1.0 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.obsidian));
    group.add(createHeavyHullArmor(stations, m.gold, m.goldBright, m.turquoise));

    // Symmetrical Towering Lotus-Crown Prow & Stern Horns!
    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.26, 3.6, 6), m.goldBright);
      horn.rotation.x = sz * 0.42;
      horn.position.set(0, 5.4, sz * 9.0);
      const lotusGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), m.turquoise);
      lotusGem.position.set(0, 7.1, sz * 9.8);
      group.add(horn, lotusGem);
    }

    // Armored Midship Solar Sanctuary + Colossal Levitating Solar Disc + Counter-Rotating Rings!
    const altar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, 5.2), m.armorIron);
    altar.position.set(0, 2.95, 0);
    const altarCap = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.26, 5.5), m.goldBright);
    altarCap.position.set(0, 3.65, 0);
    const solarCore = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), m.warmGlow);
    solarCore.position.set(0, 6.4, 0);
    const sunRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.18, 8, 32), m.goldBright);
    sunRing1.position.set(0, 6.4, 0);
    const sunRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.13, 8, 32), m.turquoise);
    sunRing2.position.set(0, 6.4, 0);
    sunRing2.rotation.y = Math.PI * 0.5;
    group.add(altar, altarCap, solarCore, sunRing1, sunRing2);
    spinRings.push({ obj: sunRing1, axis: 'z', speed: 1.2 }, { obj: sunRing2, axis: 'x', speed: -1.0 });

    // 4 Flanking Mini Armored Obelisks with Turquoise Capstones
    for (const sx of [-1.9, 1.9]) {
      for (const sz of [-2.2, 2.2]) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 3.8, 4), m.obsidian);
        shaft.position.set(sx, 5.2, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 4), m.turquoise);
        cap.position.set(sx, 7.5, sz);
        group.add(shaft, cap);
      }
    }

    // Broad Armored Golden Sun-Wings & Twin Solar Turbines!
    for (const sx of [-1, 1]) {
      const sunWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 3.2), m.gold);
      sunWing.position.set(sx * 4.5, 2.2, -0.5);
      sunWing.rotation.z = sx * 0.12;
      const wingInlay = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 0.45), m.turquoise);
      wingInlay.position.set(sx * 4.5, 2.22, -0.5);
      wingInlay.rotation.z = sx * 0.12;
      const t = createHeavyRuneTurbine(1.62, m.obsidian, m.goldBright, m.warmGlow);
      t.pod.position.set(sx * 5.2, 2.1, -3.2);
      rotors.push(t.rotor);
      group.add(sunWing, wingInlay, t.pod);
    }

    // Twin Fore & Aft Solar Sails flanking the Sun Disc
    for (const ms of [
      { z: 4.4, h: 7.8, sw: 4.8, sh: 4.6, sy: 6.2 },
      { z: -4.4, h: 7.8, sw: 4.8, sh: 4.6, sy: 6.2 },
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, ms.h, 8), m.goldBright);
      pole.position.set(0, 2.4 + ms.h * 0.5, ms.z);
      const sail = createGrandBillowingSail(ms.sw, ms.sh, ms.sy, ms.z + 0.25, sailMat, m.goldBright, 0.65);
      group.add(pole, sail);
      sails.push(sail);
    }

    trailSpecs = [
      { offset: new THREE.Vector3(-5.2, 2.1, -4.3), width: 1.25, color: '#ffcf5c' },
      { offset: new THREE.Vector3(5.2, 2.1, -4.3), width: 1.25, color: '#ffcf5c' },
      { offset: new THREE.Vector3(0, 4.5, -8.5), width: 0.95, color: '#4ce8d4' },
    ];
    transferOrigin = new THREE.Vector3(0, 6.4, 0);
  } else {
    // 6) CELESTIAL PAGODA — Heavily Armored Kunlun Imperial Sky-Palace (3-Tier Pagoda + Jade Halo + Lanterns!)
    const stations: HullStation[] = [
      { z: -7.4, halfW: 2.55, keelY: 0.45, deckY: 3.15, flare: 1.14 },
      { z: -4.0, halfW: 3.05, keelY: -0.35, deckY: 2.65, flare: 1.18 },
      { z: 0.0, halfW: 3.20, keelY: -0.50, deckY: 2.40, flare: 1.20 },
      { z: 4.0, halfW: 2.80, keelY: -0.25, deckY: 2.60, flare: 1.18 },
      { z: 6.8, halfW: 1.75, keelY: 0.55, deckY: 3.30, flare: 1.14 },
      { z: 8.3, halfW: 0.35, keelY: 1.85, deckY: 4.10, flare: 1.04 },
    ];
    group.add(new THREE.Mesh(createLoftedHullGeometry(stations), m.crimson));
    group.add(createHeavyHullArmor(stations, m.obsidian, m.goldBright, m.jade));

    // Armored Imperial Bow Gallery & Dragon Cloud Finial
    const bowBalcony = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 2.4), m.gold);
    bowBalcony.position.set(0, 3.85, 7.6);
    const bowJade = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), m.jade);
    bowJade.position.set(0, 4.95, 8.9);
    group.add(bowBalcony, bowJade);

    // 3-Tier Imperial Armored Pagoda Palace Centerpiece!
    const tiers = [
      { y: 3.6, bw: 4.8, bh: 1.9, bd: 5.2, rw: 4.2, rh: 1.15 },
      { y: 5.8, bw: 3.6, bh: 1.65, bd: 3.9, rw: 3.3, rh: 1.1 },
      { y: 7.75, bw: 2.4, bh: 1.45, bd: 2.6, rw: 2.4, rh: 1.25 },
    ];
    for (const tr of tiers) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(tr.bw, tr.bh, tr.bd), m.crimson);
      body.position.set(0, tr.y, -1.6);
      const win = new THREE.Mesh(new THREE.BoxGeometry(tr.bw + 0.14, tr.bh * 0.48, tr.bd * 0.72), m.warmGlow);
      win.position.set(0, tr.y, -1.6);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(tr.rw, tr.rh, 4), m.obsidian);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(0, tr.y + tr.bh * 0.5 + tr.rh * 0.45, -1.6);
      const roofGold = new THREE.Mesh(new THREE.BoxGeometry(tr.rw * 1.42, 0.16, tr.rw * 1.42), m.goldBright);
      roofGold.position.set(0, tr.y + tr.bh * 0.5 + 0.08, -1.6);
      group.add(body, win, roof, roofGold);
    }
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.24, 2.2, 6), m.goldBright);
    finial.position.set(0, 10.2, -1.6);
    const finialJade = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), m.jade);
    finialJade.position.set(0, 11.4, -1.6);
    group.add(finial, finialJade);

    // 8 Hanging Glowing Palace Lanterns along armored side galleries + Twin Jade Turbines!
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -4.6 + i * 2.4;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.16), m.gold);
        arm.position.set(sx * 3.85, 3.05, z);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), m.warmGlow);
        lantern.scale.set(0.85, 1.35, 0.85);
        lantern.position.set(sx * 4.25, 2.55, z);
        group.add(arm, lantern);
      }

      const armT = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 1.2), m.obsidian);
      armT.position.set(sx * 4.0, 1.75, -2.6);
      const t = createHeavyRuneTurbine(1.60, m.obsidian, m.goldBright, m.jade);
      t.pod.position.set(sx * 5.25, 1.8, -2.8);
      rotors.push(t.rotor);
      group.add(armT, t.pod);
    }

    // Giant Spinning Jade Halo Ring beneath the Armored Keel!
    const jadeHalo = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 34), m.jade);
    jadeHalo.rotation.x = Math.PI * 0.5;
    jadeHalo.position.set(0, -0.95, -0.6);
    const goldHalo = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.14, 8, 28), m.goldBright);
    goldHalo.rotation.x = Math.PI * 0.5;
    goldHalo.position.set(0, -1.2, -0.6);
    group.add(jadeHalo, goldHalo);
    spinRings.push({ obj: jadeHalo, axis: 'z', speed: 1.05 }, { obj: goldHalo, axis: 'z', speed: -1.45 });

    // Fore & Aft Imperial Dragon-Cloud Sails
    for (const ms of [
      { z: 4.1, h: 9.2, sw: 5.8, sh: 5.8, sy: 6.9 },
      { z: -5.4, h: 7.4, sw: 4.4, sh: 4.4, sy: 6.2 },
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, ms.h, 8), m.goldBright);
      pole.position.set(0, 2.5 + ms.h * 0.5, ms.z);
      const sail = createGrandBillowingSail(ms.sw, ms.sh, ms.sy, ms.z + 0.25, sailMat, m.goldBright, 0.70);
      group.add(pole, sail);
      sails.push(sail);
    }

    trailSpecs = [
      { offset: new THREE.Vector3(-5.25, 1.8, -3.9), width: 1.25, color: '#4ef0b4' },
      { offset: new THREE.Vector3(5.25, 1.8, -3.9), width: 1.25, color: '#4ef0b4' },
      { offset: new THREE.Vector3(0, 1.6, -7.8), width: 0.9, color: '#ff6e64' },
    ];
    transferOrigin = new THREE.Vector3(0, 5.2, -1.6);
  }

  // Micro-scale Titan Dreadnought Details (multi-deck cabin portholes, deck lanterns & ventral cloud-lift glow!)
  // Gives instant human-scale perspective so the 2x ship reads as a truly colossal 32m mothership!
  const portHoleGeo = new THREE.BoxGeometry(0.14, 0.20, 0.26);
  const stanchionGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.42, 4);
  const beaconGeo = new THREE.OctahedronGeometry(0.22, 0);
  const navRedMat = new THREE.MeshBasicMaterial({ color: '#ff6c5c' });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: '#4ef2b8' });
  ownedMaterials.push(navRedMat, navGreenMat);

  for (const sx of [-1, 1]) {
    // Two finely spaced horizontal decks of tiny warm illuminated cabin portholes along both flanks!
    for (let p = 0; p < 8; p++) {
      const pz = -4.8 + p * 1.32;
      const taperX = 2.75 - Math.abs(pz) * 0.14;
      for (const py of [1.18, 1.82]) {
        const porthole = new THREE.Mesh(portHoleGeo, m.warmGlow);
        porthole.position.set(sx * taperX, py, pz);
        group.add(porthole);
      }
      // Fine deck guardrail stanchion along the gunwale
      const post = new THREE.Mesh(stanchionGeo, m.goldBright);
      post.position.set(sx * (taperX + 0.18), 2.78, pz);
      group.add(post);
    }
    // Port (crimson) & Starboard (emerald) wingtip navigation beacons
    const navLamp = new THREE.Mesh(beaconGeo, sx < 0 ? navRedMat : navGreenMat);
    navLamp.position.set(sx * 4.85, 2.7, -2.5);
    group.add(navLamp);
  }
  // Ventral cloud-skimming aether-keel glow strip illuminating mist right under the Titan!
  const keelGlow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 9.6), m.cyan);
  keelGlow.position.set(0, -0.58, 0);
  group.add(keelGlow);

  const trails = trailSpecs.map((t) => createRibbonTrail(t.offset, t.width * 1.38, t.color));

  return {
    spec,
    group,
    rotors,
    spinRings,
    oars,
    sails,
    trails,
    mooringAnchors,
    transferOrigin,
    accentColor: new THREE.Color(spec.accent),
    phase: Math.random() * Math.PI * 2,
    sailTextures,
    ownedMaterials,
  };
}

/**
 * Grand Rear Bifrost-Inspired Sky-Pier & 6-Civilization Sovereign Fleet Controller!
 * - Placed strictly behind MONUMENT_Keraton_Induk (z = +47.2 .. +90.0, y = 9.48)
 * - Single centered Grand Berth right in front of the Bifrost Terminal Archway (x = 0, z = +102.0)
 * - Randomized per-session ship order (1 huge flagship at a time, calm majestic cadence)
 * - Purely organic display (zero click/HUD clutter)
 */
export class SovereignFleet {
  readonly root = new THREE.Group();

  private sharedMats: SharedSovereignMats;
  private ships = new Map<SovereignShipId, SovereignShipRuntime>();
  private centerBerth: BerthSlot;
  private shipQueue: SovereignShipId[] = [];
  private lastShipId: SovereignShipId | undefined;

  private bifrostDeckMat: THREE.ShaderMaterial;
  private pierCrystalRings: THREE.Object3D[] = [];
  private runwayPulse = 0;
  private activePierAccent = new THREE.Color('#6ef2ff');
  private targetPierAccent = new THREE.Color('#6ef2ff');
  private moodBrightness = 1.0;

  private transferOrbs: TransferOrb[] = [];
  private escorts: EscortSkiff[] = [];
  private orbGeo: THREE.OctahedronGeometry;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(initialMood: TimeMood) {
    this.sharedMats = {
      obsidian: new THREE.MeshBasicMaterial({ color: '#172133' }),
      armorIron: new THREE.MeshBasicMaterial({ color: '#27364d' }),
      armorSteel: new THREE.MeshBasicMaterial({ color: '#3b5170' }),
      teakDark: new THREE.MeshBasicMaterial({ color: '#472a1c' }),
      teakRich: new THREE.MeshBasicMaterial({ color: '#6b4029' }),
      deckWood: new THREE.MeshBasicMaterial({ color: '#a88156' }),
      marble: new THREE.MeshBasicMaterial({ color: '#e8e2d5' }),
      marbleWarm: new THREE.MeshBasicMaterial({ color: '#cfc4af' }),
      bronze: new THREE.MeshBasicMaterial({ color: '#8f6236' }),
      gold: new THREE.MeshBasicMaterial({ color: '#d9ae54' }),
      goldBright: new THREE.MeshBasicMaterial({ color: '#f5d27a' }),
      crimson: new THREE.MeshBasicMaterial({ color: '#6b1c28' }),
      slateBlue: new THREE.MeshBasicMaterial({ color: '#203b60' }),
      cyan: new THREE.MeshBasicMaterial({ color: '#6ef2ff' }),
      jade: new THREE.MeshBasicMaterial({ color: '#4ef0b4' }),
      warmGlow: new THREE.MeshBasicMaterial({ color: '#ffd378' }),
      pearl: new THREE.MeshBasicMaterial({ color: '#f2fbff' }),
      turquoise: new THREE.MeshBasicMaterial({ color: '#4ce8d4' }),
      shieldFace: new THREE.MeshBasicMaterial({ color: '#2b587a' }),
    };

    this.orbGeo = new THREE.OctahedronGeometry(0.42, 0);
    this.disposables.push(this.orbGeo);

    this.bifrostDeckMat = this.buildGrandBifrostPier();
    this.setMood(initialMood);

    // Build all 6 heavily-armored fantasy civilization ships
    for (const spec of SOVEREIGN_SPECS) {
      const runtime = buildSovereignShip(spec, this.sharedMats);
      runtime.group.visible = false;
      this.root.add(runtime.group);
      for (const tr of runtime.trails) {
        tr.mesh.visible = false;
        this.root.add(tr.mesh);
      }
      this.ships.set(spec.id, runtime);
    }

    // Build single centered Grand Berth right in front of the lowered obsidian-gold Bifrost Archway!
    this.centerBerth = this.createCenterBerth();

    // Build 2 tiny agile Escort Skiffs flanking the colossal 2x Titan (dramatic scale contrast!)
    this.buildEscortSkiffs();

    // Fresh random ship order every browser session!
    this.shipQueue = shuffleShipIds();
    const firstId = this.shipQueue.shift();
    if (firstId) {
      this.lastShipId = firstId;
      // Start mid-approach so visitor immediately witnesses the random session Titan gliding into berth!
      this.launchShipIntoBerth(this.centerBerth, firstId, 0.36);
    }
  }

  private buildEscortSkiffs(): void {
    const m = this.sharedMats;
    for (const side of [-1, 1] as const) {
      const g = new THREE.Group();
      g.scale.setScalar(1.12);

      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.2, 4), m.armorIron);
      hull.rotation.x = Math.PI * 0.5;
      hull.scale.set(1.0, 0.65, 1.0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 2.6), m.goldBright);
      trim.position.set(0, 0.28, -0.1);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 1.05), m.warmGlow);
      canopy.position.set(0, 0.34, -0.15);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.10, 0.62), m.gold);
      wing.position.set(0, 0.08, -0.25);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), m.cyan);
      core.position.set(0, 0.10, -1.85);

      const rotor = new THREE.Group();
      rotor.position.set(0, 0.10, -1.68);
      rotor.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 12), m.goldBright),
        new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.05), m.cyan)
      );

      g.add(hull, trim, canopy, wing, core, rotor);
      g.visible = false;
      this.root.add(g);

      this.escorts.push({
        group: g,
        rotor,
        side,
        curPos: new THREE.Vector3(),
        curYaw: 0,
        initialized: false,
      });
    }
  }

  /**
   * Sculpted Asgardian Bifrost × Pajajaran Grand Rear Sky-Pier (Stepped Drop + Dark Obsidian-Gold Archway!):
   * - Connects flush into rear Summit Deck (z=47.2, y=9.48), descends a grand 9-step staircase to y=5.40,
   *   then extends cleanly to z=95.0 with DARK obsidian-gold pillars so white Logo Majastic 3D stays 100% crisp!
   */
  private buildGrandBifrostPier(): THREE.ShaderMaterial {
    const pier = new THREE.Group();
    const m = this.sharedMats;

    const topY = 9.48;
    const deckY = 5.40;
    const zTopStart = 47.2;
    const zStairStart = 51.0;
    const zStairEnd = 60.0;
    const zEnd = 95.0;
    const flatLen = zEnd - zStairEnd;
    const flatMid = (zStairEnd + zEnd) * 0.5;

    // 1) Upper Keraton Abutment Landing (flush into Summit_Deck at y = 9.48!)
    const abutGeo = new THREE.BoxGeometry(10.6, 1.85, 4.8);
    const abut = new THREE.Mesh(abutGeo, m.armorIron);
    abut.position.set(0, topY - 0.85, zTopStart + 1.9);
    const abutTrim = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.24, 5.1), m.gold);
    abutTrim.position.set(0, topY + 0.08, zTopStart + 1.9);
    pier.add(abut, abutTrim);
    this.disposables.push(abutGeo);

    // Grand 9-Step Obsidian & Gold Descending Staircase (z = 51.0 -> 60.0, y = 9.48 -> 5.40!)
    const stairSteps = 9;
    const stepD = (zStairEnd - zStairStart) / stairSteps;
    const stepH = (topY - deckY) / stairSteps;
    for (let i = 0; i < stairSteps; i++) {
      const sy = topY - (i + 0.5) * stepH;
      const sz = zStairStart + (i + 0.5) * stepD;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(7.6, stepH + 0.9, stepD + 0.12), m.obsidian);
      tread.position.set(0, sy - 0.45, sz);
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 0.18), m.goldBright);
      nosing.position.set(0, sy + stepH * 0.45, sz + stepD * 0.45);
      pier.add(tread, nosing);
    }
    // Sloped obsidian-gold stair cheek balustrades flanking the descent
    const stairLen = Math.hypot(zStairEnd - zStairStart, topY - deckY);
    const stairAngle = Math.atan2(topY - deckY, zStairEnd - zStairStart);
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, stairLen + 0.6), m.armorIron);
      cheek.position.set(sx * 3.35, (topY + deckY) * 0.5 + 0.25, (zStairStart + zStairEnd) * 0.5);
      cheek.rotation.x = stairAngle;
      const cheekGold = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, stairLen + 0.6), m.goldBright);
      cheekGold.position.set(sx * 3.65, (topY + deckY) * 0.5 + 0.88, (zStairStart + zStairEnd) * 0.5);
      cheekGold.rotation.x = stairAngle;
      pier.add(cheek, cheekGold);
    }

    // 2) Lowered Heavy Armored Obsidian-Basalt Bridge Foundation Spine (z = 60.0 -> 95.0, y = 5.40!)
    const spineGeo = new THREE.BoxGeometry(8.0, 1.45, flatLen);
    const spine = new THREE.Mesh(spineGeo, m.obsidian);
    spine.position.set(0, deckY - 0.76, flatMid);
    pier.add(spine);
    this.disposables.push(spineGeo);

    // Tapered under-bridge armored keel arches & 3 floating crystal levitation pylons!
    for (const uz of [65.0, 77.5, 89.5]) {
      const cradle = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 0.65, 5.4, 6), m.armorIron);
      cradle.position.set(0, deckY - 3.8, uz);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 6, 18), m.gold);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, deckY - 1.9, uz);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), m.cyan);
      crystal.scale.set(0.85, 1.55, 0.85);
      crystal.position.set(0, deckY - 7.2, uz);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.09, 6, 20), m.cyan);
      halo.rotation.x = Math.PI * 0.5;
      halo.position.set(0, deckY - 6.0, uz);
      pier.add(cradle, collar, crystal, halo);
      this.pierCrystalRings.push(halo);
    }

    // 3) Flowing Prismatic Bifrost Shader Deck right down the lowered causeway!
    const deckShader = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color('#6ef2ff') },
        uRunwayPulse: { value: 0 },
        uMoodBright: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uAccent;
        uniform float uRunwayPulse;
        uniform float uMoodBright;
        varying vec2 vUv;
        void main() {
          float cx = abs(vUv.x - 0.5) * 2.0;
          float flow = vUv.y * 4.5 - uTime * 0.52;
          float band1 = 0.5 + 0.5 * sin(flow * 3.14159 + cx * 2.2);
          float band2 = 0.5 + 0.5 * sin(flow * 6.28318 - cx * 4.0 + 1.3);

          vec3 colCyan = vec3(0.32, 0.86, 0.98);
          vec3 colGold = vec3(0.92, 0.74, 0.38);
          vec3 colIris = vec3(0.60, 0.48, 0.95);

          vec3 prism = mix(colCyan, colGold, band1);
          prism = mix(prism, colIris, band2 * 0.36);
          prism = mix(prism, uAccent, 0.32);

          float chevron = smoothstep(0.84, 0.98, sin((vUv.y * 20.0 - abs(vUv.x - 0.5) * 10.0) * 3.14159));
          float centerLine = exp(-cx * cx * 14.0);
          float edgeTrim = smoothstep(0.82, 0.96, cx);

          float wavePos = fract(uTime * 1.15);
          float runwayWave = exp(-pow((vUv.y - wavePos) * 7.5, 2.0)) * uRunwayPulse;

          vec3 finalCol = prism * (0.64 + centerLine * 0.38) + vec3(1.0, 0.95, 0.84) * (chevron * 0.30 + edgeTrim * 0.38 + runwayWave * 0.95);
          finalCol *= uMoodBright;
          float alpha = clamp(0.86 + runwayWave * 0.14, 0.0, 1.0);
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
    });

    const bifrostGeo = new THREE.PlaneGeometry(5.1, flatLen - 0.4);
    const bifrostMesh = new THREE.Mesh(bifrostGeo, deckShader);
    bifrostMesh.rotation.x = -Math.PI * 0.5;
    bifrostMesh.position.set(0, deckY + 0.04, flatMid);
    pier.add(bifrostMesh);
    this.disposables.push(bifrostGeo, deckShader);

    // 4) Dark Obsidian-Iron & Gold Side Parapets + Glowing Guide Lantern Posts (ZERO bright white wash!)
    for (const sx of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.58, flatLen), m.armorIron);
      curb.position.set(sx * 3.30, deckY + 0.18, flatMid);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, flatLen), m.goldBright);
      rail.position.set(sx * 3.70, deckY + 0.56, flatMid);
      const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, flatLen - 1.0), m.cyan);
      sideGlow.position.set(sx * 3.96, deckY - 0.35, flatMid);
      pier.add(curb, rail, sideGlow);

      for (let pz = 63.0; pz <= 91.0; pz += 7.0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.45, 6), m.obsidian);
        post.position.set(sx * 3.60, deckY + 1.15, pz);
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), m.warmGlow);
        cap.position.set(sx * 3.60, deckY + 2.02, pz);
        pier.add(post, cap);
      }
    }

    // 5) 2 Sculpted Dark Obsidian-Gold Mid-Bridge Sentinel Obelisks
    for (const sx of [-1, 1]) {
      const tower = new THREE.Group();
      tower.position.set(sx * 4.55, deckY - 0.2, 76.0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.25, 1.6, 6), m.obsidian);
      base.position.y = 0.8;
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.72, 4.4, 6), m.armorIron);
      obelisk.position.y = 3.7;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.11, 6, 18), m.goldBright);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 5.3;
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), m.cyan);
      beacon.position.y = 6.4;
      tower.add(base, obelisk, ring, beacon);
      pier.add(tower);
      this.pierCrystalRings.push(ring);
    }

    // 6) Grand DARK OBSIDIAN & GOLD Bifrost Terminal Archway at Pier Tip (z = 94.2, lower & crisp contrast!)
    const gate = new THREE.Group();
    gate.position.set(0, deckY, zEnd - 0.8);

    const termDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 4.8, 1.6, 8), m.obsidian);
    termDeck.position.y = -0.72;
    const termRing = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.22, 8, 24), m.goldBright);
    termRing.rotation.x = Math.PI * 0.5;
    termRing.position.y = 0.12;
    gate.add(termDeck, termRing);

    for (const sx of [-1, 1]) {
      // Dark obsidian-iron pillars with gilded armor bands -> ZERO white-on-white clash behind Logo Majastic!
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 7.2, 1.65), m.obsidian);
      pillar.position.set(sx * 4.4, 3.6, 0);
      const armor = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.2, 1.85), m.armorIron);
      armor.position.set(sx * 4.4, 1.1, 0);
      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.34, 1.82), m.goldBright);
      goldBand.position.set(sx * 4.4, 6.8, 0);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.2, 4), m.gold);
      spire.position.set(sx * 4.4, 8.3, 0);
      gate.add(pillar, armor, goldBand, spire);
    }

    // Sleek sculpted golden Bifrost Crown Arch spanning both obsidian pillars (world crown y ≈ 15.2, well below Logo!)
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = Math.PI * (1 - t);
      archPts.push(new THREE.Vector3(Math.cos(a) * 4.4, 6.7 + Math.sin(a) * 3.1, 0));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    gate.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.38, 8, false), m.goldBright));
    gate.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.14, 6, false), m.cyan));

    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), m.cyan);
    crownGem.position.set(0, 10.5, 0);
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.11, 8, 24), m.goldBright);
    crownHalo.position.set(0, 10.5, 0);
    gate.add(crownGem, crownHalo);
    this.pierCrystalRings.push(crownHalo);

    pier.add(gate);
    this.root.add(pier);
    return deckShader;
  }

  /** Creates the single centered Grand Titan Berth skimming above the cloud sea right in front of the lowered Bifrost Archway! */
  private createCenterBerth(): BerthSlot {
    const dockPos = new THREE.Vector3(0, 4.6, 113.5);
    const dockYaw = Math.PI * 0.5; // Broadside 32m hero profile facing +X (East)!

    // Approach: emerges from colossal 36m warp portal deep in the wide-open rear sky horizon (>70m clear of BOTH peaks!)
    const approachCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-42.0, 14.5, 182.0),
      new THREE.Vector3(-32.0, 8.8, 142.0),
      new THREE.Vector3(-16.0, 5.6, 118.0),
      dockPos.clone(),
    ]);

    // Departure: accelerates heavily forward (+X) out into colossal East-Rear horizon warp portal!
    const departCurve = new THREE.CatmullRomCurve3([
      dockPos.clone(),
      new THREE.Vector3(18.0, 5.6, 118.0),
      new THREE.Vector3(34.0, 9.0, 144.0),
      new THREE.Vector3(44.0, 15.0, 186.0),
    ]);

    // Anchor mooring beams straight from the two dark obsidian-gold Bifrost Terminal Archway pillars!
    const pWest = new THREE.Vector3(-4.4, 12.2, 94.2);
    const pEast = new THREE.Vector3(4.4, 12.2, 94.2);

    const makeMooringLine = () => {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const mat = new THREE.LineBasicMaterial({
        color: '#f5d27a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      this.root.add(line);
      this.disposables.push(geo, mat);
      return { line, mat };
    };

    const m1 = makeMooringLine();
    const m2 = makeMooringLine();

    // Luminous central boarding gangway bridging lowered Bifrost Archway tip (z=95) -> docked Titan hull (z=108)!
    const gangGeo = new THREE.PlaneGeometry(3.8, 13.0);
    const gangMat = new THREE.MeshBasicMaterial({
      color: '#6ef2ff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const gangMesh = new THREE.Mesh(gangGeo, gangMat);
    gangMesh.rotation.x = -Math.PI * 0.5;
    gangMesh.position.set(0, 6.2, 101.5);
    gangMesh.visible = false;
    this.root.add(gangMesh);
    this.disposables.push(gangGeo, gangMat);

    return {
      dockPos,
      dockYaw,
      approachCurve,
      departCurve,
      mooringPylons: [pWest, pEast],
      mooringLines: [m1.line, m2.line],
      mooringMats: [m1.mat, m2.mat],
      gangwayBeam: gangMesh,
      gangwayMat: gangMat,
      ship: null,
      state: 'empty',
      stateTime: 0,
      approachDuration: 20.0, // Heavy massive-inertia approach!
      dockDuration: 70.0,     // Serene, unhurried flagship stay
      departDuration: 16.5,   // Weighty ceremonial warp departure
      cooldown: 0,
      entryPortal: null,
      exitPortal: null,
      exitPortalSpawned: false,
      orbSpawnTimer: 1.0,
    };
  }

  private spawnPortalAt(
    pos: THREE.Vector3,
    tangent: THREE.Vector3,
    spec: SovereignSpec,
    duration = 3.4
  ): GrandWarpPortal {
    const portal = createGrandWarpPortal(spec.accent, spec.secondary);
    portal.group.position.copy(pos);
    portal.group.lookAt(pos.clone().add(tangent));
    portal.duration = duration;
    this.root.add(portal.group);
    return portal;
  }

  private disposePortal(p: GrandWarpPortal | null): void {
    if (!p) return;
    this.root.remove(p.group);
    (p.ringOuter.material as THREE.Material).dispose();
    (p.ringInner.material as THREE.Material).dispose();
    p.diskMat.dispose();
  }

  private launchShipIntoBerth(berth: BerthSlot, id: SovereignShipId, initialFrac = 0): void {
    const ship = this.ships.get(id);
    if (!ship) return;

    berth.ship = ship;
    berth.state = 'approaching';
    berth.stateTime = initialFrac * berth.approachDuration;
    berth.exitPortalSpawned = false;
    berth.orbSpawnTimer = 0.8;

    ship.group.visible = true;
    for (const tr of ship.trails) {
      tr.initialized = false;
      tr.mesh.visible = true;
    }

    const startPos = berth.approachCurve.getPointAt(0.04);
    const startTan = berth.approachCurve.getTangentAt(0.04).normalize();
    this.disposePortal(berth.entryPortal);
    if (initialFrac < 0.25) {
      // Stays 100% open until the entire 32m Titan + escorts clear the portal, then closes behind the stern!
      berth.entryPortal = this.spawnPortalAt(startPos, startTan, ship.spec, 6.4);
    }

    // Orient ship right away along curve at full 2x Titan scale!
    const t = Math.min(initialFrac, 0.99);
    const pos = berth.approachCurve.getPointAt(t);
    const tan = berth.approachCurve.getTangentAt(t).normalize();
    ship.group.position.copy(pos);
    ship.group.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
    ship.group.scale.setScalar((initialFrac < 0.12 ? 0.04 : 1.0) * TITAN_SCALE);

    for (const esc of this.escorts) {
      esc.initialized = false;
      esc.group.visible = true;
    }
  }

  private updatePortal(p: GrandWarpPortal, elapsed: number, dt: number): boolean {
    p.age += dt;
    const t = p.age / p.duration;
    if (t >= 1) return false;
    // Crisp bloom open (0..16%), LONG full-open hold while 32m Titan passes through (16..82%), clean collapse (82..100%)!
    const open = t < 0.16 ? t / 0.16 : t > 0.82 ? (1 - t) / 0.18 : 1.0;
    const ease = open * open * (3 - 2 * open);
    p.group.scale.setScalar(Math.max(0.01, ease));
    p.ringOuter.rotation.z += dt * 1.1;
    p.ringInner.rotation.z -= dt * 1.85;
    p.shardRing.rotation.z += dt * 0.75;
    p.diskMat.uniforms.uTime.value = elapsed;
    p.diskMat.uniforms.uAlpha.value = ease;
    return true;
  }

  private updateTrails(ship: SovereignShipRuntime, visibleScale: number, active: boolean): void {
    const tmpWorld = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    for (const tr of ship.trails) {
      if (!active) {
        tr.mesh.visible = false;
        tr.initialized = false;
        continue;
      }
      tr.mesh.visible = true;
      tmpWorld.copy(tr.localOffset).multiplyScalar(ship.group.scale.x);
      tmpWorld.applyQuaternion(ship.group.quaternion).add(ship.group.position);

      if (!tr.initialized) {
        for (const h of tr.history) h.copy(tmpWorld);
        tr.initialized = true;
      } else {
        for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
          tr.history[i].copy(tr.history[i - 1]);
        }
        tr.history[0].copy(tmpWorld);
      }

      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        const cur = tr.history[i];
        const prev = i > 0 ? tr.history[i - 1] : cur;
        const next = i < TRAIL_SEGMENTS - 1 ? tr.history[i + 1] : cur;
        tmpDir.subVectors(prev, next);
        if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 0, 1);
        tmpDir.normalize();
        tmpSide.crossVectors(tmpDir, up).normalize();

        const frac = 1 - i / (TRAIL_SEGMENTS - 1);
        const halfW = tr.baseWidth * frac * visibleScale;

        const vIdx = i * 2 * 3;
        tr.positions[vIdx] = cur.x - tmpSide.x * halfW;
        tr.positions[vIdx + 1] = cur.y - tmpSide.y * halfW;
        tr.positions[vIdx + 2] = cur.z - tmpSide.z * halfW;
        tr.positions[vIdx + 3] = cur.x + tmpSide.x * halfW;
        tr.positions[vIdx + 4] = cur.y + tmpSide.y * halfW;
        tr.positions[vIdx + 5] = cur.z + tmpSide.z * halfW;

        const fade = frac * frac * visibleScale;
        const cIdx = i * 2 * 3;
        tr.colors[cIdx] = tr.colorHead.r * fade;
        tr.colors[cIdx + 1] = tr.colorHead.g * fade;
        tr.colors[cIdx + 2] = tr.colorHead.b * fade;
        tr.colors[cIdx + 3] = tr.colorHead.r * fade;
        tr.colors[cIdx + 4] = tr.colorHead.g * fade;
        tr.colors[cIdx + 5] = tr.colorHead.b * fade;
      }

      (tr.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (tr.mesh.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  /** Spawns a luminous aether-cargo orb gliding from the centered 2x Titan up the lowered Bifrost bridge & stairs into Keraton! */
  private spawnTransferOrb(berth: BerthSlot): void {
    const ship = berth.ship;
    if (!ship || this.transferOrbs.length >= 12) return;

    const start = ship.transferOrigin.clone().applyMatrix4(ship.group.matrixWorld);
    const archGate = new THREE.Vector3((Math.random() - 0.5) * 1.4, 7.4, 94.2);
    const midBridge = new THREE.Vector3((Math.random() - 0.5) * 1.0, 6.9, 72.0);
    const stairTop = new THREE.Vector3(0, 10.6, 51.0);
    const endKeraton = new THREE.Vector3(0, 11.4, 45.0);

    const curve = new THREE.CatmullRomCurve3([start, archGate, midBridge, stairTop, endKeraton]);
    const mat = new THREE.MeshBasicMaterial({
      color: ship.spec.accent,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.orbGeo, mat);
    mesh.position.copy(start);
    this.root.add(mesh);
    this.transferOrbs.push({
      mesh,
      mat,
      curve,
      progress: 0,
      speed: 0.19 + Math.random() * 0.04,
    });
  }

  private setMooringVisuals(berth: BerthSlot, opacity: number, ship: SovereignShipRuntime | null): void {
    const show = opacity > 0.01 && ship !== null;
    berth.gangwayBeam.visible = show;
    berth.gangwayMat.opacity = opacity * 0.28;
    if (ship) {
      berth.gangwayMat.color.copy(ship.accentColor);
    }

    for (let i = 0; i < 2; i++) {
      const line = berth.mooringLines[i];
      const mat = berth.mooringMats[i];
      line.visible = show;
      mat.opacity = opacity * 0.85;
      if (show && ship) {
        const pylon = berth.mooringPylons[i];
        const hullAnchor = new THREE.Vector3(
          ship.group.position.x + (i === 0 ? -9.6 : 9.6),
          ship.group.position.y + 4.4,
          ship.group.position.z - 5.4
        );
        const posAttr = line.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, pylon.x, pylon.y, pylon.z);
        posAttr.setXYZ(1, hullAnchor.x, hullAnchor.y, hullAnchor.z);
        posAttr.needsUpdate = true;
      }
    }
  }

  private animateShipComponents(
    ship: SovereignShipRuntime,
    elapsed: number,
    dt: number,
    isDocked: boolean,
    reducedMotion: boolean
  ): void {
    if (reducedMotion) return;
    const rotorSpeed = isDocked ? 2.1 : 8.8;
    for (let i = 0; i < ship.rotors.length; i++) {
      ship.rotors[i].rotation.z += dt * rotorSpeed * (i % 2 === 0 ? 1 : -1);
    }
    for (const sr of ship.spinRings) {
      const mult = isDocked ? 0.55 : 1.0;
      sr.obj.rotation[sr.axis] += dt * sr.speed * mult;
    }
    for (const oar of ship.oars) {
      // Rhythmic Olympian aether-rowing while flying, calm feathering while docked!
      const amp = isDocked ? 0.08 : 0.34;
      const freq = isDocked ? 1.1 : 3.2;
      oar.obj.rotation.y = Math.sin(elapsed * freq + oar.phase) * amp * oar.side;
      oar.obj.rotation.z = Math.cos(elapsed * freq + oar.phase) * (amp * 0.45) * oar.side;
    }
    for (const sail of ship.sails) {
      sail.rotation.y = Math.sin(elapsed * (isDocked ? 0.7 : 1.35) + ship.phase) * (isDocked ? 0.035 : 0.065);
    }
  }

  private updateBerth(berth: BerthSlot, elapsed: number, dt: number, reducedMotion: boolean): void {
    if (berth.entryPortal && !this.updatePortal(berth.entryPortal, elapsed, dt)) {
      this.disposePortal(berth.entryPortal);
      berth.entryPortal = null;
    }
    if (berth.exitPortal && !this.updatePortal(berth.exitPortal, elapsed, dt)) {
      this.disposePortal(berth.exitPortal);
      berth.exitPortal = null;
    }

    if (berth.state === 'empty') {
      this.setMooringVisuals(berth, 0, null);
      if (reducedMotion) return;
      berth.cooldown -= dt;
      if (berth.cooldown <= 0) {
        if (this.shipQueue.length === 0) {
          this.shipQueue = shuffleShipIds(this.lastShipId);
        }
        const nextId = this.shipQueue.shift();
        if (nextId) {
          this.lastShipId = nextId;
          this.launchShipIntoBerth(berth, nextId, 0);
        }
      }
      return;
    }

    const ship = berth.ship;
    if (!ship) return;

    const isDocked = berth.state === 'docked';
    const isPreDepart = isDocked && berth.stateTime >= berth.dockDuration - 3.2;
    this.animateShipComponents(ship, elapsed, dt, isDocked && !isPreDepart, reducedMotion);

    if (berth.state === 'approaching') {
      if (!reducedMotion) berth.stateTime += dt;
      const u = THREE.MathUtils.clamp(berth.stateTime / berth.approachDuration, 0, 1);
      // Wait briefly (~0.04) while entry portal blooms open, then glide smoothly out with cubic ease-out deceleration!
      const moveU = THREE.MathUtils.clamp((u - 0.03) / 0.97, 0, 1);
      const easedT = 0.03 + (1 - Math.pow(1 - moveU, 2.5)) * 0.97;
      const pos = berth.approachCurve.getPointAt(easedT);
      const tan = berth.approachCurve.getTangentAt(Math.min(easedT, 0.995)).normalize();
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 0.9 + ship.phase) * 0.25;

      ship.group.position.set(pos.x, pos.y + bob, pos.z);
      // Smoothly straighten yaw to broadside dockYaw (+X) as ship settles before the Bifrost Archway
      const curveYaw = Math.atan2(tan.x, tan.z);
      const alignBlend = THREE.MathUtils.smoothstep(u, 0.72, 1.0);
      ship.group.rotation.y = THREE.MathUtils.lerp(curveYaw, berth.dockYaw, alignBlend);
      ship.group.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.7 + ship.phase) * 0.024 * (1 - alignBlend);

      // Emerge right through the open portal disk (easedT = 0.03..0.14) — never popping in thin air!
      const visScale =
        easedT < 0.04 ? 0.02 : easedT < 0.14 ? THREE.MathUtils.lerp(0.04, 1.0, (easedT - 0.04) / 0.10) : 1.0;
      ship.group.visible = easedT >= 0.035;
      ship.group.scale.setScalar(visScale * TITAN_SCALE);
      this.updateTrails(ship, visScale * (1 - alignBlend * 0.85), easedT >= 0.06);
      this.setMooringVisuals(berth, THREE.MathUtils.smoothstep(u, 0.88, 1.0), ship);

      if (u >= 1.0) {
        berth.state = 'docked';
        berth.stateTime = 0;
        this.targetPierAccent.copy(ship.accentColor);
      }
      return;
    }

    if (berth.state === 'docked') {
      if (!reducedMotion) berth.stateTime += dt;
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 0.72 + ship.phase) * 0.34;
      ship.group.position.set(berth.dockPos.x, berth.dockPos.y + bob, berth.dockPos.z);
      ship.group.rotation.set(0, berth.dockYaw, reducedMotion ? 0 : Math.sin(elapsed * 0.54 + ship.phase) * 0.014);
      ship.group.visible = true;
      ship.group.scale.setScalar(TITAN_SCALE);
      this.updateTrails(ship, 0, false);

      const lockIn = THREE.MathUtils.clamp(berth.stateTime / 1.4, 0, 1);
      // Cleanly retract mooring beams & gangway 2.8s before departure while turbines & Bifrost runway spin up!
      const releaseFade = 1 - THREE.MathUtils.smoothstep(berth.stateTime, berth.dockDuration - 3.2, berth.dockDuration - 0.6);
      this.setMooringVisuals(berth, lockIn * releaseFade, ship);

      // Periodic luminous aether-cargo transfer orbs flowing up the Bifrost bridge into Keraton!
      if (!reducedMotion && !isPreDepart) {
        berth.orbSpawnTimer -= dt;
        if (berth.orbSpawnTimer <= 0) {
          this.spawnTransferOrb(berth);
          berth.orbSpawnTimer = 2.8;
        }
      }

      if (berth.stateTime >= berth.dockDuration) {
        berth.state = 'departing';
        berth.stateTime = 0;
        berth.exitPortalSpawned = false;
      }
      return;
    }

    if (berth.state === 'departing') {
      if (!reducedMotion) berth.stateTime += dt;
      const u = THREE.MathUtils.clamp(berth.stateTime / berth.departDuration, 0, 1);
      // Smooth acceleration forward along the departure corridor into the colossal warp vortex!
      const easedT = Math.pow(u, 1.85);
      const pos = berth.departCurve.getPointAt(Math.min(easedT, 0.996));
      const tan = berth.departCurve.getTangentAt(Math.min(easedT, 0.996)).normalize();
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 0.95 + ship.phase) * 0.28;

      ship.group.position.set(pos.x, pos.y + bob, pos.z);
      ship.group.rotation.y = Math.atan2(tan.x, tan.z);
      ship.group.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.8 + ship.phase) * 0.022;
      this.setMooringVisuals(berth, 0, null);

      // Spawn colossal 36m exit warp portal at t=0.95 with EXACT synced duration:
      // Remaining travel = (1 - 0.44) * 16.5 = 9.24s -> portal lasts 11.4s so it stays 100% WIDE OPEN
      // while the Titan physically flies into & dissolves INSIDE the portal, then collapses shut AFTER!
      if (!berth.exitPortalSpawned && u >= 0.44) {
        berth.exitPortalSpawned = true;
        const endPos = berth.departCurve.getPointAt(0.95);
        const endTan = berth.departCurve.getTangentAt(0.95).normalize();
        this.disposePortal(berth.exitPortal);
        const remainingSec = (1 - u) * berth.departDuration;
        berth.exitPortal = this.spawnPortalAt(endPos, endTan, ship.spec, remainingSec + 2.3);
      }

      // Stay FULL 100% size all the way until the ship's prow physically enters the portal plane (easedT = 0.88..0.99)!
      const visScale = easedT > 0.88 ? Math.max(0.03, (0.995 - easedT) / 0.115) : 1.0;
      ship.group.scale.setScalar(visScale * TITAN_SCALE);
      this.updateTrails(ship, visScale * THREE.MathUtils.smoothstep(u, 0.03, 0.20), true);

      if (u >= 1.0) {
        ship.group.visible = false;
        this.updateTrails(ship, 0, false);
        berth.ship = null;
        berth.state = 'empty';
        berth.stateTime = 0;
        berth.cooldown = 28.0;
      }
    }
  }

  /** Animates 2 tiny agile Escort Skiffs flanking the colossal 32m Titan (dramatic scale contrast!) */
  private updateEscorts(berth: BerthSlot, elapsed: number, dt: number, reducedMotion: boolean): void {
    const ship = berth.ship;
    if (!ship || berth.state === 'empty') {
      for (const esc of this.escorts) esc.group.visible = false;
      return;
    }

    const shipVis = ship.group.scale.x / TITAN_SCALE;
    const isDocked = berth.state === 'docked';
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ship.group.rotation.y);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ship.group.rotation.y);

    for (const esc of this.escorts) {
      esc.group.visible = shipVis > 0.08;
      if (!esc.group.visible) continue;

      let goalPos: THREE.Vector3;
      let goalYaw: number;

      if (isDocked && berth.stateTime > 1.8 && berth.stateTime < berth.dockDuration - 3.5) {
        // Serene perimeter patrol circling high around the docked 32m Titan!
        const ang = elapsed * 0.34 + (esc.side > 0 ? 0 : Math.PI);
        const rx = 21.5;
        const rz = 13.5;
        goalPos = new THREE.Vector3(
          berth.dockPos.x + Math.cos(ang) * rx,
          berth.dockPos.y + 11.5 + (esc.side > 0 ? 1.8 : -0.6) + Math.sin(elapsed * 1.4 + esc.side) * 0.55,
          berth.dockPos.z + Math.sin(ang) * rz
        );
        goalYaw = Math.atan2(-Math.sin(ang) * rx, Math.cos(ang) * rz);
      } else {
        // Crisp V-wing escort formation flanking the Titan's prow during approach & warp departure!
        const sideDist = 13.5;
        const fwdDist = 10.5;
        const bob = reducedMotion ? 0 : Math.sin(elapsed * 1.8 + esc.side * 1.4) * 0.45;
        goalPos = ship.group.position
          .clone()
          .addScaledVector(right, esc.side * sideDist * shipVis)
          .addScaledVector(fwd, fwdDist * shipVis)
          .add(new THREE.Vector3(0, (5.2 + esc.side * 0.8) * shipVis + bob, 0));
        goalYaw = ship.group.rotation.y;
      }

      if (!esc.initialized || reducedMotion) {
        esc.curPos.copy(goalPos);
        esc.curYaw = goalYaw;
        esc.initialized = true;
      } else {
        esc.curPos.lerp(goalPos, Math.min(dt * 2.2, 1));
        let dYaw = goalYaw - esc.curYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        esc.curYaw += dYaw * Math.min(dt * 3.0, 1);
      }

      esc.group.position.copy(esc.curPos);
      esc.group.rotation.set(0, esc.curYaw, isDocked ? -0.14 : Math.sin(elapsed * 1.2 + esc.side) * 0.08);
      esc.group.scale.setScalar(1.12 * THREE.MathUtils.clamp(shipVis, 0.1, 1.0));
      if (!reducedMotion) esc.rotor.rotation.z += dt * 12.0;
    }
  }

  setMood(mood: TimeMood): void {
    this.moodBrightness = mood === 'day' ? 1.06 : mood === 'dusk' ? 1.02 : mood === 'dawn' ? 0.98 : 0.94;
    this.bifrostDeckMat.uniforms.uMoodBright.value = this.moodBrightness;
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    this.updateBerth(this.centerBerth, elapsed, dt, reducedMotion);
    this.updateEscorts(this.centerBerth, elapsed, dt, reducedMotion);

    // Animate Bifrost pier prismatic shader & departure runway light-wave (ignites 3s BEFORE departure as warning!)
    const preDepartPulse =
      this.centerBerth.state === 'docked' && this.centerBerth.stateTime >= this.centerBerth.dockDuration - 3.2;
    const pulseGoal = this.centerBerth.state === 'departing' || preDepartPulse ? 1.0 : 0.0;
    this.runwayPulse += (pulseGoal - this.runwayPulse) * Math.min(dt * 3.0, 1);
    this.activePierAccent.lerp(this.targetPierAccent, Math.min(dt * 1.4, 1));

    this.bifrostDeckMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
    this.bifrostDeckMat.uniforms.uRunwayPulse.value = this.runwayPulse;
    this.bifrostDeckMat.uniforms.uAccent.value.copy(this.activePierAccent);

    if (!reducedMotion) {
      for (let i = 0; i < this.pierCrystalRings.length; i++) {
        this.pierCrystalRings[i].rotation.z += dt * (0.65 + (i % 3) * 0.25) * (i % 2 === 0 ? 1 : -1);
      }
    }

    // Update luminous cargo transfer orbs gliding across the Bifrost deck into Keraton Induk!
    for (let i = this.transferOrbs.length - 1; i >= 0; i--) {
      const orb = this.transferOrbs[i];
      if (!reducedMotion) orb.progress += dt * orb.speed;
      if (orb.progress >= 1.0) {
        this.root.remove(orb.mesh);
        orb.mat.dispose();
        this.transferOrbs.splice(i, 1);
      } else {
        const p = orb.curve.getPointAt(orb.progress);
        orb.mesh.position.copy(p);
        orb.mesh.rotation.y += dt * 3.2;
        const fade = Math.sin(orb.progress * Math.PI);
        orb.mat.opacity = fade * 0.95;
        orb.mesh.scale.setScalar(0.55 + fade * 0.55);
      }
    }
  }

  dispose(): void {
    this.disposePortal(this.centerBerth.entryPortal);
    this.disposePortal(this.centerBerth.exitPortal);

    for (const orb of this.transferOrbs) {
      this.root.remove(orb.mesh);
      orb.mat.dispose();
    }
    this.transferOrbs = [];

    for (const ship of this.ships.values()) {
      for (const tex of ship.sailTextures) tex.dispose();
      for (const mat of ship.ownedMaterials) mat.dispose();
      for (const tr of ship.trails) {
        tr.mesh.geometry.dispose();
        (tr.mesh.material as THREE.Material).dispose();
      }
    }

    Object.values(this.sharedMats).forEach((m) => m.dispose());
    for (const d of this.disposables) d.dispose();
  }
}
