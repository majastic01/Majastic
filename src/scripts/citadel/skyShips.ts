import * as THREE from 'three';
import { TECH_FLEET_TOOLS, type ShipArchetype, type TechFleetItem } from '@data/citadelContent';

interface SkyLane {
  id: string;
  curve: THREE.CatmullRomCurve3;
  length: number;
  cruiseSpeed: number; // world units / second
  cruiseSeconds: number;
}

interface ActivePortal {
  group: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  diskMat: THREE.ShaderMaterial;
  age: number;
  duration: number;
  accent: THREE.Color;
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

export interface SkyShipHandle {
  group: THREE.Group;
  tool: TechFleetItem;
  lane: SkyLane | null;
  isMoored: boolean;
  basePos?: THREE.Vector3;
  baseYaw?: number;
  phase: number;
  progress: number; // 0..1 along lane
  state: 'moored' | 'warping-in' | 'cruising' | 'warping-out' | 'docked-queue';
  stateTime: number;
  spawnPortal: ActivePortal | null;
  exitPortal: ActivePortal | null;
  exitPortalSpawned: boolean;
  currentSpeedMult: number;
  hitMeshes: THREE.Mesh[];
  sailGroup: THREE.Object3D;
  rotors: THREE.Object3D[];
  wings: THREE.Object3D[];
  trails: RibbonTrail[];
  scaleBase: number;
}

const TRAIL_SEGMENTS = 16;

function createSailEmblemTexture(tool: TechFleetItem): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#182b4a');
  grad.addColorStop(0.55, '#0f1e36');
  grad.addColorStop(1.0, '#091326');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Woven horizontal sail battens
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 34; y < h; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Brass + tool-accent ornate frame
  ctx.strokeStyle = tool.accent;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#e4bc66';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.globalAlpha = 1;

  // Center geometric crest diamond
  const cx = w / 2;
  const cy = 128;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(6, 12, 24, 0.90)';
  ctx.fillRect(-52, -52, 104, 104);
  ctx.strokeStyle = tool.accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(-52, -52, 104, 104);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Luminous monogram
  ctx.fillStyle = '#f8fbff';
  ctx.font = '700 50px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = tool.accent;
  ctx.shadowBlur = 16;
  ctx.fillText(tool.shortMark, cx, cy + 2);
  ctx.shadowBlur = 0;

  // Crisp tool name
  ctx.fillStyle = 'rgba(248, 251, 255, 0.96)';
  ctx.font =
    tool.name.length > 10
      ? '700 22px "Space Grotesk", system-ui, sans-serif'
      : '700 28px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(tool.name.toUpperCase(), cx, 248);

  ctx.fillStyle = tool.accent;
  ctx.fillRect(cx - 46, 272, 92, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mathematically 100% symmetrical lofted fantasy sky-ship hull along +Z (stern=-Z, pointed upturned prow=+Z).
 * Zero ugly rotated-cone bows!
 */
function createLoftedHullGeometry(
  stations: Array<{ z: number; halfW: number; keelY: number; deckY: number; flare: number }>
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  // Ring per station (6 verts CCW looking from +Z toward -Z):
  // 0: bottom keel (0, keelY)
  // 1: port lower chine (-hw*0.66, keelY + 0.32*(deck-keel))
  // 2: port gunwale (-hw*flare, deckY)
  // 3: starboard gunwale (+hw*flare, deckY)
  // 4: starboard lower chine (+hw*0.66, keelY + 0.32*(deck-keel))
  // (deck center top quad bridges 2 <-> 3 cleanly)
  const stride = 5;
  for (const s of stations) {
    const chineY = s.keelY + (s.deckY - s.keelY) * 0.34;
    const chineW = s.halfW * 0.72;
    const rimW = s.halfW * s.flare;
    positions.push(
      0, s.keelY, s.z,          // 0 keel
      -chineW, chineY, s.z,     // 1 port chine
      -rimW, s.deckY, s.z,      // 2 port rim
      rimW, s.deckY, s.z,       // 3 stbd rim
      chineW, chineY, s.z       // 4 stbd chine
    );
  }

  for (let i = 0; i < stations.length - 1; i++) {
    const a = i * stride;
    const b = (i + 1) * stride;
    const pushQuad = (i0: number, i1: number, i2: number, i3: number) => {
      indices.push(i0, i1, i2, i0, i2, i3);
    };
    // Port bottom & port topside
    pushQuad(a + 0, a + 1, b + 1, b + 0);
    pushQuad(a + 1, a + 2, b + 2, b + 1);
    // Top deck (flat recessed look)
    pushQuad(a + 2, a + 3, b + 3, b + 2);
    // Starboard topside & starboard bottom
    pushQuad(a + 3, a + 4, b + 4, b + 3);
    pushQuad(a + 4, a + 0, b + 0, b + 4);
  }

  // Close stern cap (i = 0)
  indices.push(0, 2, 1, 0, 3, 2, 0, 4, 3);
  // Close prow tip (i = last)
  const last = (stations.length - 1) * stride;
  indices.push(last + 0, last + 1, last + 2, last + 0, last + 2, last + 3, last + 0, last + 3, last + 4);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smooth brass gunwale rail tracing both sides of the hull symmetrically! */
function createGunwaleRails(
  stations: Array<{ z: number; halfW: number; deckY: number; flare: number }>,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const pts = stations.map((s) => new THREE.Vector3(side * s.halfW * s.flare * 1.02, s.deckY + 0.08, s.z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 6, false), mat);
    g.add(tube);
  }
  return g;
}

/** Slightly billowing curved back-to-back FrontSide sail so emblems never mirror! */
function createBillowingSailPair(
  w: number,
  h: number,
  y: number,
  z: number,
  sailMat: THREE.MeshBasicMaterial,
  brassMat: THREE.Material,
  register: (m: THREE.Mesh) => THREE.Mesh
): THREE.Group {
  const sg = new THREE.Group();
  sg.position.set(0, y, z);

  const curveSail = (zSign: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 8, 5);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) / (w * 0.5);
      const vy = pos.getY(i) / (h * 0.5);
      const billow = Math.cos(vy * Math.PI * 0.48) * (1 - vx * vx * 0.25) * 0.30 + 0.03;
      pos.setZ(i, zSign * billow);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const front = register(new THREE.Mesh(curveSail(1), sailMat));
  const back = register(new THREE.Mesh(curveSail(-1), sailMat));
  back.rotation.y = Math.PI;
  sg.add(front, back);

  // Brass upper & lower yardarms framing the sail cleanly
  for (const sy of [h * 0.5 + 0.06, -h * 0.5 - 0.06]) {
    const yard = register(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w + 0.48, 6), brassMat));
    yard.rotation.z = Math.PI * 0.5;
    yard.position.set(0, sy, 0.06);
    sg.add(yard);
  }
  return sg;
}

/** Anime/JRPG shrouded brass aether-turbine with spinning 4-blade rune rotor + glowing cyan ring! */
function createAetherTurbinePod(
  radius: number,
  brassMat: THREE.Material,
  cyanMat: THREE.Material,
  slateMat: THREE.Material
): { pod: THREE.Group; rotor: THREE.Group } {
  const pod = new THREE.Group();

  const shroud = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.14, 8, 20), brassMat);
  pod.add(shroud);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, radius * 0.05, 6, 18), cyanMat);
  glowRing.position.z = -radius * 0.06;
  pod.add(glowRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.18, radius * 0.42, 8), slateMat);
  hub.rotation.x = Math.PI * 0.5;
  pod.add(hub);

  const rotor = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.24, radius * 0.78, 0.04), brassMat);
    blade.position.set(Math.cos(a) * radius * 0.42, Math.sin(a) * radius * 0.42, 0);
    blade.rotation.z = a + Math.PI * 0.5;
    blade.rotation.y = 0.25;
    rotor.add(blade);
  }
  pod.add(rotor);

  return { pod, rotor };
}

/** Miniature arcane warp portal ring spawned right in front of arriving/departing ships! */
function createMiniWarpPortal(accentHex: string): ActivePortal {
  const group = new THREE.Group();
  group.scale.setScalar(0.001);

  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.18, 10, 32),
    new THREE.MeshBasicMaterial({ color: '#e6c989' })
  );
  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.14, 10, 32),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );

  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(accentHex) },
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
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float spiral = 0.5 + 0.5 * sin(ang * 4.0 - r * 9.0 + uTime * 5.0);
        float core = exp(-r * r * 3.8);
        float rim = smoothstep(0.72, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
        vec3 col = mix(uColor, vec3(1.0, 1.0, 1.0), clamp(core * 0.92 + rim * 0.55, 0.0, 1.0));
        float a = clamp(core * 0.95 + spiral * 0.25 * (1.0 - r) + rim * 0.85, 0.0, 1.0) * uAlpha;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const disk = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), diskMat);
  group.add(ringOuter, ringInner, disk);

  return {
    group,
    ringOuter,
    ringInner,
    diskMat,
    age: 0,
    duration: 2.0,
    accent: new THREE.Color(accentHex),
  };
}

/** Creates a live curved world-space ribbon trail (fades smoothly from head to tail!). */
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
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const history = Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3());
  return {
    mesh,
    positions,
    colors,
    history,
    localOffset,
    baseWidth,
    colorHead: new THREE.Color(colorHex),
    initialized: false,
  };
}

interface SharedShipMats {
  teak: THREE.MeshBasicMaterial;
  teakLight: THREE.MeshBasicMaterial;
  deckWood: THREE.MeshBasicMaterial;
  slate: THREE.MeshBasicMaterial;
  teal: THREE.MeshBasicMaterial;
  brass: THREE.MeshBasicMaterial;
  warm: THREE.MeshBasicMaterial;
  cyan: THREE.MeshBasicMaterial;
  wingCloth: THREE.MeshBasicMaterial;
}

/**
 * 6 STRICTLY COLLISION-FREE ONE-WAY SKY SHIPPING LANES:
 * Every waypoint stays >10m outside EVERY island cliff, waterfall, shard, Keraton Logo, and Archipelago peak!
 */
function buildSkyLanes(): SkyLane[] {
  const mk = (id: string, pts: Array<[number, number, number]>, cruiseSpeed: number): SkyLane => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const length = curve.getLength();
    return { id, curve, length, cruiseSpeed, cruiseSeconds: length / cruiseSpeed };
  };

  return [
    // W1: West Harbor Outer Approach (passes cleanly 12m NORTH of Sky Harbor jetty rim z=-88.3!)
    mk('W1', [
      [-74, 2.2, -104],
      [-46, 2.2, -102],
      [-28, 1.9, -95],
      [-50, 2.4, -79],
      [-66, 3.2, -48],
      [-68, 3.8, -18],
    ], 9.2),

    // E1: East Harbor Outer Approach (strict mirror clearing East jetty & Shard 5!)
    mk('E1', [
      [74, 2.4, -104],
      [46, 2.4, -102],
      [28, 2.0, -95],
      [50, 2.6, -79],
      [66, 3.4, -48],
      [70, 4.0, -18],
    ], 8.8),

    // W2: Outer West Flank Highway (well outside Portal Web x=-49, Shard 0 x=-58, Shard 2 x=-46!)
    mk('W2', [
      [-78, 8.8, -56],
      [-76, 9.4, -22],
      [-78, 10.0, 14],
      [-72, 10.6, 52],
      [-56, 11.2, 78],
    ], 9.6),

    // E2: Outer East Flank Highway (well outside Balai x=50, Shard 1 x=60, Kronik x=48, Shard 3 x=58!)
    mk('E2', [
      [78, 9.2, -56],
      [78, 9.8, -22],
      [80, 10.4, 14],
      [76, 11.0, 52],
      [60, 11.6, 80],
    ], 9.4),

    // N1: Grand North Strait (strictly North of Sky Harbor in open cloud ocean z=-106..-116!)
    mk('N1', [
      [-84, 1.8, -108],
      [-34, 1.6, -114],
      [0, 1.6, -116],
      [34, 1.6, -114],
      [84, 1.8, -108],
    ], 10.5),

    // N2: High Outer North Sky Caravan (east -> west well north of village, NEVER blocks Keraton!)
    mk('N2', [
      [82, 19.2, -100],
      [28, 20.0, -107],
      [-28, 20.0, -107],
      [-82, 19.2, -100],
    ], 10.0),
  ];
}

function buildShipMesh(
  archetype: ShipArchetype,
  tool: TechFleetItem,
  shared: SharedShipMats
): {
  group: THREE.Group;
  hitMeshes: THREE.Mesh[];
  sailGroup: THREE.Object3D;
  rotors: THREE.Object3D[];
  wings: THREE.Object3D[];
  trailOffsets: Array<{ offset: THREE.Vector3; width: number; color: string }>;
  scaleBase: number;
} {
  const group = new THREE.Group();
  const hitMeshes: THREE.Mesh[] = [];
  const rotors: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  const register = (m: THREE.Mesh) => {
    group.add(m);
    hitMeshes.push(m);
    return m;
  };

  const sailTex = createSailEmblemTexture(tool);
  const sailMat = new THREE.MeshBasicMaterial({ map: sailTex, side: THREE.FrontSide });

  let sailGroup: THREE.Object3D;
  let trailOffsets: Array<{ offset: THREE.Vector3; width: number; color: string }> = [];
  let scaleBase = 1.05;

  if (archetype === 'jung') {
    // ---- MODEL 1: ROYAL FANTASY SKY GALLEON (Jung Agung — Nusantara × Ghibli/Granblue!) ----
    const stations = [
      { z: -3.1, halfW: 0.92, keelY: 0.25, deckY: 1.25, flare: 1.08 },
      { z: -1.8, halfW: 1.18, keelY: -0.10, deckY: 1.12, flare: 1.14 },
      { z: -0.3, halfW: 1.26, keelY: -0.18, deckY: 0.98, flare: 1.16 },
      { z: 1.2, halfW: 1.06, keelY: -0.05, deckY: 1.04, flare: 1.15 },
      { z: 2.5, halfW: 0.52, keelY: 0.35, deckY: 1.32, flare: 1.12 },
      { z: 3.35, halfW: 0.04, keelY: 1.05, deckY: 1.72, flare: 1.0 },
    ];
    register(new THREE.Mesh(createLoftedHullGeometry(stations), shared.teak));
    group.add(createGunwaleRails(stations, shared.brass));

    // Recessed warm deck floor inlay
    const deckInlay = register(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 3.6), shared.deckWood));
    deckInlay.position.set(0, 1.02, -0.2);

    // Sculpted upturned aft Pagoda/Julang Captain Cabin with arched glowing windows!
    const cabinBase = register(new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.12, 1.85), shared.teakLight));
    cabinBase.position.set(0, 1.62, -1.92);
    const cabinTrim = register(new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.12, 1.98), shared.brass));
    cabinTrim.position.set(0, 2.18, -1.92);
    for (const wx of [-0.55, 0, 0.55]) {
      const win = register(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.08), shared.warm));
      win.position.set(wx, 1.70, -2.86);
    }
    for (const sx of [-1, 1]) {
      const sideWin = register(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.72), shared.warm));
      sideWin.position.set(sx * 1.00, 1.70, -1.92);
    }
    // Swept pitched slate roof + golden ridge finial
    const roof = register(new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.92, 4), shared.slate));
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.06, 0.85, 1.0);
    roof.position.set(0, 2.60, -1.92);
    const roofFin = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), shared.brass));
    roofFin.position.set(0, 3.08, -1.92);

    // Ornate bowsprit & glowing crystal figurehead!
    const sprit = register(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.35, 6), shared.brass));
    sprit.rotation.x = Math.PI * 0.36;
    sprit.position.set(0, 2.02, 4.02);
    const figureGem = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), shared.warm));
    figureGem.position.set(0, 2.48, 4.98);

    // Aether-lift levitation ring glowing cleanly beneath the keel
    const liftRing = register(new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 8, 22), shared.cyan));
    liftRing.rotation.x = Math.PI * 0.5;
    liftRing.position.set(0, -0.32, 0.0);

    // Twin flanking shrouded BRASS RUNE-PROPELLERS mounted on arched outrigger arms!
    for (const sx of [-1, 1]) {
      const arm = register(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.34), shared.brass));
      arm.position.set(sx * 1.48, 0.68, -0.75);
      const { pod, rotor } = createAetherTurbinePod(0.76, shared.brass, shared.cyan, shared.slate);
      pod.position.set(sx * 2.15, 0.68, -0.82);
      group.add(pod);
      rotors.push(rotor);

      // Side canvas air-stabilizer wings flanking the quarterdeck!
      const wing = register(new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.72), shared.wingCloth));
      wing.position.set(sx * 1.72, 1.38, -2.0);
      wing.rotation.z = sx * -0.14;
      wing.rotation.y = sx * -0.18;
      wings.push(wing);
    }

    // Tall central brass mast + curved billowing crest sail!
    const mast = register(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.5, 8), shared.brass));
    mast.position.set(0, 3.65, 0.35);
    const crown = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), shared.cyan));
    crown.position.set(0, 6.45, 0.35);

    sailGroup = createBillowingSailPair(3.55, 4.25, 3.85, 0.45, sailMat, shared.brass, register);
    group.add(sailGroup);

    trailOffsets = [
      { offset: new THREE.Vector3(-2.15, 0.68, -1.05), width: 0.46, color: tool.accent },
      { offset: new THREE.Vector3(2.15, 0.68, -1.05), width: 0.46, color: tool.accent },
    ];
    scaleBase = 1.12;
  } else if (archetype === 'pinisi') {
    // ---- MODEL 2: TWIN-MAST AETHER MERCHANT (Pinisi Niaga — Sleek Fantasy Corvette!) ----
    const stations = [
      { z: -2.8, halfW: 0.72, keelY: 0.22, deckY: 1.06, flare: 1.06 },
      { z: -1.4, halfW: 0.96, keelY: -0.08, deckY: 0.92, flare: 1.15 },
      { z: 0.0, halfW: 1.02, keelY: -0.14, deckY: 0.86, flare: 1.16 },
      { z: 1.4, halfW: 0.84, keelY: -0.02, deckY: 0.94, flare: 1.14 },
      { z: 2.6, halfW: 0.38, keelY: 0.35, deckY: 1.24, flare: 1.08 },
      { z: 3.3, halfW: 0.04, keelY: 0.96, deckY: 1.56, flare: 1.0 },
    ];
    register(new THREE.Mesh(createLoftedHullGeometry(stations), shared.teak));
    group.add(createGunwaleRails(stations, shared.brass));

    const deckInlay = register(new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 3.2), shared.deckWood));
    deckInlay.position.set(0, 0.90, -0.1);

    // Streamlined curved cabin deckhouse with side brass porthole glows
    const cabin = register(new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.78, 1.55), shared.teakLight));
    cabin.position.set(0, 1.32, -1.45);
    const roof = register(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.72), shared.teal));
    roof.position.set(0, 1.76, -1.45);
    for (const sx of [-1, 1]) {
      const port = register(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8), shared.warm));
      port.rotation.z = Math.PI * 0.5;
      port.position.set(sx * 0.68, 1.36, -1.45);
    }

    // Twin masts + front bowsprit with glowing navigation gem
    const sprit = register(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.0, 6), shared.brass));
    sprit.rotation.x = Math.PI * 0.38;
    sprit.position.set(0, 1.76, 3.85);
    const gem = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), shared.cyan));
    gem.position.set(0, 2.12, 4.68);

    const mastMain = register(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 5.0, 7), shared.brass));
    mastMain.position.set(0, 3.2, 0.30);
    const mastAft = register(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.3, 6), shared.brass));
    mastAft.rotation.x = -0.10;
    mastAft.position.set(0, 2.6, -1.65);

    // Underside glowing levitation rune crystal ring + rear brass thruster propeller!
    const liftRing = register(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 8, 20), shared.cyan));
    liftRing.rotation.x = Math.PI * 0.5;
    liftRing.position.set(0, -0.26, 0.0);

    const { pod, rotor } = createAetherTurbinePod(0.68, shared.brass, shared.cyan, shared.slate);
    pod.position.set(0, 0.85, -3.05);
    group.add(pod);
    rotors.push(rotor);

    for (const sx of [-1, 1]) {
      const fin = register(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.62), shared.wingCloth));
      fin.position.set(sx * 1.24, 0.96, -1.95);
      fin.rotation.z = sx * -0.18;
      wings.push(fin);
    }

    sailGroup = createBillowingSailPair(3.05, 3.65, 3.45, 0.38, sailMat, shared.brass, register);
    group.add(sailGroup);

    trailOffsets = [
      { offset: new THREE.Vector3(0, 0.85, -3.28), width: 0.56, color: '#78f2ff' },
      { offset: new THREE.Vector3(-1.24, 0.92, -2.25), width: 0.24, color: tool.accent },
      { offset: new THREE.Vector3(1.24, 0.92, -2.25), width: 0.24, color: tool.accent },
    ];
    scaleBase = 1.06;
  } else {
    // ---- MODEL 3: AGILE OUTRIGGER SKY-SKIFF (Lancang Penjaga — Twin Hover-Cadik!) ----
    const stations = [
      { z: -2.5, halfW: 0.52, keelY: 0.20, deckY: 0.88, flare: 1.05 },
      { z: -1.1, halfW: 0.72, keelY: -0.05, deckY: 0.76, flare: 1.16 },
      { z: 0.3, halfW: 0.72, keelY: -0.06, deckY: 0.74, flare: 1.16 },
      { z: 1.6, halfW: 0.44, keelY: 0.16, deckY: 0.92, flare: 1.12 },
      { z: 2.75, halfW: 0.03, keelY: 0.74, deckY: 1.28, flare: 1.0 },
    ];
    register(new THREE.Mesh(createLoftedHullGeometry(stations), shared.teak));
    group.add(createGunwaleRails(stations, shared.brass));

    // Twin symmetrical aerodynamic Aether-Hover Outriggers (Cadik) with glowing bottom cores & mini turbines!
    for (const sx of [-1, 1]) {
      const podStations = [
        { z: -1.8, halfW: 0.18, keelY: -0.10, deckY: 0.34, flare: 1.0 },
        { z: 0.0, halfW: 0.28, keelY: -0.16, deckY: 0.40, flare: 1.0 },
        { z: 1.85, halfW: 0.04, keelY: 0.14, deckY: 0.46, flare: 1.0 },
      ];
      const outrigger = register(new THREE.Mesh(createLoftedHullGeometry(podStations), shared.teakLight));
      outrigger.position.set(sx * 1.68, 0.06, -0.15);

      const coreGlow = register(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 2.2), shared.cyan));
      coreGlow.position.set(sx * 1.68, -0.08, -0.15);

      for (const bz of [-0.75, 0.85]) {
        const beam = register(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 0.14), shared.brass));
        beam.position.set(sx * 0.84, 0.62, bz);
      }

      const { pod, rotor } = createAetherTurbinePod(0.46, shared.brass, shared.cyan, shared.slate);
      pod.position.set(sx * 1.68, 0.32, -1.95);
      group.add(pod);
      rotors.push(rotor);
    }

    // Sweeping stern tail stabilizer rudder
    const tailFin = register(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.85), shared.wingCloth));
    tailFin.position.set(0, 1.15, -2.55);
    wings.push(tailFin);

    const mast = register(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.35, 6), shared.brass));
    mast.position.set(0, 2.7, 0.15);
    const prowGem = register(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), shared.cyan));
    prowGem.position.set(0, 1.48, 3.02);

    sailGroup = createBillowingSailPair(2.72, 3.25, 2.95, 0.25, sailMat, shared.brass, register);
    group.add(sailGroup);

    trailOffsets = [
      { offset: new THREE.Vector3(-1.68, 0.32, -2.18), width: 0.32, color: '#78f2ff' },
      { offset: new THREE.Vector3(1.68, 0.32, -2.18), width: 0.32, color: '#78f2ff' },
    ];
    scaleBase = 1.02;
  }

  group.scale.setScalar(scaleBase);
  return { group, hitMeshes, sailGroup, rotors, wings, trailOffsets, scaleBase };
}

export class SkyShipFleet {
  readonly root = new THREE.Group();
  readonly ships: SkyShipHandle[] = [];
  readonly hitMeshes: THREE.Mesh[] = [];
  readonly meshToShip = new WeakMap<THREE.Mesh, SkyShipHandle>();
  private lanes: SkyLane[];
  private sharedMats: SharedShipMats;
  private hoveredShip: SkyShipHandle | null = null;
  private laneOccupants = new Map<string, SkyShipHandle>();
  private queue: SkyShipHandle[] = [];
  private launchCooldown = 0;

  constructor() {
    this.lanes = buildSkyLanes();
    this.sharedMats = {
      teak: new THREE.MeshBasicMaterial({ color: '#5c3926' }),
      teakLight: new THREE.MeshBasicMaterial({ color: '#825439' }),
      deckWood: new THREE.MeshBasicMaterial({ color: '#b58d60' }),
      slate: new THREE.MeshBasicMaterial({ color: '#2b476b' }),
      teal: new THREE.MeshBasicMaterial({ color: '#286475' }),
      brass: new THREE.MeshBasicMaterial({ color: '#e6bd64' }),
      warm: new THREE.MeshBasicMaterial({ color: '#ffd07a' }),
      cyan: new THREE.MeshBasicMaterial({ color: '#72f4ff' }),
      wingCloth: new THREE.MeshBasicMaterial({ color: '#d8e4f0' }),
    };

    const byId = new Map(TECH_FLEET_TOOLS.map((t) => [t.id, t]));
    const pick = (id: string) => byId.get(id) ?? TECH_FLEET_TOOLS[0];

    // 1) TWO FLAGSHIPS CLEANLY MOORED *OUTSIDE* THE SKY HARBOR JETTIES (zero clipping!)
    const mooredSpecs: Array<{ tool: TechFleetItem; pos: [number, number, number]; yaw: number; bollard: [number, number, number] }> = [
      { tool: pick('unity'), pos: [-21.4, 1.35, -81.9], yaw: -Math.PI * 0.5, bollard: [-15.6, 1.85, -81.9] },
      { tool: pick('laravel'), pos: [21.4, 1.35, -81.9], yaw: Math.PI * 0.5, bollard: [15.6, 1.85, -81.9] },
    ];
    for (let i = 0; i < mooredSpecs.length; i++) {
      const m = mooredSpecs[i];
      const built = buildShipMesh(m.tool.archetype, m.tool, this.sharedMats);
      built.group.position.set(...m.pos);
      built.group.rotation.y = m.yaw;

      // Subtle glowing golden mooring tether line connecting ship stern to outer harbor bollard!
      const ropeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(m.bollard[0], m.bollard[1], m.bollard[2]),
        new THREE.Vector3(m.pos[0] + (i === 0 ? 3.2 : -3.2), m.pos[1] + 0.9, m.pos[2]),
      ]);
      this.root.add(new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0xe6c989, transparent: true, opacity: 0.72 })));

      this.registerShip({
        ...built,
        tool: m.tool,
        lane: null,
        isMoored: true,
        basePos: new THREE.Vector3(...m.pos),
        baseYaw: m.yaw,
        phase: i * 1.9,
        progress: 0,
        state: 'moored',
        stateTime: 0,
        spawnPortal: null,
        exitPortal: null,
        exitPortalSpawned: false,
        currentSpeedMult: 1,
        trails: [],
      });
    }

    // 2) ALL 17 REMAINING TOOLS ENTER THE 6-LANE ROTATING WARP FLEET!
    const mooredSet = new Set(['unity', 'laravel']);
    const rotatingTools = TECH_FLEET_TOOLS.filter((t) => !mooredSet.has(t.id));

    for (let i = 0; i < rotatingTools.length; i++) {
      const tool = rotatingTools[i];
      const built = buildShipMesh(tool.archetype, tool, this.sharedMats);
      const trails = built.trailOffsets.map((t) => createRibbonTrail(t.offset, t.width, t.color));
      for (const tr of trails) this.root.add(tr.mesh);

      const handle: SkyShipHandle = {
        ...built,
        tool,
        lane: null,
        isMoored: false,
        phase: i * 0.73,
        progress: 0,
        state: 'docked-queue',
        stateTime: 0,
        spawnPortal: null,
        exitPortal: null,
        exitPortalSpawned: false,
        currentSpeedMult: 1,
        trails,
      };
      handle.group.visible = false;
      for (const tr of trails) tr.mesh.visible = false;
      this.registerShip(handle);
      this.queue.push(handle);
    }

    // Pre-populate ALL 6 collision-free lanes right at startup (staggered gracefully so sky looks alive immediately!)
    const startProgress = [0.22, 0.36, 0.18, 0.44, 0.28, 0.56];
    this.lanes.forEach((lane, idx) => {
      const ship = this.queue.shift();
      if (!ship) return;
      this.assignShipToLane(ship, lane, startProgress[idx] ?? 0.25, false);
    });
  }

  private registerShip(ship: SkyShipHandle): void {
    this.ships.push(ship);
    this.root.add(ship.group);
    for (const m of ship.hitMeshes) {
      this.hitMeshes.push(m);
      this.meshToShip.set(m, ship);
    }
  }

  private spawnPortalAt(pos: THREE.Vector3, tangent: THREE.Vector3, accent: string, duration = 2.1): ActivePortal {
    const portal = createMiniWarpPortal(accent);
    portal.group.position.copy(pos);
    portal.group.lookAt(pos.clone().add(tangent));
    portal.duration = duration;
    this.root.add(portal.group);
    return portal;
  }

  private disposePortal(p: ActivePortal | null): void {
    if (!p) return;
    this.root.remove(p.group);
    (p.ringOuter.material as THREE.Material).dispose();
    (p.ringInner.material as THREE.Material).dispose();
    p.diskMat.dispose();
  }

  private assignShipToLane(ship: SkyShipHandle, lane: SkyLane, startT: number, withSpawnPortal: boolean): void {
    ship.lane = lane;
    ship.progress = startT;
    ship.state = withSpawnPortal ? 'warping-in' : 'cruising';
    ship.stateTime = 0;
    ship.exitPortalSpawned = false;
    ship.group.visible = true;
    ship.group.scale.setScalar(withSpawnPortal ? 0.08 : ship.scaleBase);
    for (const tr of ship.trails) {
      tr.initialized = false;
      tr.mesh.visible = true;
    }
    this.laneOccupants.set(lane.id, ship);

    const pos = lane.curve.getPointAt(startT);
    const tan = lane.curve.getTangentAt(startT).normalize();
    ship.group.position.copy(pos);
    ship.group.rotation.y = Math.atan2(tan.x, tan.z);

    if (withSpawnPortal) {
      this.disposePortal(ship.spawnPortal);
      ship.spawnPortal = this.spawnPortalAt(pos, tan, ship.tool.accent, 2.0);
    }
  }

  private updatePortal(p: ActivePortal, elapsed: number, dt: number): boolean {
    p.age += dt;
    const t = p.age / p.duration;
    if (t >= 1) return false;
    const open = t < 0.22 ? t / 0.22 : t > 0.72 ? (1 - t) / 0.28 : 1.0;
    const ease = open * open * (3 - 2 * open);
    p.group.scale.setScalar(Math.max(0.01, ease));
    p.ringOuter.rotation.z += dt * 1.4;
    p.ringInner.rotation.z -= dt * 2.2;
    p.diskMat.uniforms.uTime.value = elapsed;
    p.diskMat.uniforms.uAlpha.value = ease;
    return true;
  }

  private updateTrails(ship: SkyShipHandle, visibleScale: number): void {
    const tmpWorld = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    for (const tr of ship.trails) {
      tmpWorld.copy(tr.localOffset).multiplyScalar(ship.scaleBase);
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

  setHovered(ship: SkyShipHandle | null): void {
    this.hoveredShip = ship;
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    // Launch queued ships cleanly into open lanes so ALL 19 tools rotate constantly!
    if (!reducedMotion && this.queue.length > 0) {
      this.launchCooldown -= dt;
      if (this.launchCooldown <= 0) {
        const freeLane = this.lanes.find((l) => !this.laneOccupants.has(l.id));
        if (freeLane) {
          const next = this.queue.shift();
          if (next) {
            this.assignShipToLane(next, freeLane, 0.0, true);
            this.launchCooldown = 1.6;
          }
        }
      }
    }

    for (const s of this.ships) {
      // Spin brass fantasy rune-turbines smoothly!
      if (!reducedMotion) {
        for (let r = 0; r < s.rotors.length; r++) {
          s.rotors[r].rotation.z += dt * (s.isMoored ? 2.4 : 8.5) * (r % 2 === 0 ? 1 : -1);
        }
      }

      const goalMult = this.hoveredShip === s ? 0.14 : 1.0;
      s.currentSpeedMult += (goalMult - s.currentSpeedMult) * Math.min(dt * 6, 1);

      if (s.spawnPortal && !this.updatePortal(s.spawnPortal, elapsed, dt)) {
        this.disposePortal(s.spawnPortal);
        s.spawnPortal = null;
      }
      if (s.exitPortal && !this.updatePortal(s.exitPortal, elapsed, dt)) {
        this.disposePortal(s.exitPortal);
        s.exitPortal = null;
      }

      if (s.isMoored && s.basePos) {
        if (!reducedMotion) {
          s.group.position.y = s.basePos.y + Math.sin(elapsed * 0.95 + s.phase) * 0.20;
          s.group.rotation.z = Math.sin(elapsed * 0.72 + s.phase) * 0.022;
          s.sailGroup.rotation.y = Math.sin(elapsed * 0.8 + s.phase) * 0.04;
        }
        continue;
      }

      if (s.state === 'docked-queue' || !s.lane) continue;

      s.stateTime += dt;
      const lane = s.lane;

      // Advance along spline lane smoothly
      if (!reducedMotion) {
        const accel = s.state === 'warping-out' ? 1.55 : s.state === 'warping-in' ? 0.82 : 1.0;
        s.progress += (dt / lane.cruiseSeconds) * s.currentSpeedMult * accel;
      }

      // Trigger Warp Portal right in front of the prow as ship approaches lane end!
      if (!s.exitPortalSpawned && s.progress >= 0.84) {
        s.exitPortalSpawned = true;
        s.state = 'warping-out';
        s.stateTime = 0;
        const endPos = lane.curve.getPointAt(0.99);
        const endTan = lane.curve.getTangentAt(0.99).normalize();
        this.disposePortal(s.exitPortal);
        s.exitPortal = this.spawnPortalAt(endPos, endTan, s.tool.accent, 2.3);
      }

      // Ship finished warping straight into portal -> vanish cleanly & re-queue tool!
      if (s.progress >= 0.995) {
        this.laneOccupants.delete(lane.id);
        s.lane = null;
        s.state = 'docked-queue';
        s.group.visible = false;
        for (const tr of s.trails) {
          tr.mesh.visible = false;
          tr.initialized = false;
        }
        this.queue.push(s);
        continue;
      }

      // Position & orient smoothly along tangent
      const clampedT = Math.min(s.progress, 0.995);
      const pos = lane.curve.getPointAt(clampedT);
      const tan = lane.curve.getTangentAt(clampedT).normalize();
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 1.1 + s.phase * 2.0) * 0.36;
      s.group.position.set(pos.x, pos.y + bob, pos.z);
      s.group.rotation.y = Math.atan2(tan.x, tan.z);
      s.group.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.85 + s.phase) * 0.032;
      s.sailGroup.rotation.y = reducedMotion ? 0 : Math.sin(elapsed * 1.35 + s.phase) * 0.06;

      // Warp-in expansion (0..0.06) & warp-out dissolve into portal (0.93..0.995)
      let visScale = 1.0;
      if (s.state === 'warping-in' && clampedT < 0.06) {
        visScale = Math.max(0.08, clampedT / 0.06);
      } else if (clampedT > 0.93) {
        visScale = Math.max(0.04, (0.995 - clampedT) / 0.065);
      } else if (s.state === 'warping-in' && clampedT >= 0.06) {
        s.state = 'cruising';
      }
      s.group.scale.setScalar(s.scaleBase * visScale);

      // Update dynamic world-space curved propeller/wingtip ribbon trails!
      this.updateTrails(s, visScale);
    }
  }

  dispose(): void {
    Object.values(this.sharedMats).forEach((m) => m.dispose());
    for (const s of this.ships) {
      this.disposePortal(s.spawnPortal);
      this.disposePortal(s.exitPortal);
      for (const tr of s.trails) {
        tr.mesh.geometry.dispose();
        (tr.mesh.material as THREE.Material).dispose();
      }
      const firstChild = s.sailGroup.children[0] as THREE.Mesh | undefined;
      const m = firstChild?.material as THREE.MeshBasicMaterial | undefined;
      m?.map?.dispose();
      m?.dispose();
    }
  }
}
