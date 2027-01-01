import { prefersReducedMotion } from '../webgl/quality';

type CrestId = 'game' | 'studio' | 'web';

const ORDER: CrestId[] = ['game', 'studio', 'web'];
const AUTO_ROTATE_MS = 4600;

/**
 * Interactive Tri-Logo Astrolabe (`Studio` white · `Games` red · `Web` blue).
 * Pure GPU-composited transforms (no filter blur animations) with graceful
 * pointer tilt, keyboard arrow support, and hover-paused auto-orbit.
 */
export function bindTriLogoOrb(): () => void {
  const root = document.querySelector<HTMLElement>('[data-tri-orb]');
  if (!root) return () => {};

  const stage = root.querySelector<HTMLElement>('[data-tri-stage]');
  const pulse = root.querySelector<HTMLElement>('[data-tri-pulse]');
  const titleEl = root.querySelector<HTMLElement>('[data-tri-title]');
  const descEl = root.querySelector<HTMLElement>('[data-tri-desc]');
  const nodes = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-tri-node]'));
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-tri-tab]'));

  const metaMap = new Map<
    CrestId,
    { title: string; desc: string; accent: string; rgb: string }
  >();
  root.querySelectorAll<HTMLElement>('[data-tri-meta]').forEach((el) => {
    const id = el.dataset.triMeta as CrestId | undefined;
    if (!id) return;
    metaMap.set(id, {
      title: el.dataset.title ?? '',
      desc: el.dataset.desc ?? '',
      accent: el.dataset.accent ?? '#f4f1ea',
      rgb: el.dataset.rgb ?? '228, 224, 214',
    });
  });

  const reduced = prefersReducedMotion();
  let activeIndex = ORDER.indexOf((root.dataset.activeId as CrestId) || 'studio');
  if (activeIndex < 0) activeIndex = 1;

  let isPaused = false;
  let timerId: number | null = null;
  let pulseTimeoutId: number | null = null;

  const triggerPulse = () => {
    if (!pulse || reduced) return;
    pulse.classList.remove('is-pulsing');
    // Force single layout read so CSS animation restarts reliably
    void pulse.offsetWidth;
    pulse.classList.add('is-pulsing');
    if (pulseTimeoutId !== null) window.clearTimeout(pulseTimeoutId);
    pulseTimeoutId = window.setTimeout(() => {
      pulse.classList.remove('is-pulsing');
      pulseTimeoutId = null;
    }, 900);
  };

  const applyActive = (index: number, withPulse: boolean) => {
    activeIndex = (index + ORDER.length) % ORDER.length;
    const activeId = ORDER[activeIndex];
    const leftId = ORDER[(activeIndex + ORDER.length - 1) % ORDER.length];

    root.dataset.activeId = activeId;
    const aboutSection = document.getElementById('about');
    if (aboutSection) aboutSection.dataset.activeCrest = activeId;

    const meta = metaMap.get(activeId);
    if (meta) {
      root.style.setProperty('--tri-accent', meta.accent);
      root.style.setProperty('--tri-rgb', meta.rgb);
      if (titleEl) titleEl.textContent = meta.title;
      if (descEl) descEl.textContent = meta.desc;
    }

    nodes.forEach((node) => {
      const id = node.dataset.triNode as CrestId;
      const slot = id === activeId ? 'center' : id === leftId ? 'left' : 'right';
      node.dataset.slot = slot;
      node.setAttribute('aria-pressed', id === activeId ? 'true' : 'false');
    });

    tabs.forEach((tab) => {
      const id = tab.dataset.triTab as CrestId;
      tab.setAttribute('aria-selected', id === activeId ? 'true' : 'false');
    });

    if (withPulse) triggerPulse();
  };

  const restartAutoRotate = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (reduced) return;
    timerId = window.setInterval(() => {
      if (!isPaused && !document.hidden) {
        applyActive(activeIndex + 1, true);
      }
    }, AUTO_ROTATE_MS);
  };

  const cleanups: Array<() => void> = [];

  const handleSelect = (id: CrestId) => {
    const idx = ORDER.indexOf(id);
    if (idx < 0 || idx === activeIndex) return;
    applyActive(idx, true);
    restartAutoRotate();
  };

  nodes.forEach((node) => {
    const id = node.dataset.triNode as CrestId;
    const onClick = () => handleSelect(id);
    node.addEventListener('click', onClick);
    cleanups.push(() => node.removeEventListener('click', onClick));
  });

  tabs.forEach((tab) => {
    const id = tab.dataset.triTab as CrestId;
    const onClick = () => handleSelect(id);
    tab.addEventListener('click', onClick);
    cleanups.push(() => tab.removeEventListener('click', onClick));
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      applyActive(activeIndex + 1, true);
      restartAutoRotate();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      applyActive(activeIndex - 1, true);
      restartAutoRotate();
    }
  };
  root.addEventListener('keydown', onKeyDown);
  cleanups.push(() => root.removeEventListener('keydown', onKeyDown));

  const onEnter = () => {
    isPaused = true;
  };
  const onLeave = () => {
    isPaused = false;
    root.style.setProperty('--tilt-x', '0deg');
    root.style.setProperty('--tilt-y', '0deg');
  };
  const onFocusIn = () => {
    isPaused = true;
  };
  const onFocusOut = (e: FocusEvent) => {
    if (!root.contains(e.relatedTarget as Node | null)) isPaused = false;
  };

  root.addEventListener('pointerenter', onEnter);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  cleanups.push(() => {
    root.removeEventListener('pointerenter', onEnter);
    root.removeEventListener('pointerleave', onLeave);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
  });

  // Gentle 3D talisman tilt on desktop pointer hover
  if (stage && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      root.style.setProperty('--tilt-x', `${(-ny * 10).toFixed(2)}deg`);
      root.style.setProperty('--tilt-y', `${(nx * 12).toFixed(2)}deg`);
    };
    stage.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => stage.removeEventListener('pointermove', onMove));
  }

  applyActive(activeIndex, false);
  restartAutoRotate();

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
    if (pulseTimeoutId !== null) window.clearTimeout(pulseTimeoutId);
    cleanups.forEach((fn) => fn());
  };
}
