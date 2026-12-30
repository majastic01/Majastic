import gsap from 'gsap';
import { prefersReducedMotion } from '../webgl/quality';
import type { Experience } from '../webgl/Experience';
import type { SmoothScrollController } from '../smoothScroll';

interface GatewayDeps {
  getExperience: () => Experience | null;
  getSmoothScroll: () => SmoothScrollController | null;
  closeMenuIfOpen?: () => void;
}

/**
 * Option D Gateway Controller (Interactive Footer Tower + Divisi 02 + Menu shortcut):
 *  - Hovering the central Gateway Tower (or footer link) illuminates the spire aura & beam.
 *  - Clicking from above (`services` / `menu`) smoothly glides down to the city horizon first.
 *  - Entering physically parts the left & right city wings outward, zooms into the tower's
 *    ring portal, parts two obsidian monolith sanctuary doors revealing a glowing vertical
 *    corridor of light, then awakens & FLIP-docks the Majastic Web crest inside pure white.
 */
export function bindGatewayTransition(deps: GatewayDeps): () => void {
  const overlay = document.querySelector<HTMLElement>('[data-gateway-overlay]');
  const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-gateway-trigger]'));
  const spotlightTriggers = Array.from(
    document.querySelectorAll<HTMLElement>('[data-gateway-spotlight-trigger]')
  );
  if (!overlay || (!triggers.length && !spotlightTriggers.length)) return () => {};

  const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

  const corridor = overlay.querySelector<HTMLElement>('[data-gateway-corridor]');
  const seam = overlay.querySelector<HTMLElement>('[data-gateway-seam]');
  const depthFrame = overlay.querySelector<HTMLElement>('[data-gateway-depth-frame]');
  const doorLeft = overlay.querySelector<HTMLElement>('[data-gateway-door-left]');
  const doorRight = overlay.querySelector<HTMLElement>('[data-gateway-door-right]');
  const whiteVeil = overlay.querySelector<HTMLElement>('[data-gateway-white]');
  const markImg = overlay.querySelector<HTMLElement>('[data-gateway-mark-img]');
  const sheen = overlay.querySelector<HTMLElement>('[data-gateway-sheen]');
  const landing = overlay.querySelector<HTMLElement>('[data-gateway-landing]');
  const reveals = Array.from(overlay.querySelectorAll<HTMLElement>('[data-gateway-reveal]'));
  const closeBtns = Array.from(overlay.querySelectorAll<HTMLButtonElement>('[data-gateway-close]'));

  let activeTl: gsap.core.Timeline | null = null;
  let scrollTimer: number | undefined;
  let isOpen = false;
  let isPlaying = false;

  const getCityElements = () => ({
    footer: document.querySelector<HTMLElement>('[data-site-footer]'),
    skyline: document.querySelector<HTMLElement>('[data-city-skyline]'),
    cityFar: document.querySelector<SVGGElement>('[data-city-far]'),
    cityLeft: document.querySelector<SVGGElement>('[data-city-left]'),
    cityRight: document.querySelector<SVGGElement>('[data-city-right]'),
    gatewayTower: document.querySelector<SVGGElement>('[data-city-gateway]'),
    footerContent: document.querySelector<HTMLElement>('[data-footer-content]'),
    mainContent: document.getElementById('main-content'),
    header: document.querySelector<HTMLElement>('[data-site-header]'),
  });

  const resetWorldProps = () => {
    const {
      footer,
      skyline,
      cityFar,
      cityLeft,
      cityRight,
      gatewayTower,
      footerContent,
      mainContent,
      header,
    } = getCityElements();
    const els = [
      cityFar,
      cityLeft,
      cityRight,
      gatewayTower,
      footerContent,
      mainContent,
      header,
    ].filter(Boolean) as Array<HTMLElement | SVGElement>;
    if (els.length) {
      gsap.killTweensOf(els);
      gsap.set(els, { clearProps: 'transform,transformOrigin,opacity,pointerEvents' });
    }
    if (footer) delete footer.dataset.gatewayEntering;
    if (skyline) {
      delete skyline.dataset.gatewayEntering;
      skyline.dataset.gatewayHover = 'false';
    }
    const exp = deps.getExperience();
    exp?.releaseIntroCamera();
    exp?.setAmbientBoost(0);
  };

  const resetOverlayProps = () => {
    const targets = [
      corridor,
      seam,
      depthFrame,
      doorLeft,
      doorRight,
      whiteVeil,
      markImg,
      sheen,
      landing,
      ...reveals,
    ].filter(Boolean) as HTMLElement[];
    gsap.killTweensOf(targets);

    overlay.style.display = 'none';
    overlay.style.pointerEvents = 'none';
    overlay.setAttribute('aria-hidden', 'true');
  };

  const closeGateway = () => {
    if (!isOpen && !isPlaying) return;
    window.clearTimeout(scrollTimer);
    activeTl?.kill();
    activeTl = null;
    isPlaying = false;

    const scroll = deps.getSmoothScroll();
    resetWorldProps();

    if (prefersReducedMotion()) {
      resetOverlayProps();
      isOpen = false;
      scroll?.start();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        resetOverlayProps();
        isOpen = false;
        scroll?.start();
      },
    });
    activeTl = tl;

    if (landing) tl.to(landing, { opacity: 0, duration: 0.38, ease: 'power2.out' }, 0);
    if (whiteVeil) tl.to(whiteVeil, { opacity: 0, duration: 0.48, ease: 'power2.out' }, 0.06);
    if (corridor) tl.set(corridor, { opacity: 0 }, 0);
    if (seam) tl.set(seam, { opacity: 0 }, 0);
    if (doorLeft) tl.set(doorLeft, { opacity: 0 }, 0);
    if (doorRight) tl.set(doorRight, { opacity: 0 }, 0);
  };

  const playSequence = () => {
    if (isPlaying) return;
    activeTl?.kill();
    isPlaying = true;
    isOpen = true;

    const exp = deps.getExperience();
    const scroll = deps.getSmoothScroll();
    scroll?.stop();

    const {
      footer,
      skyline,
      cityFar,
      cityLeft,
      cityRight,
      gatewayTower,
      footerContent,
      mainContent,
      header,
    } = getCityElements();
    if (footer) footer.dataset.gatewayEntering = 'true';
    if (skyline) {
      skyline.dataset.gatewayEntering = 'true';
      skyline.dataset.gatewayHover = 'true';
    }

    overlay.style.display = 'block';
    overlay.style.pointerEvents = 'auto';
    overlay.setAttribute('aria-hidden', 'false');

    // Reset overlay pieces cleanly before timeline runs
    if (corridor) gsap.set(corridor, { opacity: 0 });
    if (seam) gsap.set(seam, { opacity: 0, scaleY: 0.2, scaleX: 0.6 });
    if (depthFrame) gsap.set(depthFrame, { scaleX: 0.42, scaleY: 1, opacity: 1 });
    if (doorLeft) gsap.set(doorLeft, { opacity: 0, xPercent: 0 });
    if (doorRight) gsap.set(doorRight, { opacity: 0, xPercent: 0 });
    if (whiteVeil) gsap.set(whiteVeil, { opacity: 0 });
    if (markImg) {
      gsap.set(markImg, { clearProps: 'transform,x,y,scale' });
      gsap.set(markImg, { opacity: 0, scale: 0.94 });
    }
    if (sheen) gsap.set(sheen, { xPercent: -115, opacity: 0 });
    if (landing) gsap.set(landing, { opacity: 0, pointerEvents: 'none' });
    if (reveals.length) gsap.set(reveals, { opacity: 0, y: 14 });

    if (prefersReducedMotion()) {
      if (whiteVeil) gsap.set(whiteVeil, { opacity: 1 });
      if (landing) gsap.set(landing, { opacity: 1, pointerEvents: 'auto' });
      if (markImg) gsap.set(markImg, { opacity: 1, scale: 1 });
      if (reveals.length) gsap.set(reveals, { opacity: 1, y: 0 });
      isPlaying = false;
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        isPlaying = false;
      },
    });
    activeTl = tl;

    // ---- ACT 1 (0.00 -> 0.96s): City wings part visibly outward; camera walks unclipped into Gateway Tower ----
    if (header) tl.to(header, { opacity: 0, y: -12, duration: 0.28, ease: 'power2.out' }, 0);
    if (mainContent) tl.to(mainContent, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0);
    if (footerContent) {
      tl.to(footerContent, { opacity: 0, y: 18, duration: 0.3, ease: 'power2.out' }, 0);
    }

    exp?.setIntroCamera(4.6, -0.18);
    exp?.setAmbientBoost(0.45);
    exp?.triggerPulseSurge();

    if (cityLeft) {
      tl.to(
        cityLeft,
        {
          x: -360,
          scale: 1.48,
          opacity: 0.16,
          svgOrigin: '420 420',
          duration: 0.96,
          ease: 'power2.inOut',
        },
        0.02
      );
    }
    if (cityRight) {
      tl.to(
        cityRight,
        {
          x: 360,
          scale: 1.48,
          opacity: 0.16,
          svgOrigin: '1180 420',
          duration: 0.96,
          ease: 'power2.inOut',
        },
        0.02
      );
    }
    if (cityFar) {
      tl.to(
        cityFar,
        {
          scale: 1.32,
          opacity: 0.28,
          svgOrigin: '800 360',
          duration: 0.96,
          ease: 'power2.inOut',
        },
        0.02
      );
    }
    if (gatewayTower) {
      tl.to(
        gatewayTower,
        {
          scale: 6.2,
          svgOrigin: '800 318',
          duration: 0.98,
          ease: 'power2.inOut',
        },
        0.02
      );
    }

    // Sanctuary light-seam rises continuously from the Citadel Gateway beam
    if (seam) {
      tl.to(seam, { opacity: 0.95, scaleY: 1, scaleX: 1.2, duration: 0.42, ease: 'power2.out' }, 0.36);
      tl.to(seam, { opacity: 0, scaleX: 4.5, duration: 0.34, ease: 'power2.in' }, 0.82);
    }

    // ---- ACT 2 (0.72 -> 1.88s): Physical obsidian monolith doors slide open -> luminous corridor widens ----
    tl.addLabel('doors', 0.72);

    if (corridor) tl.to(corridor, { opacity: 1, duration: 0.34, ease: 'power2.out' }, 'doors');
    if (doorLeft) {
      tl.to(doorLeft, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 'doors');
      tl.to(doorLeft, { xPercent: -104, duration: 0.84, ease: 'power3.inOut' }, 'doors+=0.14');
    }
    if (doorRight) {
      tl.to(doorRight, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 'doors');
      tl.to(doorRight, { xPercent: 104, duration: 0.84, ease: 'power3.inOut' }, 'doors+=0.14');
    }
    if (depthFrame) {
      tl.to(depthFrame, { scaleX: 6.2, duration: 0.82, ease: 'power3.inOut' }, 'doors+=0.2');
    }

    // Wash cleanly into pure serene white canvas (#f6f9fb)
    if (whiteVeil) {
      tl.to(whiteVeil, { opacity: 1, duration: 0.46, ease: 'power2.inOut' }, 'doors+=0.66');
    }

    // Silently restore underlying city skyline behind the opaque white canvas
    tl.call(
      () => {
        resetWorldProps();
        if (corridor) gsap.set(corridor, { opacity: 0 });
        if (seam) gsap.set(seam, { opacity: 0 });
        if (doorLeft) gsap.set(doorLeft, { opacity: 0 });
        if (doorRight) gsap.set(doorRight, { opacity: 0 });
      },
      [],
      1.86
    );

    // ---- ACT 3 (1.90 -> 3.05s): Centered Majastic logo awakens + maintenance notice & return CTA ----
    tl.addLabel('awaken', 1.9);

    if (landing) {
      tl.to(landing, { opacity: 1, pointerEvents: 'auto', duration: 0.34, ease: 'power2.out' }, 'awaken');
    }
    if (markImg) {
      tl.to(markImg, { opacity: 1, scale: 1, duration: 0.68, ease: 'power3.out' }, 'awaken');
    }
    if (sheen) {
      tl.to(sheen, { opacity: 1, duration: 0.14 }, 'awaken+=0.2');
      tl.to(sheen, { xPercent: 118, duration: 0.72, ease: 'power2.inOut' }, 'awaken+=0.2');
      tl.to(sheen, { opacity: 0, duration: 0.16 }, 'awaken+=0.82');
    }
    if (reveals.length) {
      tl.to(
        reveals,
        {
          opacity: 1,
          y: 0,
          duration: 0.56,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        'awaken+=0.42'
      );
    }
  };

  const setSpotlight = (active: boolean) => {
    const { footer, skyline } = getCityElements();
    const val = active ? 'true' : 'false';
    if (skyline) skyline.dataset.gatewaySpotlight = val;
    if (footer) footer.dataset.gatewaySpotlight = val;
  };

  const syncSpotlightWithScroll = () => {
    if (!isDesktop() || isOpen || isPlaying) return;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const distToBottom = maxScroll - window.scrollY;
    if (distToBottom <= 120) {
      setSpotlight(true);
    } else if (distToBottom > 240) {
      setSpotlight(false);
    }
  };

  const spotlightTowerFromCta = () => {
    window.clearTimeout(scrollTimer);
    deps.closeMenuIfOpen?.();

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const distToBottom = Math.abs(maxScroll - window.scrollY);
    const illuminate = () => {
      setSpotlight(true);
      deps.getExperience()?.triggerPulseSurge();
    };

    if (distToBottom < 90 || prefersReducedMotion()) {
      illuminate();
      return;
    }

    const scroll = deps.getSmoothScroll();
    if (scroll) {
      scroll.scrollTo(maxScroll, { immediate: false, offset: 0 });
    } else {
      window.scrollTo({ top: maxScroll, behavior: 'smooth' });
    }

    scrollTimer = window.setTimeout(() => {
      illuminate();
    }, 820);
  };

  const launchFromTrigger = (source: string) => {
    window.clearTimeout(scrollTimer);
    deps.closeMenuIfOpen?.();

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const distToBottom = Math.abs(maxScroll - window.scrollY);

    // If clicked directly on footer tower (or footer link), enter immediately!
    if (source === 'tower' || source === 'footer') {
      playSequence();
      return;
    }

    // Desktop UX: guide the visitor down & illuminate the Citadel tower so THEY choose to click it!
    if (isDesktop() && (source === 'services' || source === 'menu')) {
      spotlightTowerFromCta();
      return;
    }

    // Mobile / compact fallback: glide down & enter directly until mobile tower UX is finalized.
    if (distToBottom < 90 || prefersReducedMotion()) {
      playSequence();
      return;
    }

    const scroll = deps.getSmoothScroll();
    if (scroll) {
      scroll.scrollTo(maxScroll, { immediate: false, offset: 0 });
    } else {
      window.scrollTo({ top: maxScroll, behavior: 'smooth' });
    }
    scrollTimer = window.setTimeout(() => {
      playSequence();
    }, 950);
  };

  // Bind triggers & diegetic hover illumination on the footer Gateway Tower
  const listeners: Array<() => void> = [];
  for (const el of triggers) {
    const source = el.dataset.gatewayTrigger ?? 'footer';
    const onClick = (e: Event) => {
      e.preventDefault();
      launchFromTrigger(source);
    };
    el.addEventListener('click', onClick);
    listeners.push(() => el.removeEventListener('click', onClick));

    if (source === 'tower' || source === 'footer') {
      const onEnter = () => {
        const sky = document.querySelector<HTMLElement>('[data-city-skyline]');
        if (sky) sky.dataset.gatewayHover = 'true';
      };
      const onLeave = () => {
        if (isOpen || isPlaying) return;
        const sky = document.querySelector<HTMLElement>('[data-city-skyline]');
        if (sky) sky.dataset.gatewayHover = 'false';
      };
      el.addEventListener('pointerenter', onEnter, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });
      el.addEventListener('focus', onEnter);
      el.addEventListener('blur', onLeave);
      listeners.push(() => {
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('focus', onEnter);
        el.removeEventListener('blur', onLeave);
      });
    }
  }

  for (const el of spotlightTriggers) {
    const onClick = (e: Event) => {
      e.preventDefault();
      spotlightTowerFromCta();
    };
    el.addEventListener('click', onClick);
    listeners.push(() => el.removeEventListener('click', onClick));
  }

  for (const btn of closeBtns) {
    btn.addEventListener('click', closeGateway);
    listeners.push(() => btn.removeEventListener('click', closeGateway));
  }

  window.addEventListener('scroll', syncSpotlightWithScroll, { passive: true });
  listeners.push(() => window.removeEventListener('scroll', syncSpotlightWithScroll));
  syncSpotlightWithScroll();

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) closeGateway();
  };
  window.addEventListener('keydown', onKeyDown);
  listeners.push(() => window.removeEventListener('keydown', onKeyDown));

  return () => {
    window.clearTimeout(scrollTimer);
    activeTl?.kill();
    for (const off of listeners) off();
    if (isOpen) {
      resetWorldProps();
      resetOverlayProps();
      deps.getSmoothScroll()?.start();
    }
  };
}