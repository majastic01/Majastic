import * as THREE from 'three';
import ambientVert from './shaders/ambient.vert';
import ambientFrag from './shaders/ambient.frag';
import particlesVert from './shaders/particles.vert';
import particlesFrag from './shaders/particles.frag';

export type SceneMood = 'home' | 'detail';

interface MoodPreset {
  ambientIntensity: number;
  particleOpacity: number;
  crystalOpacity: number;
  nebulaDensity: number;
  cameraZ: number;
}

interface FloatingCrystal {
  group: THREE.Group;
  shell: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshBasicMaterial>;
  core: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshBasicMaterial>;
  wire: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>;
  basePos: THREE.Vector3;
  baseScale: number;
  phase: number;
  spinSpeed: number;
  bobAmp: number;
  maxShellOpacity: number;
  maxWireOpacity: number;
  maxCoreOpacity: number;
  textAvoidFactor: number;
  nudgeX: number;
}

const MOOD_PRESETS: Record<SceneMood, MoodPreset> = {
  home: {
    ambientIntensity: 0.85,
    particleOpacity: 0.82,
    crystalOpacity: 1.0,
    nebulaDensity: 1.0,
    cameraZ: 6.1,
  },
  detail: {
    ambientIntensity: 0.5,
    particleOpacity: 0.34,
    crystalOpacity: 0.0,
    nebulaDensity: 0.72,
    cameraZ: 7.4,
  },
};

export class World {
  private readonly scene: THREE.Scene;
  private readonly ambientMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly particles: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly crystalGroup: THREE.Group;
  private readonly crystals: FloatingCrystal[] = [];

  private currentMood: SceneMood = 'home';
  private isCompactViewport = false;

  private targetAmbientIntensity = MOOD_PRESETS.home.ambientIntensity;
  private targetParticleOpacity = MOOD_PRESETS.home.particleOpacity;
  private targetCrystalOpacity = MOOD_PRESETS.home.crystalOpacity;
  private targetNebulaDensity = MOOD_PRESETS.home.nebulaDensity;
  private targetCameraZ = MOOD_PRESETS.home.cameraZ;
  private targetCameraY = 0;
  private cameraOverrideActive = false;
  private ambientBoost = 0;
  private crystalOpacityFactor = 1.0;
  private surgeEnergy = 0;
  private lastTextCheckTime = -1;
  private lastCheckedScroll = -1;
  private cachedTextNodes: HTMLElement[] = [];
  private textNodesDirty = true;
  private cachedTextRects: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  private readonly tmpVec = new THREE.Vector3();
  private readonly targetColorA = new THREE.Color('#0c1724');
  private readonly targetColorB = new THREE.Color('#134656');

  private readonly ambientUniforms: {
    uTime: { value: number };
    uPointer: { value: THREE.Vector2 };
    uScrollProgress: { value: number };
    uColorA: { value: THREE.Color };
    uColorB: { value: THREE.Color };
    uColorBase: { value: THREE.Color };
    uIntensity: { value: number };
    uNebulaDensity: { value: number };
    uRealmMix: { value: number };
  };

  private readonly particleUniforms: {
    uTime: { value: number };
    uPixelRatio: { value: number };
    uPointSize: { value: number };
    uScrollProgress: { value: number };
    uPointer: { value: THREE.Vector2 };
    uSpeed: { value: number };
    uNoiseScale: { value: number };
    uOpacity: { value: number };
  };

  constructor(scene: THREE.Scene, particleCount: number, pixelRatio: number) {
    this.scene = scene;
    this.isCompactViewport = window.innerWidth < 900;

    // 1. Deep velvety obsidian backdrop with restrained cyan/gold directional glow
    this.ambientUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScrollProgress: { value: 0 },
      uColorA: { value: new THREE.Color('#0c1724') },
      uColorB: { value: new THREE.Color('#134656') },
      uColorBase: { value: new THREE.Color('#05070b') },
      uIntensity: { value: this.targetAmbientIntensity },
      uNebulaDensity: { value: this.targetNebulaDensity },
      uRealmMix: { value: 0 },
    };

    const ambientGeo = new THREE.PlaneGeometry(2, 2);
    const ambientMat = new THREE.ShaderMaterial({
      vertexShader: ambientVert,
      fragmentShader: ambientFrag,
      uniforms: this.ambientUniforms,
      depthWrite: false,
      depthTest: false,
    });
    this.ambientMesh = new THREE.Mesh(ambientGeo, ambientMat);
    this.ambientMesh.frustumCulled = false;
    this.ambientMesh.renderOrder = -10;
    this.scene.add(this.ambientMesh);

    // 2. Restored glowing faceted 3D crystals from prototype framing (cyan/periwinkle + warm gold)
    this.crystalGroup = new THREE.Group();
    this.scene.add(this.crystalGroup);
    if (particleCount > 0) {
      this.createFloatingCrystals();
    }

    // 3. Delicate twinkling starlight & subtle arcane gold/cyan dust
    this.particleUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uPointSize: { value: 25 },
      uScrollProgress: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uSpeed: { value: 0.24 },
      uNoiseScale: { value: 0.48 },
      uOpacity: { value: this.targetParticleOpacity },
    };

    const starCount = Math.round(particleCount * 0.9);
    const particleGeo = this.createStarfieldGeometry(starCount);
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      uniforms: this.particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);
  }

  private createFloatingCrystals(): void {
    const specs: Array<{
      pos: [number, number, number];
      scale: number;
      shellColor: string;
      wireColor: string;
      coreColor: string;
      tiltZ: number;
      phase: number;
      spinSpeed: number;
      bobAmp: number;
    }> = [
      // Upper-left hero iridescent cyan crystal
      {
        pos: [-3.15, 1.25, 0.15],
        scale: 0.36,
        shellColor: '#86d9ef',
        wireColor: '#ccf8fb',
        coreColor: '#bfcdff',
        tiltZ: 0.18,
        phase: 0.2,
        spinSpeed: 0.38,
        bobAmp: 0.14,
      },
      // Tiny companion crystal right beside upper-left crystal
      {
        pos: [-2.68, 1.0, 0.28],
        scale: 0.13,
        shellColor: '#bfcdff',
        wireColor: '#f4f1ea',
        coreColor: '#a9f3f8',
        tiltZ: -0.22,
        phase: 1.8,
        spinSpeed: -0.58,
        bobAmp: 0.1,
      },
      // Mid-left warm antique-gold crystal echoing the custom gold magic circle
      {
        pos: [-1.76, -0.98, 0.12],
        scale: 0.24,
        shellColor: '#d4c27f',
        wireColor: '#f6e7b8',
        coreColor: '#fff4d4',
        tiltZ: -0.16,
        phase: 3.1,
        spinSpeed: 0.34,
        bobAmp: 0.12,
      },
      // Subtle cyan floating shard near upper-right citadel
      {
        pos: [3.22, 1.42, -0.35],
        scale: 0.2,
        shellColor: '#7ae2ef',
        wireColor: '#ccf8fb',
        coreColor: '#f4f1ea',
        tiltZ: 0.24,
        phase: 4.5,
        spinSpeed: -0.4,
        bobAmp: 0.11,
      },
    ];

    for (const spec of specs) {
      const group = new THREE.Group();
      group.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      group.rotation.z = spec.tiltZ;

      const shellGeo = new THREE.OctahedronGeometry(1, 0);
      shellGeo.scale(0.54, 1.25, 0.54);
      const shellMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.shellColor),
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shell = new THREE.Mesh(shellGeo, shellMat);

      const coreGeo = new THREE.OctahedronGeometry(1, 0);
      coreGeo.scale(0.28, 0.72, 0.28);
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.coreColor),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);

      const edgesGeo = new THREE.EdgesGeometry(shellGeo);
      const wireMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(spec.wireColor),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wire = new THREE.LineSegments(edgesGeo, wireMat);

      group.add(shell, core, wire);
      group.scale.setScalar(spec.scale);
      this.crystalGroup.add(group);

      this.crystals.push({
        group,
        shell,
        core,
        wire,
        basePos: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
        baseScale: spec.scale,
        phase: spec.phase,
        spinSpeed: spec.spinSpeed,
        bobAmp: spec.bobAmp,
        maxShellOpacity: 0.28,
        maxWireOpacity: 0.72,
        maxCoreOpacity: 0.42,
        textAvoidFactor: 1.0,
        nudgeX: 0,
      });
    }
  }

  private createStarfieldGeometry(count: number): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#eef7fc'),
      new THREE.Color('#a9f3f8'),
      new THREE.Color('#bfcdff'),
      new THREE.Color('#d9c585'),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = 1.8 + Math.pow(Math.random(), 0.72) * 8.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = r * Math.sin(phi) * Math.cos(theta) * 1.45;
      positions[i3 + 1] = r * Math.cos(phi) * 0.95;
      positions[i3 + 2] = (Math.random() - 0.5) * 6.8 - 1.8;

      scales[i] = 0.25 + Math.pow(Math.random(), 2.0) * 1.55;
      phases[i] = Math.random() * Math.PI * 2;

      const color = palette[i % palette.length];
      colors[i3] = color.r;
      colors[i3 + 1] = color.g;
      colors[i3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    return geometry;
  }

  setViewport(width: number, _height: number): void {
    this.isCompactViewport = width < 900;
  }

  setMood(mood: SceneMood): void {
    this.currentMood = mood;
    const preset = MOOD_PRESETS[mood];
    this.targetAmbientIntensity = preset.ambientIntensity;
    this.targetParticleOpacity = preset.particleOpacity;
    this.targetCrystalOpacity = preset.crystalOpacity;
    this.targetNebulaDensity = preset.nebulaDensity;
    this.targetCameraZ = preset.cameraZ;
  }

  getTargetCameraZ(): number {
    return this.targetCameraZ;
  }

  getTargetCameraY(): number {
    return this.targetCameraY;
  }

  isCameraOverrideActive(): boolean {
    return this.cameraOverrideActive;
  }

  setIntroCamera(z: number, y: number): void {
    this.cameraOverrideActive = true;
    this.targetCameraZ = z;
    this.targetCameraY = y;
  }

  releaseIntroCamera(): void {
    this.cameraOverrideActive = false;
    this.targetCameraZ = MOOD_PRESETS[this.currentMood].cameraZ;
    this.targetCameraY = 0;
  }

  setAmbientBoost(boost: number): void {
    this.ambientBoost = boost;
  }

  setGlowDensity(value: number): void {
    this.targetNebulaDensity = value;
    this.ambientUniforms.uNebulaDensity.value = value;
  }

  setCrystalOpacity(value: number, instant = false): void {
    this.crystalOpacityFactor = value;
    if (instant) {
      for (const c of this.crystals) {
        c.shell.material.opacity = c.maxShellOpacity * value;
        c.core.material.opacity = c.maxCoreOpacity * value;
        c.wire.material.opacity = c.maxWireOpacity * value;
        c.group.visible = value > 0.01;
      }
    }
  }

  setPixelRatio(pixelRatio: number): void {
    this.particleUniforms.uPixelRatio.value = pixelRatio;
  }

  setAmbientColors(colorA: string, colorB: string): void {
    this.targetColorA.set(colorA);
    this.targetColorB.set(colorB);
    this.ambientUniforms.uColorA.value.set(colorA);
    this.ambientUniforms.uColorB.value.set(colorB);
  }

  setChapterTint(colorA: string, colorB: string): void {
    this.targetColorA.set(colorA);
    this.targetColorB.set(colorB);
  }

  resetChapterTint(): void {
    this.targetColorA.set('#0c1724');
    this.targetColorB.set('#134656');
  }

  setAmbientIntensity(value: number): void {
    this.targetAmbientIntensity = value;
    this.ambientUniforms.uIntensity.value = value;
  }

  triggerPulseSurge(): void {
    this.surgeEnergy = 1.0;
  }

  setParticleSpeed(value: number): void {
    this.particleUniforms.uSpeed.value = value;
  }

  setParticleSize(value: number): void {
    this.particleUniforms.uPointSize.value = value;
  }

  setParticleOpacity(value: number): void {
    this.targetParticleOpacity = value;
    this.particleUniforms.uOpacity.value = value;
  }

  setParticleNoiseScale(value: number): void {
    this.particleUniforms.uNoiseScale.value = value;
  }

  getUniformSnapshot() {
    return {
      ambient: {
        colorA: `#${this.ambientUniforms.uColorA.value.getHexString()}`,
        colorB: `#${this.ambientUniforms.uColorB.value.getHexString()}`,
        intensity: this.ambientUniforms.uIntensity.value,
        glowDensity: this.targetNebulaDensity,
        crystalOpacity: this.crystalOpacityFactor,
      },
      particles: {
        speed: this.particleUniforms.uSpeed.value,
        pointSize: this.particleUniforms.uPointSize.value,
        opacity: this.particleUniforms.uOpacity.value,
        noiseScale: this.particleUniforms.uNoiseScale.value,
      },
    };
  }

  invalidateTextCache(): void {
    this.textNodesDirty = true;
    this.lastCheckedScroll = -1;
    this.cachedTextRects = [];
  }

  private refreshVisibleTextRects(width: number, height: number): void {
    if (this.textNodesDirty) {
      this.cachedTextNodes = Array.from(
        document.querySelectorAll<HTMLElement>(
          '#main-content h1, #main-content h2, #main-content h3, #main-content p, #main-content li, #main-content a[data-magnetic]'
        )
      );
      this.textNodesDirty = false;
    }

    const rects: Array<{ left: number; right: number; top: number; bottom: number }> = [];
    const padX = 36;
    const padY = 26;

    for (const el of this.cachedTextNodes) {
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      if (r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) continue;
      rects.push({
        left: r.left - padX,
        right: r.right + padX,
        top: r.top - padY,
        bottom: r.bottom + padY,
      });
    }
    this.cachedTextRects = rects;
  }

  update(
    elapsedSeconds: number,
    deltaSeconds: number,
    pointer: THREE.Vector2,
    scrollProgress: number,
    camera?: THREE.Camera
  ): void {
    const smooth = Math.min(1, deltaSeconds * 3.6);
    const avoidSmooth = Math.min(1, deltaSeconds * 5.2);
    const tintSmooth = Math.min(1, deltaSeconds * 1.6);
    const isDetail = this.currentMood === 'detail';
    const scrollT = THREE.MathUtils.smoothstep(scrollProgress, 0, 0.22);

    this.surgeEnergy = Math.max(0, this.surgeEnergy - deltaSeconds * 0.65);

    this.ambientUniforms.uTime.value = elapsedSeconds;
    this.ambientUniforms.uPointer.value.copy(pointer);
    this.ambientUniforms.uScrollProgress.value = scrollProgress;
    this.ambientUniforms.uColorA.value.lerp(this.targetColorA, tintSmooth);
    this.ambientUniforms.uColorB.value.lerp(this.targetColorB, tintSmooth);
    this.ambientUniforms.uIntensity.value = THREE.MathUtils.lerp(
      this.ambientUniforms.uIntensity.value,
      this.targetAmbientIntensity + this.surgeEnergy * 0.22 + this.ambientBoost,
      smooth
    );
    this.ambientUniforms.uNebulaDensity.value = THREE.MathUtils.lerp(
      this.ambientUniforms.uNebulaDensity.value,
      this.targetNebulaDensity,
      smooth
    );

    // Hero keeps full crisp glow; deeper scroll keeps a restrained ambient presence in clear margins
    // and automatically ducks softly (to ~0.09) whenever a crystal passes behind visible text.
    const baseDepthPresence = THREE.MathUtils.lerp(1.0, 0.44, scrollT);
    const globalCrystalVis =
      (isDetail || this.isCompactViewport ? 0.0 : baseDepthPresence) *
      this.targetCrystalOpacity *
      this.crystalOpacityFactor;

    // Refresh visible text collision zones cheaply: NEVER run during intro, never querySelectorAll in RAF,
    // and only re-measure when scroll actually moves (or every 0.8s fallback).
    const vw = window.innerWidth;
    const vh = Math.max(window.innerHeight, 1);
    const scrollMoved = Math.abs(scrollProgress - this.lastCheckedScroll) > 0.002;
    const elapsedSinceCheck = elapsedSeconds - this.lastTextCheckTime;
    if (
      camera &&
      !isDetail &&
      !this.isCompactViewport &&
      globalCrystalVis > 0.01 &&
      ((scrollMoved && elapsedSinceCheck > 0.16) || elapsedSinceCheck > 0.8 || this.lastCheckedScroll < 0)
    ) {
      this.lastTextCheckTime = elapsedSeconds;
      this.lastCheckedScroll = scrollProgress;
      this.refreshVisibleTextRects(vw, vh);
    }

    for (const c of this.crystals) {
      const sideSign = c.basePos.x < 0 ? -1 : 1;

      // Project crystal position to screen pixels to check overlap with readable text
      let targetAvoid = 1.0;
      let targetNudgeX = sideSign * scrollT * 0.48; // gently widen corridor outward past Hero

      if (camera && globalCrystalVis > 0.01 && this.cachedTextRects.length > 0) {
        this.tmpVec.copy(c.group.position).project(camera);
        if (this.tmpVec.z >= -1 && this.tmpVec.z <= 1) {
          const sx = (this.tmpVec.x * 0.5 + 0.5) * vw;
          const sy = (-this.tmpVec.y * 0.5 + 0.5) * vh;
          const hitRadius = Math.max(32, c.baseScale * 145);

          for (const rect of this.cachedTextRects) {
            if (
              sx + hitRadius > rect.left &&
              sx - hitRadius < rect.right &&
              sy + hitRadius > rect.top &&
              sy - hitRadius < rect.bottom
            ) {
              // Soft whisper-translucent duck behind text (still subtly alive, never distracting!)
              targetAvoid = 0.09;
              targetNudgeX = sideSign * Math.max(0.55, Math.abs(targetNudgeX) + 0.35);
              break;
            }
          }
        }
      }

      c.textAvoidFactor = THREE.MathUtils.lerp(c.textAvoidFactor, targetAvoid, avoidSmooth);
      c.nudgeX = THREE.MathUtils.lerp(c.nudgeX, targetNudgeX, smooth);

      c.group.position.x = THREE.MathUtils.lerp(
        c.group.position.x,
        c.basePos.x + c.nudgeX + pointer.x * 0.18,
        smooth
      );
      c.group.position.y =
        c.basePos.y +
        Math.sin(elapsedSeconds * 0.9 + c.phase) * c.bobAmp -
        scrollProgress * 0.32 -
        pointer.y * 0.12;
      c.group.rotation.y = elapsedSeconds * c.spinSpeed;
      c.group.rotation.x = Math.sin(elapsedSeconds * 0.45 + c.phase) * 0.14;

      const vis = globalCrystalVis * c.textAvoidFactor;

      c.shell.material.opacity = THREE.MathUtils.lerp(
        c.shell.material.opacity,
        c.maxShellOpacity * vis + this.surgeEnergy * 0.12 * vis,
        avoidSmooth
      );
      c.core.material.opacity = THREE.MathUtils.lerp(
        c.core.material.opacity,
        c.maxCoreOpacity * vis + this.surgeEnergy * 0.18 * vis,
        avoidSmooth
      );
      c.wire.material.opacity = THREE.MathUtils.lerp(
        c.wire.material.opacity,
        c.maxWireOpacity * vis + this.surgeEnergy * 0.16 * vis,
        avoidSmooth
      );
      c.group.visible = c.wire.material.opacity > 0.008;
    }

    // Gradually dim starfield intensity as visitor descends deeper into obsidian space
    const starDepthFade = THREE.MathUtils.lerp(
      1.0,
      0.34,
      THREE.MathUtils.smoothstep(scrollProgress, 0.08, 0.85)
    );
    this.particleUniforms.uTime.value = elapsedSeconds;
    this.particleUniforms.uPointer.value.copy(pointer);
    this.particleUniforms.uScrollProgress.value = scrollProgress;
    this.particleUniforms.uOpacity.value = THREE.MathUtils.lerp(
      this.particleUniforms.uOpacity.value,
      this.targetParticleOpacity * starDepthFade + this.surgeEnergy * 0.15,
      smooth
    );
    this.particles.rotation.y = elapsedSeconds * 0.015;
  }

  dispose(): void {
    this.ambientMesh.geometry.dispose();
    this.ambientMesh.material.dispose();
    for (const c of this.crystals) {
      c.shell.geometry.dispose();
      c.shell.material.dispose();
      c.core.geometry.dispose();
      c.core.material.dispose();
      c.wire.geometry.dispose();
      c.wire.material.dispose();
    }
    this.particles.geometry.dispose();
    this.particles.material.dispose();
    this.scene.remove(this.ambientMesh);
    this.scene.remove(this.crystalGroup);
    this.scene.remove(this.particles);
  }
}
