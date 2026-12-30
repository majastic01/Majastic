import Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './webgl/quality';

export interface SmoothScrollController {
  raf: (timeMs: number) => void;
  getProgress: () => number;
  scrollTo: (
    target: string | number | HTMLElement,
    options?: { immediate?: boolean; offset?: number }
  ) => void;
  stop: () => void;
  start: () => void;
  resize: () => void;
  destroy: () => void;
}

export function createSmoothScroll(
  onProgress?: (progress: number) => void
): SmoothScrollController {
  const reduced = prefersReducedMotion();

  if (reduced) {
    const handleNativeScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      onProgress?.(progress);
    };

    window.addEventListener('scroll', handleNativeScroll, { passive: true });
    handleNativeScroll();

    return {
      raf: () => {},
      getProgress: () => {
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        return Math.min(1, Math.max(0, window.scrollY / maxScroll));
      },
      scrollTo: (target) => {
        if (typeof target === 'number') {
          window.scrollTo({ top: target, behavior: 'auto' });
        } else if (typeof target === 'string') {
          document.querySelector(target)?.scrollIntoView({ behavior: 'auto' });
        } else {
          target.scrollIntoView({ behavior: 'auto' });
        }
      },
      stop: () => {},
      start: () => {},
      resize: () => {},
      destroy: () => {
        window.removeEventListener('scroll', handleNativeScroll);
      },
    };
  }

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false, // Driven strictly by our single unified gsap.ticker loop
  });

  lenis.on('scroll', (instance) => {
    ScrollTrigger.update();
    onProgress?.(instance.progress ?? 0);
  });

  return {
    raf: (timeMs: number) => lenis.raf(timeMs),
    getProgress: () => lenis.progress ?? 0,
    scrollTo: (target, options) => {
      lenis.scrollTo(target, {
        immediate: options?.immediate ?? false,
        offset: options?.offset ?? (typeof target === 'number' ? 0 : -72),
      });
    },
    stop: () => lenis.stop(),
    start: () => lenis.start(),
    resize: () => lenis.resize(),
    destroy: () => lenis.destroy(),
  };
}
