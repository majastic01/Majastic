import type { Experience } from './Experience';

/**
 * Dev-only live tuning panel powered by `lil-gui`.
 * Guarded by `import.meta.env.DEV` so Vite tree-shakes `lil-gui` completely out
 * of production builds (0 KB in `dist/`).
 */
export async function setupWebGLDebug(experience: Experience): Promise<(() => void) | null> {
  if (!import.meta.env.DEV) return null;

  const { default: GUI } = await import('lil-gui');
  const gui = new GUI({ title: 'Majastic Scene Tuning', width: 285 });
  gui.close();
  // Anchor bottom-right so it never overlaps the fixed navbar in dev preview
  gui.domElement.style.position = 'fixed';
  gui.domElement.style.top = 'auto';
  gui.domElement.style.bottom = '96px';
  gui.domElement.style.right = '16px';
  gui.domElement.style.zIndex = '70';

  const state = experience.getDebugState();

  const ambientFolder = gui.addFolder('Obsidian Glow');
  ambientFolder.addColor(state.ambient, 'colorA').name('Deep Lift').onChange((v: string) => {
    experience.world.setAmbientColors(v, state.ambient.colorB);
  });
  ambientFolder.addColor(state.ambient, 'colorB').name('Rim Cyan').onChange((v: string) => {
    experience.world.setAmbientColors(state.ambient.colorA, v);
  });
  ambientFolder
    .add(state.ambient, 'intensity', 0, 1.6, 0.02)
    .name('Intensity')
    .onChange((v: number) => experience.world.setAmbientIntensity(v));
  ambientFolder
    .add(state.ambient, 'glowDensity', 0, 1.8, 0.05)
    .name('Glow Density')
    .onChange((v: number) => experience.world.setGlowDensity(v));
  ambientFolder
    .add(state.ambient, 'crystalOpacity', 0, 1.5, 0.05)
    .name('Glass Crystals')
    .onChange((v: number) => experience.world.setCrystalOpacity(v));

  const particleFolder = gui.addFolder('Particles');
  particleFolder
    .add(state.particles, 'speed', 0.05, 1.2, 0.02)
    .name('Wave Speed')
    .onChange((v: number) => experience.world.setParticleSpeed(v));
  particleFolder
    .add(state.particles, 'pointSize', 10, 80, 1)
    .name('Point Size')
    .onChange((v: number) => experience.world.setParticleSize(v));
  particleFolder
    .add(state.particles, 'opacity', 0, 1.2, 0.02)
    .name('Opacity')
    .onChange((v: number) => experience.world.setParticleOpacity(v));
  particleFolder
    .add(state.particles, 'noiseScale', 0.1, 2.0, 0.05)
    .name('Noise Scale')
    .onChange((v: number) => experience.world.setParticleNoiseScale(v));

  const postFolder = gui.addFolder('Post-Processing');
  postFolder
    .add(state.post, 'enabled')
    .name('Enable Composer')
    .onChange((v: boolean) => experience.setPostProcessingEnabled(v));
  postFolder
    .add(state.post, 'bloomIntensity', 0, 2.0, 0.02)
    .name('Bloom Intensity')
    .onChange((v: number) => experience.setBloomIntensity(v));
  postFolder
    .add(state.post, 'bloomThreshold', 0, 1, 0.02)
    .name('Bloom Threshold')
    .onChange((v: number) => experience.setBloomThreshold(v));
  postFolder
    .add(state.post, 'vignetteDarkness', 0, 0.9, 0.02)
    .name('Vignette')
    .onChange((v: number) => experience.setVignetteDarkness(v));
  postFolder
    .add(state.post, 'grainOpacity', 0, 0.16, 0.005)
    .name('Film Grain')
    .onChange((v: number) => experience.setGrainOpacity(v));

  const camFolder = gui.addFolder('Camera');
  camFolder
    .add(state.camera, 'parallax', 0, 1.0, 0.02)
    .name('Mouse Parallax')
    .onChange((v: number) => experience.setParallaxStrength(v));

  return () => {
    gui.destroy();
  };
}
