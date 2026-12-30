import * as THREE from 'three';
import type {
  BloomEffect,
  EffectComposer,
  NoiseEffect,
  VignetteEffect,
} from 'postprocessing';
import { detectQualityProfile, FpsWatchdog, type QualityProfile } from './quality';
import { World, type SceneMood } from './World';
import { setupWebGLDebug } from './Debug';

export class Experience {
  public readonly world: World;
  public readonly quality: QualityProfile;

  private readonly canvas: HTMLCanvasElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;

  private composer: EffectComposer | null = null;
  private bloomEffect: BloomEffect | null = null;
  private vignetteEffect: VignetteEffect | null = null;
  private noiseEffect: NoiseEffect | null = null;
  private postProcessingEnabled = false;
  private postProcessingReady: Promise<void> | null = null;

  private readonly pointerTarget = new THREE.Vector2(0, 0);
  private readonly pointerCurrent = new THREE.Vector2(0, 0);
  private scrollProgress = 0;
  private parallaxStrength = 0.42;

  private isPaused = false;
  private contextLost = false;
  private readonly watchdog: FpsWatchdog;
  private destroyDebug: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, allowPostProcessing = true) {
    this.canvas = canvas;
    this.quality = detectQualityProfile(allowPostProcessing);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      50
    );
    this.camera.position.set(0, 0, 6.2);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.quality.enablePostProcessing,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });

    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.world = new World(this.scene, this.quality.particleCount, dpr);

    if (this.quality.enablePostProcessing) {
      this.postProcessingReady = this.initPostProcessing();
    }

    this.watchdog = new FpsWatchdog(() => {
      if (this.postProcessingEnabled) {
        this.setPostProcessingEnabled(false);
      }
    });

    this.bindEvents();
    void this.initDevTools();
  }

  private async initPostProcessing(): Promise<void> {
    const {
      BlendFunction,
      BloomEffect,
      EffectComposer,
      EffectPass,
      NoiseEffect,
      RenderPass,
      VignetteEffect,
    } = await import('postprocessing');

    this.composer = new EffectComposer(this.renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: this.quality.multisampling,
    });

    const renderPass = new RenderPass(this.scene, this.camera);

    this.bloomEffect = new BloomEffect({
      intensity: 0.56,
      luminanceThreshold: 0.36,
      luminanceSmoothing: 0.45,
      mipmapBlur: true,
    });

    this.vignetteEffect = new VignetteEffect({
      offset: 0.28,
      darkness: 0.42,
    });

    this.noiseEffect = new NoiseEffect({
      blendFunction: BlendFunction.SOFT_LIGHT,
    });
    this.noiseEffect.blendMode.opacity.value = 0.045;

    const effectPass = new EffectPass(
      this.camera,
      this.bloomEffect,
      this.vignetteEffect,
      this.noiseEffect
    );

    this.composer.addPass(renderPass);
    this.composer.addPass(effectPass);
    this.postProcessingEnabled = true;
    this.renderer.autoClear = false;
  }

  private async initDevTools(): Promise<void> {
    if (!import.meta.env.DEV) return;
    this.destroyDebug = await setupWebGLDebug(this);
  }

  /**
   * Pre-compiles GLSL shader programs during preloader so first frame has zero jank.
   */
  async warmup(): Promise<void> {
    if (this.contextLost) return;
    if (this.postProcessingReady) {
      await this.postProcessingReady;
    }
    this.renderer.compile(this.scene, this.camera);
    this.renderFrame();
  }

  setMood(mood: SceneMood): void {
    this.world.setMood(mood);
    this.world.invalidateTextCache();
  }

  invalidateTextCache(): void {
    this.world.invalidateTextCache();
  }

  setIntroCamera(z: number, y: number, instant = false): void {
    this.world.setIntroCamera(z, y);
    if (instant) {
      this.camera.position.z = z;
      this.camera.position.y = y;
      this.camera.position.x = 0;
    }
  }

  releaseIntroCamera(): void {
    this.world.releaseIntroCamera();
  }

  setAmbientBoost(value: number): void {
    this.world.setAmbientBoost(value);
  }

  setCrystalOpacity(value: number, instant = false): void {
    this.world.setCrystalOpacity(value, instant);
  }

  triggerPulseSurge(): void {
    this.world.triggerPulseSurge();
  }

  setChapterTint(colorA: string, colorB: string): void {
    this.world.setChapterTint(colorA, colorB);
  }

  resetChapterTint(): void {
    this.world.resetChapterTint();
  }

  setScrollProgress(progress: number): void {
    this.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  setPostProcessingEnabled(enabled: boolean): void {
    if (enabled && !this.composer && !this.postProcessingReady) {
      this.postProcessingReady = this.initPostProcessing();
      return;
    }
    this.postProcessingEnabled = enabled && this.composer !== null;
    if (!this.postProcessingEnabled) {
      this.renderer.setRenderTarget(null);
      this.renderer.autoClear = true;
      this.renderer.clear();
    } else {
      this.renderer.autoClear = false;
    }
  }

  setBloomIntensity(value: number): void {
    if (this.bloomEffect) this.bloomEffect.intensity = value;
  }

  setBloomThreshold(value: number): void {
    if (this.bloomEffect) this.bloomEffect.luminanceMaterial.threshold = value;
  }

  setVignetteDarkness(value: number): void {
    if (this.vignetteEffect) this.vignetteEffect.darkness = value;
  }

  setGrainOpacity(value: number): void {
    if (this.noiseEffect) this.noiseEffect.blendMode.opacity.value = value;
  }

  setParallaxStrength(value: number): void {
    this.parallaxStrength = value;
  }

  getDebugState() {
    const worldSnap = this.world.getUniformSnapshot();
    return {
      ...worldSnap,
      post: {
        enabled: this.postProcessingEnabled,
        bloomIntensity: this.bloomEffect?.intensity ?? 0.72,
        bloomThreshold: this.bloomEffect?.luminanceMaterial.threshold ?? 0.32,
        vignetteDarkness: this.vignetteEffect?.darkness ?? 0.42,
        grainOpacity: this.noiseEffect?.blendMode.opacity.value ?? 0.045,
      },
      camera: {
        parallax: this.parallaxStrength,
      },
    };
  }

  private readonly handleResize = (): void => {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.world.setPixelRatio(dpr);
    this.world.setViewport(width, height);

    if (this.composer) {
      this.composer.setSize(width, height);
    }
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    this.pointerTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointerTarget.y = -(event.clientY / window.innerHeight) * 2 + 1;
  };

  private readonly handleVisibilityChange = (): void => {
    this.isPaused = document.hidden;
  };

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextLost = true;
    this.canvas.parentElement?.classList.add('webgl-fallback-bg');
  };

  private readonly handleContextRestored = (): void => {
    this.contextLost = false;
    this.canvas.parentElement?.classList.remove('webgl-fallback-bg');
    void this.warmup();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  /**
   * Called from the single unified `gsap.ticker` loop in `app.ts`.
   */
  update(elapsedSeconds: number, deltaSeconds: number): void {
    if (this.isPaused || this.contextLost) return;

    const clampedDelta = Math.min(deltaSeconds, 0.1);
    this.watchdog.tick(clampedDelta);

    const pointerLerp = Math.min(1, clampedDelta * 5.5);
    this.pointerCurrent.lerp(this.pointerTarget, pointerLerp);

    // Subtle camera parallax & smooth Z/Y transitions (including cinematic intro zoom)
    const camLerp = this.world.isCameraOverrideActive()
      ? Math.min(1, clampedDelta * 5.2)
      : Math.min(1, clampedDelta * 3.0);
    const targetY = this.world.isCameraOverrideActive()
      ? this.world.getTargetCameraY()
      : this.pointerCurrent.y * this.parallaxStrength * 0.7;

    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      this.pointerCurrent.x * this.parallaxStrength,
      camLerp
    );
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY, camLerp);
    this.camera.position.z = THREE.MathUtils.lerp(
      this.camera.position.z,
      this.world.getTargetCameraZ(),
      camLerp
    );
    this.camera.lookAt(
      0,
      this.world.isCameraOverrideActive() ? this.world.getTargetCameraY() * 0.85 : 0,
      0
    );

    this.world.update(
      elapsedSeconds,
      clampedDelta,
      this.pointerCurrent,
      this.scrollProgress,
      this.camera
    );
    this.renderFrame();
  }

  private renderFrame(): void {
    if (this.postProcessingEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.destroyDebug?.();
    this.world.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
