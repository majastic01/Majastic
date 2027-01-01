import * as THREE from 'three';
import gsap from 'gsap';
import type { TimeMood } from './CitadelScene';

interface TramLine {
  curve: THREE.CatmullRomCurve3;
  shuttles: Array<{ group: THREE.Group; offset: number; speed: number; dir: 1 | -1 }>;
}

/**
 * 1) Aether Sky-Trams linking Main Plaza cleanly to ALL 3 Satellite Islands
 * (Portal Majastic Web, Balai Kemitraan, Menara Kronik) with station pylons & swaying lantern gondolas!
 */
export class AetherSkyTrams {
  readonly root = new THREE.Group();
  private lines: TramLine[] = [];
  private disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    const cableMat = new THREE.LineBasicMaterial({
      color: 0xe6c989,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowCableMat = new THREE.MeshBasicMaterial({
      color: '#5ce9f7',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const basaltMat = new THREE.MeshBasicMaterial({ color: '#2b384e' });
    const brassMat = new THREE.MeshBasicMaterial({ color: '#e6be64' });
    const warmMat = new THREE.MeshBasicMaterial({ color: '#ffcf74' });
    const roofMat = new THREE.MeshBasicMaterial({ color: '#24586a' });
    const cyanMat = new THREE.MeshBasicMaterial({ color: '#6cf2ff' });
    this.disposables.push(cableMat, glowCableMat, basaltMat, brassMat, warmMat, roofMat, cyanMat);

    const routes: Array<{ start: [number, number, number]; end: [number, number, number]; sag: number; accent: string }> = [
      // Main Plaza -> Portal Majastic Web
      { start: [-18.2, 4.0, -13.6], end: [-33.4, 3.1, -24.2], sag: 1.6, accent: '#5ce9f7' },
      // Main Plaza -> Balai Kemitraan
      { start: [18.2, 4.0, -13.6], end: [33.6, 3.3, -24.6], sag: 1.6, accent: '#6ee7b7' },
      // Main Plaza -> Menara Kronik
      { start: [19.2, 4.0, 14.2], end: [31.2, 6.2, 21.0], sag: 1.2, accent: '#f0b86e' },
    ];

    const pylonH = 3.2;

    routes.forEach((r, idx) => {
      const p0 = new THREE.Vector3(r.start[0], r.start[1] + pylonH, r.start[2]);
      const p1 = new THREE.Vector3(r.end[0], r.end[1] + pylonH, r.end[2]);
      const mid = p0.clone().lerp(p1, 0.5);
      mid.y -= r.sag;

      // Grounded stone & brass station pylons on BOTH ends so cables never float!
      for (const base of [r.start, r.end]) {
        const pg = new THREE.Group();
        pg.position.set(base[0], base[1], base[2]);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, pylonH, 6), basaltMat);
        post.position.y = pylonH * 0.5;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.76), brassMat);
        cap.position.y = pylonH + 0.04;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cyanMat);
        gem.position.y = pylonH + 0.52;
        pg.add(post, cap, gem);
        this.root.add(pg);
      }

      const curve = new THREE.CatmullRomCurve3([p0, mid, p1]);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      this.root.add(new THREE.Line(lineGeo, cableMat));
      this.disposables.push(lineGeo);

      // Subtle glowing guide tube along the energy cable
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.055, 5, false);
      this.root.add(new THREE.Mesh(tubeGeo, glowCableMat));
      this.disposables.push(tubeGeo);

      // Twin opposing lantern gondolas gliding smoothly back & forth!
      const shuttles: TramLine['shuttles'] = [];
      for (let s = 0; s < 2; s++) {
        const g = new THREE.Group();
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 5), brassMat);
        hanger.position.y = -0.48;
        const roller = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), brassMat);
        roller.rotation.y = Math.PI * 0.5;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 1.18), basaltMat);
        cabin.position.y = -1.25;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.72), warmMat);
        win.position.y = -1.24;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.42), roofMat);
        roof.position.y = -0.84;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.09, 1.28), brassMat);
        trim.position.y = -1.62;
        const liftGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), cyanMat);
        liftGem.position.y = -1.90;
        g.add(hanger, roller, cabin, win, roof, trim, liftGem);
        this.root.add(g);

        shuttles.push({
          group: g,
          offset: s * 0.5 + idx * 0.17,
          speed: 0.095 + idx * 0.012,
          dir: s === 0 ? 1 : -1,
        });
      }

      this.lines.push({ curve, shuttles });
    });
  }

  update(elapsed: number, reducedMotion: boolean): void {
    for (const line of this.lines) {
      for (const sh of line.shuttles) {
        const raw = reducedMotion
          ? sh.offset % 1
          : (elapsed * sh.speed * sh.dir + sh.offset) % 1;
        const wrapped = raw < 0 ? raw + 1 : raw;
        // Ping-pong smoothly with soft station deceleration at both island docks!
        const ping = wrapped < 0.5 ? wrapped * 2 : (1 - wrapped) * 2;
        const t = ping * ping * (3 - 2 * ping);
        const pos = line.curve.getPointAt(THREE.MathUtils.clamp(t, 0.02, 0.98));
        const tan = line.curve.getTangentAt(THREE.MathUtils.clamp(t, 0.02, 0.98)).normalize();

        sh.group.position.copy(pos);
        sh.group.rotation.y = Math.atan2(tan.x, tan.z);
        sh.group.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.45 + sh.offset * 6.28) * 0.045;
      }
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}

/**
 * 2) Giant Real-Time WIB Jakarta Celestial Astrolabe Clock ("Chronosphere Kalawarsa")
 * Towering gently on the rear-left skyline (clear of Keraton Logo 3D & all sky-ship lanes!),
 * its ornate brass/cyan rings rotate synchronized to REAL local Jakarta time (UTC+7)!
 */
export class KalawarsaAstrolabeClock {
  readonly root = new THREE.Group();
  private hourRing: THREE.Object3D;
  private minuteRing: THREE.Object3D;
  private secondRing: THREE.Object3D;
  private outerFrame: THREE.Object3D;
  private coreCrystal: THREE.Object3D;
  private beamMat: THREE.ShaderMaterial;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    // Positioned gracefully between Menara Kronik & rear horizon peak (completely inside frame & clear of Logo 3D!)
    this.root.position.set(56, 20, 64);
    this.root.scale.setScalar(0.84);

    const brassMat = new THREE.MeshBasicMaterial({ color: '#e6be64' });
    const cyanMat = new THREE.MeshBasicMaterial({ color: '#72f4ff' });
    const warmMat = new THREE.MeshBasicMaterial({ color: '#ffd078' });
    const slateMat = new THREE.MeshBasicMaterial({ color: '#1f2e45' });
    const trimMat = new THREE.MeshBasicMaterial({ color: '#3b4e6b' });
    const pearlMat = new THREE.MeshBasicMaterial({ color: '#e8fbff' });
    this.disposables.push(brassMat, cyanMat, warmMat, slateMat, trimMat, pearlMat);

    // Sculpted multi-tiered floating observatory crag & stone plinth cradling the clock!
    const rockGeo = new THREE.CylinderGeometry(8.6, 1.4, 15.5, 9);
    const rock = new THREE.Mesh(rockGeo, slateMat);
    rock.position.y = -21.2;
    this.root.add(rock);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.6, 1.6, 9), trimMat);
    deck.position.y = -13.0;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.28, 6, 18), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = -12.1;
    const cradleL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 7.0, 6), trimMat);
    cradleL.position.set(-4.6, -9.2, 0);
    cradleL.rotation.z = -0.32;
    const cradleR = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 7.0, 6), trimMat);
    cradleR.position.set(4.6, -9.2, 0);
    cradleR.rotation.z = 0.32;
    this.root.add(deck, collar, cradleL, cradleR);
    this.disposables.push(rockGeo);

    // Outer meridian frame ring
    const outerGroup = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.36, 10, 48), brassMat);
    const m2 = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.24, 10, 48), brassMat);
    m2.rotation.y = Math.PI * 0.5;
    outerGroup.add(m1, m2);
    // 12 golden hour-marker diamonds encircling the meridian!
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.OctahedronGeometry(i % 3 === 0 ? 0.65 : 0.38, 0),
        i % 3 === 0 ? warmMat : cyanMat
      );
      tick.position.set(Math.cos(a) * 13.5, Math.sin(a) * 13.5, 0);
      outerGroup.add(tick);
    }
    this.outerFrame = outerGroup;
    this.root.add(outerGroup);

    // Real-time WIB HOUR ring
    const hourG = new THREE.Group();
    hourG.add(new THREE.Mesh(new THREE.TorusGeometry(10.8, 0.28, 8, 40), brassMat));
    const hourGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), warmMat);
    hourGem.position.set(0, 10.8, 0);
    hourG.add(hourGem);
    this.hourRing = hourG;
    this.root.add(hourG);

    // Real-time WIB MINUTE ring
    const minG = new THREE.Group();
    minG.add(new THREE.Mesh(new THREE.TorusGeometry(8.3, 0.20, 8, 36), cyanMat));
    const minGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), pearlMat);
    minGem.position.set(0, 8.3, 0);
    minG.add(minGem);
    this.minuteRing = minG;
    this.root.add(minG);

    // Real-time WIB SECOND ring
    const secG = new THREE.Group();
    secG.add(new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.14, 8, 32), brassMat));
    const secGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), cyanMat);
    secGem.position.set(0, 6.0, 0);
    secG.add(secGem);
    this.secondRing = secG;
    this.root.add(secG);

    // Floating central pearl crystal sun-heart
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), pearlMat);
    core.scale.set(0.78, 1.35, 0.78);
    this.coreCrystal = core;
    this.root.add(core);

    // Delicate vertical light pillar rising from the Chronosphere into the sky!
    this.beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uOpacity: { value: 0.22 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float fade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          gl_FragColor = vec4(0.92, 0.80, 0.48, fade * uOpacity);
        }
      `,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.2, 58, 14, 1, true), this.beamMat);
    beam.position.y = 14;
    this.root.add(beam);
    this.disposables.push(this.beamMat);
  }

  setMood(mood: TimeMood): void {
    const goal = mood === 'day' ? 0.08 : mood === 'dawn' ? 0.18 : mood === 'dusk' ? 0.22 : 0.26;
    gsap.to(this.beamMat.uniforms.uOpacity, { value: goal, duration: 1.2 });
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    // Sync angles directly to real WIB Jakarta time (UTC+7)!
    const nowUtc = new Date();
    const wibMs = nowUtc.getTime() + 7 * 3600 * 1000;
    const wib = new Date(wibMs);
    const hrs = (wib.getUTCHours() % 12) + wib.getUTCMinutes() / 60;
    const mins = wib.getUTCMinutes() + wib.getUTCSeconds() / 60;
    const secs = wib.getUTCSeconds() + wib.getUTCMilliseconds() / 1000;

    this.hourRing.rotation.z = -(hrs / 12) * Math.PI * 2;
    this.hourRing.rotation.x = 0.22;
    this.minuteRing.rotation.z = -(mins / 60) * Math.PI * 2;
    this.minuteRing.rotation.y = 0.34;
    this.secondRing.rotation.z = -(secs / 60) * Math.PI * 2;
    this.secondRing.rotation.x = -0.28;

    if (!reducedMotion) {
      this.outerFrame.rotation.y += dt * 0.045;
      this.coreCrystal.rotation.y = elapsed * 0.55;
      this.root.position.y = 20 + Math.sin(elapsed * 0.55) * 0.9;
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}

/**
 * 3) Dynamic Day–Night Sky Theatre:
 * - Night: Billowing Northern Aurora ribbon + periodic shooting stars!
 * - Day: Soft translucent rainbow mist arcs beside BOTH sacred waterfalls!
 */
export class AtmosphereTheatre {
  readonly root = new THREE.Group();
  private auroraMat: THREE.ShaderMaterial;
  private rainbowMats: THREE.ShaderMaterial[] = [];
  private shootingStars: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    cooldown: number;
  }> = [];
  private activeMood: TimeMood = 'night';

  constructor(initialMood: TimeMood) {
    this.activeMood = initialMood;

    // 1) Night Northern Aurora Curtain curving softly along the rear horizon sky (visible at hero pitch!)
    const auroraGeo = new THREE.CylinderGeometry(195, 210, 68, 42, 1, true, -Math.PI * 0.44, Math.PI * 0.88);
    this.auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: initialMood === 'night' ? 0.54 : initialMood === 'dawn' ? 0.18 : 0.0 },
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
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.x * 16.0 + uTime * 0.28) * 0.5 + 0.5;
          float w2 = sin(vUv.x * 34.0 - uTime * 0.42 + vUv.y * 2.4) * 0.5 + 0.5;
          float curtain = pow(w1 * 0.6 + w2 * 0.4, 1.9);
          float hFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float vFade = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.20, vUv.y);
          vec3 col = mix(vec3(0.20, 0.92, 0.78), vec3(0.46, 0.54, 1.0), smoothstep(0.18, 0.85, vUv.y));
          col = mix(col, vec3(0.78, 0.96, 1.0), curtain * 0.28);
          gl_FragColor = vec4(col, curtain * hFade * vFade * uOpacity);
        }
      `,
    });
    const aurora = new THREE.Mesh(auroraGeo, this.auroraMat);
    aurora.position.set(0, 12, 0);
    aurora.rotation.y = Math.PI * 0.08;
    this.root.add(aurora);

    // 2) Daytime Waterfall Mist Rainbow Arcs hugging BOTH West & East waterfall bases!
    for (const side of [-1, 1]) {
      const rbGeo = new THREE.RingGeometry(6.8, 9.6, 28, 1, 0, Math.PI);
      const rbMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uOpacity: { value: initialMood === 'day' ? 0.38 : 0.0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float t = clamp((r - 0.68) / 0.30, 0.0, 1.0);
            float band = smoothstep(0.0, 0.18, t) * smoothstep(1.0, 0.82, t);
            float endFade = smoothstep(-0.02, 0.25, p.y);
            vec3 c1 = mix(vec3(0.45, 0.55, 1.0), vec3(0.32, 0.92, 0.72), smoothstep(0.0, 0.45, t));
            vec3 c2 = mix(c1, vec3(1.0, 0.88, 0.40), smoothstep(0.42, 0.72, t));
            vec3 col = mix(c2, vec3(1.0, 0.46, 0.46), smoothstep(0.70, 1.0, t));
            gl_FragColor = vec4(col, band * endFade * uOpacity);
          }
        `,
      });
      const rb = new THREE.Mesh(rbGeo, rbMat);
      rb.position.set(side * 34.5, -13.8, -9.5);
      rb.rotation.y = side * 0.55;
      this.root.add(rb);
      this.rainbowMats.push(rbMat);
    }

    // 3) 4 Periodic Shooting Stars arcing across the Night/Dusk sky!
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.PlaneGeometry(0.45, 14.0);
      const mat = new THREE.MeshBasicMaterial({
        color: '#dcf8ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.root.add(mesh);
      this.shootingStars.push({
        mesh,
        mat,
        vel: new THREE.Vector3(-42, -18, 12),
        life: 0,
        maxLife: 1.4,
        cooldown: 2.2 + i * 3.1,
      });
    }
  }

  setMood(mood: TimeMood): void {
    this.activeMood = mood;
    const auroraOp = mood === 'night' ? 0.54 : mood === 'dawn' ? 0.18 : mood === 'dusk' ? 0.14 : 0.0;
    const rainbowOp = mood === 'day' ? 0.40 : mood === 'dawn' ? 0.16 : 0.0;
    gsap.to(this.auroraMat.uniforms.uOpacity, { value: auroraOp, duration: 1.35 });
    for (const rm of this.rainbowMats) {
      gsap.to(rm.uniforms.uOpacity, { value: rainbowOp, duration: 1.35 });
    }
  }

  update(elapsed: number, dt: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
    this.auroraMat.uniforms.uTime.value = elapsed;

    const allowMeteors = this.activeMood === 'night' || this.activeMood === 'dusk';
    for (const st of this.shootingStars) {
      if (st.cooldown > 0) {
        st.cooldown -= dt;
        st.mat.opacity = 0;
        if (st.cooldown <= 0 && allowMeteors) {
          const sx = 95 - Math.random() * 110;
          const sy = 56 + Math.random() * 44;
          const sz = 92 + Math.random() * 48;
          st.mesh.position.set(sx, sy, sz);
          st.vel.set(-48 - Math.random() * 18, -18 - Math.random() * 10, 6);
          st.mesh.lookAt(st.mesh.position.clone().add(st.vel));
          st.mesh.rotateX(Math.PI * 0.5);
          st.life = 0;
          st.maxLife = 1.05 + Math.random() * 0.45;
        }
        continue;
      }

      st.life += dt;
      const t = st.life / st.maxLife;
      if (t >= 1) {
        st.mat.opacity = 0;
        st.cooldown = 4.5 + Math.random() * 7.5;
        continue;
      }
      st.mesh.position.addScaledVector(st.vel, dt);
      st.mat.opacity = Math.sin(t * Math.PI) * (this.activeMood === 'night' ? 0.85 : 0.42);
    }
  }

  dispose(): void {
    this.auroraMat.dispose();
    for (const m of this.rainbowMats) m.dispose();
    for (const st of this.shootingStars) {
      st.mesh.geometry.dispose();
      st.mat.dispose();
    }
  }
}
