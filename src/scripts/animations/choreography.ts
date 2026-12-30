import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { prefersReducedMotion } from '../webgl/quality';
import { initWorkflowSerpentine } from './workflowPath';
import { initTeamShowcase } from './teamShowcase';

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface PageAnimationsHandle {
  revert: () => void;
}

export interface PageChoreographyOptions {
  /**
   * When true, skips fade/slide entrance animations on `[data-split-reveal="hero"]`
   * and `[data-reveal="hero"]`.
   */
  skipHeroReveal?: boolean;
  /**
   * Optional callbacks for smoothly tinting the persistent WebGL ambient shader.
   */
  onChapterTint?: (colorA: string, colorB: string) => void;
  onChapterReset?: () => void;
}

/**
 * Initializes tactile, reliable GSAP SplitText reveals, ScrollTrigger entrances,
 * interactive 01-03 stage choreography (zero forced scroll pinning!), magnetic
 * micro-interactions, and the winding serpentine SVG workflow on all viewports.
 *
 * Reliability rule: NO `autoSplit: true` re-hiding on resize, NO `pin: true` scroll-jacking,
 * and every ScrollTrigger uses `once: true` + `fastScrollEnd: true` so elements NEVER vanish prematurely.
 */
export async function initPageChoreography(
  options: PageChoreographyOptions = {}
): Promise<PageAnimationsHandle> {
  const reduced = prefersReducedMotion();
  const skipHeroReveal = options.skipHeroReveal ?? false;

  if ('fonts' in document) {
    await document.fonts.ready;
  }

  const cleanups: Array<() => void> = [];

  // Bind interactive 01-03 Focus Stage (works identically with smooth GSAP transitions OR instant reduced-motion)
  const servicesStage = document.querySelector<HTMLElement>('[data-services-stage]');
  if (servicesStage) {
    const tabs = Array.from(servicesStage.querySelectorAll<HTMLButtonElement>('[data-chapter-tab]'));
    const copies = Array.from(servicesStage.querySelectorAll<HTMLElement>('[data-chapter-copy]'));
    const arts = Array.from(servicesStage.querySelectorAll<HTMLElement>('[data-chapter-art]'));
    const indicator = servicesStage.querySelector<HTMLElement>('[data-chapter-indicator]');
    const counterEl = servicesStage.querySelector<HTMLElement>('[data-chapter-counter]');
    const platformEl = servicesStage.querySelector<HTMLElement>('[data-chapter-platform]');
    const prevBtn = servicesStage.querySelector<HTMLButtonElement>('[data-chapter-prev]');
    const nextBtn = servicesStage.querySelector<HTMLButtonElement>('[data-chapter-next]');

    let activeIdx = 0;
    let switchTl: gsap.core.Timeline | null = null;

    const goToChapter = (nextIdx: number, animate = true) => {
      const total = tabs.length;
      if (!total) return;
      const target = ((nextIdx % total) + total) % total;
      if (target === activeIdx && animate) return;

      const prevIdx = activeIdx;
      activeIdx = target;

      servicesStage.dataset.activeChapter = String(target);
      if (counterEl) counterEl.textContent = `0${target + 1}`;
      const activeTab = tabs[target];
      if (platformEl && activeTab?.dataset.platformLabel) {
        platformEl.textContent = activeTab.dataset.platformLabel;
      }

      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', i === target ? 'true' : 'false');
      });

      const tintA = activeTab?.dataset.tintA;
      const tintB = activeTab?.dataset.tintB;
      if (tintA && tintB) {
        options.onChapterTint?.(tintA, tintB);
      }

      const prevCopy = copies[prevIdx];
      const nextCopy = copies[target];
      const prevArt = arts[prevIdx];
      const nextArt = arts[target];

      switchTl?.kill();

      if (!animate || reduced) {
        if (indicator) gsap.set(indicator, { xPercent: target * 100 });
        copies.forEach((c, i) => {
          gsap.set(c, {
            opacity: i === target ? 1 : 0,
            visibility: i === target ? 'visible' : 'hidden',
            pointerEvents: i === target ? 'auto' : 'none',
          });
        });
        arts.forEach((a, i) => {
          gsap.set(a, {
            opacity: i === target ? 1 : 0,
            visibility: i === target ? 'visible' : 'hidden',
            scale: 1,
            rotationY: 0,
          });
        });
        return;
      }

      const tl = gsap.timeline();
      switchTl = tl;

      // 1. Glide active underline smoothly
      if (indicator) {
        tl.to(indicator, { xPercent: target * 100, duration: 0.52, ease: 'power3.out' }, 0);
      }

      // 2. Exit previous copy & artwork cleanly
      if (prevCopy && prevCopy !== nextCopy) {
        tl.to(
          prevCopy,
          {
            opacity: 0,
            y: -14,
            duration: 0.24,
            ease: 'power2.in',
            onComplete: () => {
              gsap.set(prevCopy, { visibility: 'hidden', pointerEvents: 'none', y: 0 });
            },
          },
          0
        );
      }
      if (prevArt && prevArt !== nextArt) {
        tl.to(
          prevArt,
          {
            opacity: 0,
            scale: 0.92,
            rotationY: 8,
            duration: 0.28,
            ease: 'power2.in',
            onComplete: () => {
              gsap.set(prevArt, { visibility: 'hidden', pointerEvents: 'none' });
            },
          },
          0
        );
      }

      // 3. Choreographed staggered entrance of incoming copy + 3D artwork reveal
      if (nextCopy) {
        const items = nextCopy.querySelectorAll<HTMLElement>('[data-anim-item]');
        gsap.set(nextCopy, { visibility: 'visible', pointerEvents: 'auto', opacity: 1, y: 0 });
        tl.fromTo(
          items,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.58,
            stagger: 0.055,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.16
        );
      }
      if (nextArt) {
        gsap.set(nextArt, { visibility: 'visible', pointerEvents: 'auto' });
        tl.fromTo(
          nextArt,
          { opacity: 0, scale: 0.9, rotationY: -9 },
          {
            opacity: 1,
            scale: 1,
            rotationY: 0,
            duration: 0.72,
            ease: 'expo.out',
            clearProps: 'transform',
          },
          0.14
        );
      }
    };

    const tabHandlers: Array<{ el: HTMLElement; fn: () => void }> = [];
    tabs.forEach((tab, i) => {
      const fn = () => goToChapter(i, true);
      tab.addEventListener('click', fn);
      tabHandlers.push({ el: tab, fn });
    });

    if (prevBtn) {
      const fn = () => goToChapter(activeIdx - 1, true);
      prevBtn.addEventListener('click', fn);
      tabHandlers.push({ el: prevBtn, fn });
    }
    if (nextBtn) {
      const fn = () => goToChapter(activeIdx + 1, true);
      nextBtn.addEventListener('click', fn);
      tabHandlers.push({ el: nextBtn, fn });
    }

    cleanups.push(() => {
      switchTl?.kill();
      for (const { el, fn } of tabHandlers) el.removeEventListener('click', fn);
    });
  }

  const ctx = gsap.context(() => {
    // Grounded Citadel Horizon emergence (stays anchored at viewport bottom; fades out of dusk mist on approach)
    const citySkyline = document.querySelector<HTMLElement>('[data-city-skyline]');
    const siteFooter = document.querySelector<HTMLElement>('[data-site-footer]');
    if (citySkyline) {
      gsap.set(citySkyline, { opacity: 0 });
    }

    if (reduced) {
      gsap.set('[data-split-reveal], [data-reveal], [data-stagger-item]', {
        clearProps: 'all',
        opacity: 1,
      });
      if (citySkyline && siteFooter) {
        ScrollTrigger.create({
          trigger: siteFooter,
          start: 'top bottom+=220',
          onEnter: () => gsap.set(citySkyline, { opacity: 1 }),
          onEnterBack: () => gsap.set(citySkyline, { opacity: 1 }),
          onLeaveBack: () => gsap.set(citySkyline, { opacity: 0 }),
        });
      }
      return;
    }

    const isAlreadyInView = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.92;
    };

    // 1. Editorial SplitText line reveals (NO autoSplit re-hide bug, guaranteed once: true!)
    const splitTargets = gsap.utils.toArray<HTMLElement>('[data-split-reveal]');
    for (const el of splitTargets) {
      const isHero = el.dataset.splitReveal === 'hero';
      if (isHero && skipHeroReveal) continue;
      const delay = Number(el.dataset.delay ?? 0);

      const split = SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        aria: 'auto',
      });

      const playNow = isHero || isAlreadyInView(el);

      gsap.fromTo(
        split.lines,
        { yPercent: 108, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: isHero ? 0.95 : 0.82,
          stagger: 0.08,
          delay,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
          scrollTrigger: playNow
            ? undefined
            : {
                trigger: el,
                start: 'top 90%',
                once: true,
                fastScrollEnd: true,
              },
        }
      );

      cleanups.push(() => split.revert());
    }

    // 2. Smooth, tactile block & card reveals (never hide already-passed elements)
    const revealTargets = gsap.utils.toArray<HTMLElement>('[data-reveal]');
    for (const el of revealTargets) {
      const isHero = el.dataset.reveal === 'hero';
      if (isHero && skipHeroReveal) continue;
      const delay = Number(el.dataset.delay ?? 0);
      const playNow = isHero || isAlreadyInView(el);

      gsap.fromTo(
        el,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          delay,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: playNow
            ? undefined
            : {
                trigger: el,
                start: 'top 90%',
                once: true,
                fastScrollEnd: true,
              },
        }
      );
    }

    // 3. Stagger groups (bento cards, metrics, team cards) — crisp spring-like stagger rise
    const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-stagger-group]');
    for (const group of staggerGroups) {
      const items = group.querySelectorAll<HTMLElement>('[data-stagger-item]');
      if (!items.length) continue;
      const playNow = isAlreadyInView(group);

      gsap.fromTo(
        items,
        { y: 32, scale: 0.97, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.72,
          stagger: 0.085,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: playNow
            ? undefined
            : {
                trigger: group,
                start: 'top 90%',
                once: true,
                fastScrollEnd: true,
              },
        }
      );
    }

    // 4. Two-tone scroll-scrubbed word reveal (stays readable even before scroll reaches end)
    const wordRevealTargets = gsap.utils.toArray<HTMLElement>('[data-word-reveal]');
    for (const el of wordRevealTargets) {
      const split = SplitText.create(el, {
        type: 'words',
        aria: 'auto',
      });
      gsap.fromTo(
        split.words,
        { opacity: 0.34 },
        {
          opacity: 1,
          stagger: 0.06,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            end: 'top 36%',
            scrub: 0.4,
          },
        }
      );
      cleanups.push(() => split.revert());
    }

    // 5. Gentle WebGL ambient tint sync when scrolling over #services (zero pinning!)
    if (servicesStage && (options.onChapterTint || options.onChapterReset)) {
      const syncActiveTint = () => {
        const activeTab = servicesStage.querySelector<HTMLElement>(
          '[data-chapter-tab][aria-selected="true"]'
        );
        const tintA = activeTab?.dataset.tintA;
        const tintB = activeTab?.dataset.tintB;
        if (tintA && tintB) options.onChapterTint?.(tintA, tintB);
      };

      ScrollTrigger.create({
        trigger: servicesStage,
        start: 'top 65%',
        end: 'bottom 35%',
        onEnter: syncActiveTint,
        onEnterBack: syncActiveTint,
        onLeave: () => options.onChapterReset?.(),
        onLeaveBack: () => options.onChapterReset?.(),
      });
    }

    // 6. Subtle downward-settling scroll parallax on Hero framing ornaments
    const heroSection = document.getElementById('home');
    const parallaxLayers = gsap.utils.toArray<HTMLElement>('[data-hero-parallax]');
    if (heroSection && parallaxLayers.length) {
      for (const layer of parallaxLayers) {
        const distance = Number(layer.dataset.heroParallax ?? 56);
        gsap.to(layer, {
          y: distance,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      }
    }

    // 6b. Calm horizon emergence of the fixed Citadel skyline (zero upward lifting!)
    if (citySkyline && siteFooter) {
      gsap.fromTo(
        citySkyline,
        { opacity: 0 },
        {
          opacity: 1,
          ease: 'power1.out',
          scrollTrigger: {
            trigger: siteFooter,
            start: 'top bottom+=380',
            end: 'bottom bottom',
            scrub: 0.45,
          },
        }
      );
    }
  });

  // 7. Pointer-fine magnetic micro-interactions, cursor & card spotlight
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!reduced && isFinePointer) {
    const magnetics = document.querySelectorAll<HTMLElement>('[data-magnetic]');
    for (const el of magnetics) {
      const strength = Number(el.dataset.magneticStrength ?? 0.25);
      const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });

      const onMove = (e: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        xTo(relX * strength);
        yTo(relY * strength);
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });

      cleanups.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        gsap.set(el, { clearProps: 'x,y' });
      });
    }

    const cursor = document.getElementById('majastic-cursor');
    if (cursor) {
      const interactives = document.querySelectorAll<HTMLElement>(
        'a, button, select, [data-cursor-active]'
      );
      const activate = () => cursor.setAttribute('data-active', 'true');
      const deactivate = () => cursor.setAttribute('data-active', 'false');

      for (const el of interactives) {
        el.addEventListener('pointerenter', activate, { passive: true });
        el.addEventListener('pointerleave', deactivate, { passive: true });
      }

      cleanups.push(() => {
        deactivate();
        for (const el of interactives) {
          el.removeEventListener('pointerenter', activate);
          el.removeEventListener('pointerleave', deactivate);
        }
      });
    }

    const cards = document.querySelectorAll<HTMLElement>('.studio-card');
    for (const card of cards) {
      const onCardMove = (e: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
      };
      card.addEventListener('pointermove', onCardMove, { passive: true });
      cleanups.push(() => card.removeEventListener('pointermove', onCardMove));
    }
  }

  // 8. Winding ("nguler") dynamic SVG workflow conduit & rune nodes (Desktop + Mobile!)
  cleanups.push(initWorkflowSerpentine());

  // 9. Hybrid Cutout Team Showcase (Homepage Interactive Roster + /team Editorial Stage)
  cleanups.push(initTeamShowcase());

  ScrollTrigger.refresh();

  return {
    revert: () => {
      for (const fn of cleanups) fn();
      ctx.revert();
    },
  };
}