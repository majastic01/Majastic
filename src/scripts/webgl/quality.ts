export type QualityTier = 'high' | 'medium' | 'low' | 'disabled';

export interface QualityProfile {
  tier: QualityTier;
  maxDpr: number;
  particleCount: number;
  enablePostProcessing: boolean;
  multisampling: number;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Lightweight adaptive quality detector (zero external GPU database bloat).
 * Scales particle count, DPR cap, and post-processing by device capability.
 */
export function detectQualityProfile(allowPostProcessing = true): QualityProfile {
  if (prefersReducedMotion() || !hasWebGLSupport()) {
    return {
      tier: 'disabled',
      maxDpr: 1,
      particleCount: 0,
      enablePostProcessing: false,
      multisampling: 0,
    };
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const isSmallScreen = window.innerWidth < 768;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  if (cores <= 2 || memory <= 2) {
    return {
      tier: 'low',
      maxDpr: 1.15,
      particleCount: 220,
      enablePostProcessing: false,
      multisampling: 0,
    };
  }

  if (isSmallScreen || isCoarsePointer || cores <= 4 || memory <= 4) {
    return {
      tier: 'medium',
      maxDpr: 1.25,
      particleCount: 450,
      enablePostProcessing: allowPostProcessing,
      multisampling: 0,
    };
  }

  return {
    tier: 'high',
    maxDpr: 1.5,
    particleCount: 850,
    enablePostProcessing: allowPostProcessing,
    multisampling: 0,
  };
}

/**
 * Monitors real-time frame times and triggers a downgrade callback once
 * if sustained FPS drops below threshold on constrained GPUs.
 */
export class FpsWatchdog {
  private sampleTime = 0;
  private sampleFrames = 0;
  private lowStreak = 0;
  private triggered = false;
  private readonly minFps: number;
  private readonly onDowngrade: () => void;

  constructor(onDowngrade: () => void, minFps = 22) {
    this.onDowngrade = onDowngrade;
    this.minFps = minFps;
  }

  tick(deltaSeconds: number): void {
    // Ignore tab-switch pauses or temporary debugger/HMR spikes
    if (this.triggered || deltaSeconds <= 0 || deltaSeconds > 0.25) return;

    this.sampleTime += deltaSeconds;
    this.sampleFrames += 1;

    if (this.sampleTime >= 2.0) {
      const fps = this.sampleFrames / this.sampleTime;
      this.sampleTime = 0;
      this.sampleFrames = 0;

      if (fps < this.minFps) {
        this.lowStreak += 1;
        // Require 3 consecutive slow 2s windows (6s sustained <22fps) before disabling post-FX
        if (this.lowStreak >= 3) {
          this.triggered = true;
          this.onDowngrade();
        }
      } else {
        this.lowStreak = 0;
      }
    }
  }
}
