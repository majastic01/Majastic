/**
 * Zero-asset procedural Web Audio ambient soundscape for Acropolis of Majastic.
 * - Muted (off) by default — starts cleanly only upon explicit user click.
 * - Synthesizes soft high-altitude mountain breeze + gentle distant waterfall rush
 *   + serene Nusantara pentatonic chime on building/portal selection.
 */
export class CitadelAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = false;

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // 2-second looping pink-ish noise buffer for soft mountain wind & waterfall rush
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45;
    }

    // Layer 1: Gentle mountain wind (low-pass swept slowly by subtle LFO)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.8;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.22;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 110;
    lfo.connect(lfoDepth);
    lfoDepth.connect(windFilter.frequency);
    lfo.start();

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    // Layer 2: Soft airy waterfall whisper (high-bandpass)
    const fallSrc = ctx.createBufferSource();
    fallSrc.buffer = buffer;
    fallSrc.loop = true;
    const fallFilter = ctx.createBiquadFilter();
    fallFilter.type = 'bandpass';
    fallFilter.frequency.value = 1180;
    fallFilter.Q.value = 0.7;
    const fallGain = ctx.createGain();
    fallGain.gain.value = 0.065;

    fallSrc.connect(fallFilter);
    fallFilter.connect(fallGain);
    fallGain.connect(master);
    fallSrc.start();

    // Layer 3: Ultra-quiet harmonic sanctuary drone (D3 + A3)
    for (const [freq, vol] of [
      [146.83, 0.018],
      [220.0, 0.012],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      osc.connect(g);
      g.connect(master);
      osc.start();
    }

    this.ctx = ctx;
    this.masterGain = master;
  }

  enable(): void {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.32, now, 0.45);
    this.enabled = true;
    this.playChime(587.33); // Soft welcome D5 chime
  }

  disable(): void {
    if (!this.ctx || !this.masterGain) {
      this.enabled = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    this.enabled = false;
  }

  /** Delicate slendro-inspired chime when clicking landmarks or opening portals */
  playChime(freq?: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    const pitch = freq ?? notes[Math.floor(Math.random() * notes.length)];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  /** Rising crystalline shimmer when triggering the Majastic Web Portal Warp */
  playWarpChime(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const chord = [440, 587.33, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      window.setTimeout(() => this.playChime(f), idx * 90);
    });
  }

  dispose(): void {
    this.enabled = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
