import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE } from '@data/site';
import type { Experience } from './webgl/Experience';
import { detectQualityProfile, prefersReducedMotion } from './webgl/quality';
import type { SceneMood } from './webgl/World';
import { createSmoothScroll, type SmoothScrollController } from './smoothScroll';
import { initPageChoreography, type PageAnimationsHandle } from './animations/choreography';
import { bindGatewayTransition } from './animations/gatewayTransition';
import { bindTriLogoOrb } from './animations/triLogoOrb';
import { bindActivitiesAccordion } from './animations/activitiesAccordion';
import { bindContactChatbot, type ContactChatbotHandle } from './animations/contactChatbot';

declare global {
  interface Window {
    __MAJASTIC_APP__?: MajasticRuntime;
  }
}

class MajasticRuntime {
  private experience: Experience | null = null;
  private webglInitPromise: Promise<void> | null = null;
  private smoothScroll: SmoothScrollController | null = null;
  private pageAnimations: PageAnimationsHandle | null = null;
  private anchorCleanup: (() => void) | null = null;
  private chatbotHandle: ContactChatbotHandle | null = null;
  private topicCleanup: (() => void) | null = null;
  private headerCleanup: (() => void) | null = null;
  private menuCleanup: (() => void) | null = null;
  private gatewayCleanup: (() => void) | null = null;
  private triOrbCleanup: (() => void) | null = null;
  private activitiesAccordionCleanup: (() => void) | null = null;
  private whatsappCleanup: (() => void) | null = null;
  private closeMenuFn: (() => void) | null = null;
  private footerCleanup: (() => void) | null = null;
  private activeIntroTimeline: gsap.core.Timeline | null = null;
  private activeHeroTimeline: gsap.core.Timeline | null = null;
  private introPlayedOnce = false;
  private skipDuplicateInitialPageLoad = false;
  private initialBootKey = '';
  private tickerBound = false;
  private lastTickerTime = 0;

  boot(): void {
    this.webglInitPromise = this.initPersistentWebGL();
    this.initPersistentCursor();
    this.bindUnifiedTicker();
    this.initialBootKey = `${window.location.pathname}${window.location.search}`;
    this.skipDuplicateInitialPageLoad = true;
    this.bindAstroLifecycle();
    void this.onPageLoad();
  }

  private async initPersistentWebGL(): Promise<void> {
    const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;

    const quality = detectQualityProfile(SITE.features.postProcessing);
    if (quality.tier === 'disabled') {
      canvas.parentElement?.classList.add('webgl-fallback-bg');
      canvas.style.display = 'none';
      return;
    }

    try {
      const { Experience: ExperienceClass } = await import('./webgl/Experience');
      this.experience = new ExperienceClass(canvas, SITE.features.postProcessing);
    } catch {
      canvas.parentElement?.classList.add('webgl-fallback-bg');
      canvas.style.display = 'none';
    }
  }

  private initPersistentCursor(): void {
    if (!SITE.features.customCursor || prefersReducedMotion()) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const cursor = document.getElementById('majastic-cursor');
    if (!cursor) return;

    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.24, ease: 'power3.out' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.24, ease: 'power3.out' });

    window.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        const size = cursor.offsetWidth || 14;
        xTo(e.clientX - size / 2);
        yTo(e.clientY - size / 2);
      },
      { passive: true }
    );
  }

  /**
   * Single RAF loop via `gsap.ticker` driving Lenis + Three.js Experience in lockstep.
   */
  private bindUnifiedTicker(): void {
    if (this.tickerBound) return;
    this.tickerBound = true;

    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add((timeSeconds) => {
      const deltaSeconds = this.lastTickerTime === 0 ? 0.016 : timeSeconds - this.lastTickerTime;
      this.lastTickerTime = timeSeconds;

      this.smoothScroll?.raf(timeSeconds * 1000);
      this.experience?.update(timeSeconds, deltaSeconds);
    });
  }

  private bindAstroLifecycle(): void {
    document.addEventListener('astro:before-preparation', () => {
      this.skipDuplicateInitialPageLoad = false;
      const curtain = document.getElementById('page-transition-curtain');
      if (curtain && !prefersReducedMotion()) {
        gsap.killTweensOf(curtain);
        gsap.to(curtain, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      }
    });

    document.addEventListener('astro:before-swap', () => {
      this.skipDuplicateInitialPageLoad = false;
      this.teardownPage();
    });

    document.addEventListener('astro:page-load', () => {
      const currentKey = `${window.location.pathname}${window.location.search}`;
      if (this.skipDuplicateInitialPageLoad && currentKey === this.initialBootKey) {
        this.skipDuplicateInitialPageLoad = false;
        return;
      }
      this.skipDuplicateInitialPageLoad = false;
      void this.onPageLoad();
    });
  }

  private teardownPage(): void {
    this.anchorCleanup?.();
    this.anchorCleanup = null;

    this.chatbotHandle?.cleanup();
    this.chatbotHandle = null;

    this.topicCleanup?.();
    this.topicCleanup = null;

    this.headerCleanup?.();
    this.headerCleanup = null;

    this.menuCleanup?.();
    this.menuCleanup = null;
    this.closeMenuFn = null;

    this.gatewayCleanup?.();
    this.gatewayCleanup = null;

    this.triOrbCleanup?.();
    this.triOrbCleanup = null;

    this.activitiesAccordionCleanup?.();
    this.activitiesAccordionCleanup = null;

    this.whatsappCleanup?.();
    this.whatsappCleanup = null;

    this.footerCleanup?.();
    this.footerCleanup = null;

    this.activeHeroTimeline?.kill();
    this.activeHeroTimeline = null;

    this.pageAnimations?.revert();
    this.pageAnimations = null;

    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());

    this.smoothScroll?.destroy();
    this.smoothScroll = null;
  }

  private async onPageLoad(): Promise<void> {
    this.teardownPage();

    // Sync WebGL mood to active page (`home` vs `detail`)
    const mood = (document.body.dataset.sceneMood as SceneMood | undefined) ?? 'home';
    this.experience?.setMood(mood);
    this.experience?.setScrollProgress(0);

    // Boot Lenis for the current page document
    this.smoothScroll = createSmoothScroll((progress) => {
      this.experience?.setScrollProgress(progress);
    });

    this.bindSmoothAnchorLinks();
    this.bindHeaderScrollState();
    this.bindMenuDrawer();
    this.gatewayCleanup = bindGatewayTransition({
      getExperience: () => this.experience,
      getSmoothScroll: () => this.smoothScroll,
      closeMenuIfOpen: () => this.closeMenuFn?.(),
    });
    this.triOrbCleanup = bindTriLogoOrb();
    this.activitiesAccordionCleanup = bindActivitiesAccordion();
    this.chatbotHandle = bindContactChatbot();
    this.bindFooterWidgets();
    this.bindWhatsAppTriggers();
    this.bindServiceTopicLinks();

    const shouldPlayIntro = !this.introPlayedOnce && mood === 'home';

    if (shouldPlayIntro) {
      this.introPlayedOnce = true;
      await this.runLogoAwakeningIntro();
      // Yield 1 animation frame so the final dock settle paints smoothly before SplitText/ScrollTrigger init
      await new Promise<void>((res) => requestAnimationFrame(() => res()));
      this.pageAnimations = await initPageChoreography({
        skipHeroReveal: true,
        onChapterTint: (colorA, colorB) => this.experience?.setChapterTint(colorA, colorB),
        onChapterReset: () => this.experience?.resetChapterTint(),
      });
      this.experience?.invalidateTextCache();
    } else {
      this.introPlayedOnce = true;
      this.forceFinishIntroState();
      this.pageAnimations = await initPageChoreography({
        onChapterTint: (colorA, colorB) => this.experience?.setChapterTint(colorA, colorB),
        onChapterReset: () => this.experience?.resetChapterTint(),
      });
      this.playStandaloneHeroHorizon();
      this.experience?.invalidateTextCache();
    }

    // Lift page transition curtain smoothly after navigation
    const curtain = document.getElementById('page-transition-curtain');
    if (curtain) {
      gsap.to(curtain, { opacity: 0, duration: 0.4, ease: 'power2.out' });
    }

    this.smoothScroll.resize();
  }

  private forceFinishIntroState(): void {
    this.activeIntroTimeline?.kill();
    this.activeIntroTimeline = null;
    this.experience?.setCrystalOpacity(1.0);
    this.experience?.setAmbientBoost(0);

    const overlay = document.querySelector<HTMLElement>('[data-intro-overlay]');
    if (overlay) {
      const animated = overlay.querySelectorAll<HTMLElement>(
        '[data-intro-halo], [data-intro-mark-stage], [data-intro-mark], [data-intro-mark-dim], [data-intro-mark-img], [data-intro-sheen], [data-intro-skip]'
      );
      gsap.killTweensOf(animated);
      overlay.style.display = 'none';
      overlay.style.pointerEvents = 'none';
    }
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const main = document.getElementById('main-content');
    const footer = document.querySelector<HTMLElement>('footer');
    const navMark = document.querySelector<HTMLElement>('[data-navbar-mark]');
    const navWordmark = document.querySelector<HTMLElement>('[data-navbar-wordmark]');
    const heroLines = document.querySelectorAll<HTMLElement>('[data-hero-line]');
    const heroSeam = document.querySelector<HTMLElement>('[data-hero-seam]');
    const heroSheens = document.querySelectorAll<HTMLElement>('[data-hero-sheen]');
    const heroReveals = document.querySelectorAll<HTMLElement>('[data-reveal="hero"]');
    gsap.killTweensOf([
      header,
      main,
      footer,
      navMark,
      navWordmark,
      heroSeam,
      ...Array.from(heroLines),
      ...Array.from(heroSheens),
      ...Array.from(heroReveals),
    ].filter(Boolean));
    if (header) gsap.set(header, { clearProps: 'opacity,visibility,pointerEvents' });
    if (main) gsap.set(main, { clearProps: 'opacity,visibility,pointerEvents' });
    if (footer) gsap.set(footer, { clearProps: 'opacity,visibility,pointerEvents' });
    if (navMark) gsap.set(navMark, { clearProps: 'opacity' });
    if (navWordmark) gsap.set(navWordmark, { clearProps: 'transform,opacity,xPercent' });
    if (heroLines.length) gsap.set(heroLines, { clearProps: 'transform,opacity,yPercent,scale' });
    if (heroSeam) gsap.set(heroSeam, { opacity: 0 });
    if (heroSheens.length) gsap.set(heroSheens, { opacity: 0, clearProps: 'backgroundPosition' });
    if (heroReveals.length) gsap.set(heroReveals, { clearProps: 'transform,opacity,y' });
    document.body.dataset.introState = 'done';
    delete document.body.dataset.introPhase;
    this.smoothScroll?.start();
  }

  /**
   * Choreographs the Hero "Arcane Horizon Split + Specular Light Sweep" onto any GSAP timeline.
   */
  private addHeroHorizonReveal(tl: gsap.core.Timeline, at: string | number, includeChrome = true): void {
    const topLine = document.querySelector<HTMLElement>('[data-hero-line="top"]');
    const bottomLine = document.querySelector<HTMLElement>('[data-hero-line="bottom"]');
    const seam = document.querySelector<HTMLElement>('[data-hero-seam]');
    const seamLine = document.querySelector<HTMLElement>('[data-hero-seam-line]');
    const seamGem = document.querySelector<HTMLElement>('[data-hero-seam-gem]');
    const sheens = Array.from(document.querySelectorAll<HTMLElement>('[data-hero-sheen]'));
    const heroReveals = includeChrome
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-reveal="hero"]'))
      : [];

    if (!topLine || !bottomLine) return;

    gsap.set(topLine, { yPercent: 112, opacity: 0, scale: 0.985 });
    gsap.set(bottomLine, { yPercent: -112, opacity: 0, scale: 0.985 });
    if (seam) gsap.set(seam, { opacity: 0 });
    if (seamLine) gsap.set(seamLine, { scaleX: 0 });
    if (seamGem) gsap.set(seamGem, { scale: 0, rotation: 0 });
    if (sheens.length) gsap.set(sheens, { opacity: 0, backgroundPosition: '130% 0%' });
    if (heroReveals.length) gsap.set(heroReveals, { opacity: 0, y: 18 });

    const label = typeof at === 'string' ? at : `heroAt${at}`;
    if (typeof at === 'number') {
      tl.addLabel(label, at);
    }

    // 1. Subtle eyebrow rises first
    if (heroReveals[0]) {
      tl.to(heroReveals[0], { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' }, label);
    }

    // 2. Arcane Horizon Seam slices open horizontally from center
    if (seam && seamLine) {
      tl.to(seam, { opacity: 1, duration: 0.16, ease: 'power1.out' }, `${label}+=0.05`);
      tl.to(seamLine, { scaleX: 1, duration: 0.44, ease: 'expo.out' }, `${label}+=0.05`);
    }
    if (seamGem) {
      tl.to(
        seamGem,
        { scale: 1, rotation: 45, duration: 0.36, ease: 'back.out(2)' },
        `${label}+=0.1`
      );
    }

    // 3. Horizon Split: Line 1 glides UP & Line 2 glides DOWN simultaneously out of the luminous slit
    tl.to(
      topLine,
      { yPercent: 0, opacity: 1, scale: 1, duration: 0.84, ease: 'expo.out' },
      `${label}+=0.22`
    );
    tl.to(
      bottomLine,
      { yPercent: 0, opacity: 1, scale: 1, duration: 0.84, ease: 'expo.out' },
      `${label}+=0.24`
    );

    // 4. Seam gracefully dissolves as headline locks into place
    if (seam && seamLine) {
      tl.to(seamLine, { scaleX: 0.18, duration: 0.45, ease: 'power2.in' }, `${label}+=0.62`);
      tl.to(seam, { opacity: 0, duration: 0.38, ease: 'power2.out' }, `${label}+=0.68`);
    }
    if (seamGem) {
      tl.to(seamGem, { scale: 0, duration: 0.32, ease: 'power2.in' }, `${label}+=0.66`);
    }

    // 5. Diagonal Specular Light Sweep glides cleanly across the exact letterforms once
    if (sheens.length) {
      tl.to(sheens, { opacity: 1, duration: 0.12, ease: 'power1.out', stagger: 0.08 }, `${label}+=0.72`);
      tl.to(
        sheens,
        {
          backgroundPosition: '-35% 0%',
          duration: 0.88,
          ease: 'power2.inOut',
          stagger: 0.08,
        },
        `${label}+=0.72`
      );
      tl.to(sheens, { opacity: 0, duration: 0.24, ease: 'power1.in', stagger: 0.08 }, `${label}+=1.32`);
    }

    // 6. Dual Action CTAs & Bottom Agency Bar glide in smoothly
    if (heroReveals.length > 1) {
      tl.to(
        heroReveals.slice(1),
        {
          opacity: 1,
          y: 0,
          duration: 0.62,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
        `${label}+=0.52`
      );
    }
  }

  private playStandaloneHeroHorizon(): void {
    if (prefersReducedMotion()) return;
    if (!document.querySelector('[data-hero-headline]')) return;
    this.activeHeroTimeline?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        this.activeHeroTimeline = null;
      },
    });
    this.activeHeroTimeline = tl;
    this.addHeroHorizonReveal(tl, 0.06, false);
  }

  /**
   * Simple Logo Awakening Intro (~2.6s, Zero-Flicker, no ritual circle):
   * 1. Crest "M" only emerges from dim dark silhouette over the starry WebGL night sky
   * 2. Specular sheen sweeps diagonally across the crest mask while glow blooms outward
   * 3. Crest shrinks & FLIP-docks directly onto [data-navbar-mark]
   * 4. Wordmark "MAJASTIC studio" wipes out beside crest as Citadel, crystals & Hero awaken
   */
  private async runLogoAwakeningIntro(): Promise<void> {
    const overlay = document.querySelector<HTMLElement>('[data-intro-overlay]');
    const halo = overlay?.querySelector<HTMLElement>('[data-intro-halo]');
    const markWrap = overlay?.querySelector<HTMLElement>('[data-intro-mark]');
    const markDim = overlay?.querySelector<HTMLImageElement>('[data-intro-mark-dim]');
    const markImg = overlay?.querySelector<HTMLImageElement>('[data-intro-mark-img]');
    const sheen = overlay?.querySelector<HTMLElement>('[data-intro-sheen]');
    const skipBtn = overlay?.querySelector<HTMLButtonElement>('[data-intro-skip]');
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const main = document.getElementById('main-content');
    const footer = document.querySelector<HTMLElement>('footer');
    const navMark = document.querySelector<HTMLElement>('[data-navbar-mark]');
    const navWordmark = document.querySelector<HTMLElement>('[data-navbar-wordmark]');

    if (this.webglInitPromise) {
      await this.webglInitPromise;
    }

    const mood = (document.body.dataset.sceneMood as SceneMood | undefined) ?? 'home';
    this.experience?.setMood(mood);

    const readyTasks: Promise<unknown>[] = [];
    if ('fonts' in document) {
      readyTasks.push(document.fonts.ready);
    }
    if (this.experience) {
      this.experience.setCrystalOpacity(0, true);
      readyTasks.push(this.experience.warmup());
    }
    if (markImg && !markImg.complete) {
      readyTasks.push(
        new Promise<void>((res) => {
          markImg.addEventListener('load', () => res(), { once: true });
          markImg.addEventListener('error', () => res(), { once: true });
        })
      );
    }

    if (
      !overlay ||
      !markWrap ||
      !markImg ||
      prefersReducedMotion() ||
      !SITE.features.preloader
    ) {
      await Promise.all(readyTasks);
      this.forceFinishIntroState();
      return;
    }

    this.activeIntroTimeline?.kill();
    this.smoothScroll?.stop();
    document.body.dataset.introState = 'playing';
    document.body.dataset.introPhase = 'boot';

    overlay.style.display = 'flex';
    gsap.set([markWrap, markDim, markImg].filter(Boolean), {
      clearProps: 'transform,opacity,x,y,scale',
    });
    gsap.set(markWrap, { scale: 0.94, opacity: 1 });
    if (markDim) gsap.set(markDim, { opacity: 0 });
    gsap.set(markImg, { opacity: 0 });
    if (sheen) gsap.set(sheen, { xPercent: -115, opacity: 0 });
    if (halo) gsap.set(halo, { opacity: 0, scale: 0.72 });
    if (skipBtn) gsap.set(skipBtn, { opacity: 0.72 });
    gsap.set([header, main, footer], { opacity: 0, pointerEvents: 'none' });
    if (navMark) gsap.set(navMark, { opacity: 0 });
    if (navWordmark) gsap.set(navWordmark, { xPercent: -102, opacity: 0 });

    await Promise.all(readyTasks);

    await new Promise<void>((resolve) => {
      const cleanupAndResolve = () => {
        if (skipBtn) skipBtn.removeEventListener('click', onSkip);
        this.activeIntroTimeline = null;
        this.forceFinishIntroState();
        resolve();
      };

      const onSkip = () => {
        this.activeIntroTimeline?.kill();
        cleanupAndResolve();
      };

      if (skipBtn) skipBtn.addEventListener('click', onSkip, { once: true });

      const tl = gsap.timeline({ onComplete: cleanupAndResolve });
      this.activeIntroTimeline = tl;

      // ACT 1 (0.00 -> 1.25s): Pure GPU-composited opacity + scale + radial halo (zero filter animation!)
      if (markDim) {
        tl.to(markDim, { opacity: 0.92, duration: 0.34, ease: 'power2.out' }, 0.04);
      }
      tl.to(markWrap, { scale: 1, duration: 1.05, ease: 'power3.out' }, 0.04);

      if (halo) {
        tl.to(halo, { opacity: 0.95, scale: 1.15, duration: 0.95, ease: 'power2.out' }, 0.28);
      }

      tl.to(markImg, { opacity: 1, duration: 0.88, ease: 'power2.inOut' }, 0.28);
      if (markDim) {
        tl.to(markDim, { opacity: 0, duration: 0.55, ease: 'power2.in' }, 0.62);
      }

      if (sheen) {
        tl.to(sheen, { opacity: 1, duration: 0.14, ease: 'power1.out' }, 0.42);
        tl.to(sheen, { xPercent: 118, duration: 0.82, ease: 'power2.inOut' }, 0.42);
        tl.to(sheen, { opacity: 0, duration: 0.18, ease: 'power1.in' }, 1.1);
      }

      tl.call(
        () => {
          this.experience?.triggerPulseSurge();
        },
        [],
        0.65
      );

      // ACT 2 (1.32 -> 2.58s): Crest shrinks & FLIP-docks into Navbar; wordmark wipes out; Hero awakens
      tl.addLabel('dock', 1.32);

      if (skipBtn) {
        tl.to(skipBtn, { opacity: 0, duration: 0.18, ease: 'power2.in' }, 'dock');
      }
      if (halo) {
        tl.to(halo, { opacity: 0, scale: 1.65, duration: 0.65, ease: 'power2.out' }, 'dock');
      }

      tl.call(
        () => {
          if (!navMark) {
            gsap.to(markWrap, { opacity: 0, scale: 0.2, duration: 0.6, ease: 'power3.inOut' });
            return;
          }
          const fromRect = markWrap.getBoundingClientRect();
          const toRect = navMark.getBoundingClientRect();
          const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
          const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
          const targetScale = toRect.width / Math.max(fromRect.width, 1);

          gsap.to(markWrap, {
            x: dx,
            y: dy,
            scale: targetScale,
            duration: 0.88,
            ease: 'power4.inOut',
          });
        },
        [],
        'dock'
      );

      // Gently wake the 4 glowing 3D crystals & unlock visibility just before Hero fades in
      tl.call(
        () => {
          document.body.dataset.introPhase = 'reveal';
          this.experience?.setCrystalOpacity(1.0);
        },
        [],
        'dock+=0.26'
      );

      // Reveal Hero (Citadel spires, circles, eyebrow, Horizon Split headline, CTAs) and Navbar frame smoothly
      if (main) {
        tl.to(
          main,
          { opacity: 1, pointerEvents: 'auto', duration: 0.65, ease: 'power2.out' },
          'dock+=0.34'
        );
      }
      tl.addLabel('heroHorizon', 'dock+=0.4');
      this.addHeroHorizonReveal(tl, 'heroHorizon', true);
      if (footer) {
        tl.to(
          footer,
          { opacity: 1, pointerEvents: 'auto', duration: 0.55, ease: 'power2.out' },
          'dock+=0.48'
        );
      }
      if (header) {
        tl.to(
          header,
          { opacity: 1, pointerEvents: 'auto', duration: 0.52, ease: 'power2.out' },
          'dock+=0.46'
        );
      }

      // Seamless crest handoff in Navbar + wordmark wipe-reveal beside crest!
      if (navMark) {
        tl.to(navMark, { opacity: 1, duration: 0.16, ease: 'none' }, 'dock+=0.8');
      }
      tl.to(markWrap, { opacity: 0, duration: 0.18, ease: 'power1.out' }, 'dock+=0.82');

      if (navWordmark) {
        tl.to(
          navWordmark,
          { xPercent: 0, opacity: 1, duration: 0.62, ease: 'power3.out' },
          'dock+=0.84'
        );
      }
    });
  }

  private bindSmoothAnchorLinks(): void {
    const links = document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');
    const handlers: Array<{ el: HTMLAnchorElement; fn: (e: Event) => void }> = [];

    for (const link of links) {
      const fn = (e: Event) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        this.smoothScroll?.scrollTo(href);
      };
      link.addEventListener('click', fn);
      handlers.push({ el: link, fn });
    }

    this.anchorCleanup = () => {
      for (const { el, fn } of handlers) {
        el.removeEventListener('click', fn);
      }
    };
  }

  private bindMenuDrawer(): void {
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
    const drawer = document.querySelector<HTMLElement>('[data-menu-drawer]');
    if (!header || !toggle || !drawer) return;

    const links = Array.from(drawer.querySelectorAll<HTMLAnchorElement>('[data-menu-link]'));
    let isOpen = false;

    const setOpen = (next: boolean) => {
      isOpen = next;
      header.dataset.menuOpen = next ? 'true' : 'false';
      drawer.dataset.open = next ? 'true' : 'false';
      drawer.setAttribute('aria-hidden', next ? 'false' : 'true');
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      if (next) {
        this.smoothScroll?.stop();
      } else {
        this.smoothScroll?.start();
      }
    };

    const onToggle = () => setOpen(!isOpen);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) setOpen(false);
    };
    const onLinkClick = () => setOpen(false);
    this.closeMenuFn = () => {
      if (isOpen) setOpen(false);
    };

    toggle.addEventListener('click', onToggle);
    window.addEventListener('keydown', onKeyDown);
    for (const link of links) link.addEventListener('click', onLinkClick);

    this.menuCleanup = () => {
      setOpen(false);
      toggle.removeEventListener('click', onToggle);
      window.removeEventListener('keydown', onKeyDown);
      for (const link of links) link.removeEventListener('click', onLinkClick);
    };
  }

  private bindFooterWidgets(): void {
    const cleanups: Array<() => void> = [];

    // 1. Live Jakarta (WIB / UTC+7) agency clock
    const clockEl = document.querySelector<HTMLElement>('[data-jakarta-clock]');
    if (clockEl) {
      const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const tick = () => {
        clockEl.textContent = `${fmt.format(new Date())} WIB`;
      };
      tick();
      const id = window.setInterval(tick, 1000);
      cleanups.push(() => window.clearInterval(id));
    }

    // 2. Click-to-copy email CTA
    const copyBtn = document.querySelector<HTMLButtonElement>('[data-copy-email]');
    if (copyBtn) {
      const statusEl = copyBtn.querySelector<HTMLElement>('[data-copy-status]');
      const email = copyBtn.dataset.copyEmail ?? '';
      const hint = copyBtn.dataset.copyHint ?? '';
      const copied = copyBtn.dataset.copiedLabel ?? 'Copied!';
      let resetTimer: number | undefined;

      const onCopy = async () => {
        try {
          await navigator.clipboard.writeText(email);
          if (statusEl) statusEl.textContent = copied;
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(() => {
            if (statusEl) statusEl.textContent = hint;
          }, 2200);
        } catch {
          window.location.href = `mailto:${email}`;
        }
      };

      copyBtn.addEventListener('click', onCopy);
      cleanups.push(() => {
        window.clearTimeout(resetTimer);
        copyBtn.removeEventListener('click', onCopy);
      });
    }

    this.footerCleanup = () => {
      for (const fn of cleanups) fn();
    };
  }

  private bindHeaderScrollState(): void {
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    if (!header) return;

    const update = () => {
      header.dataset.scrolled = window.scrollY > 36 ? 'true' : 'false';
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    this.headerCleanup = () => window.removeEventListener('scroll', update);
  }

  /**
   * Clicking "Diskusikan Proyek →" on a service card smoothly scrolls to `#contact`
   * and seeds the Majastic AI chatbot into the matching conversation branch.
   */
  private bindServiceTopicLinks(): void {
    const triggers = document.querySelectorAll<HTMLAnchorElement>('[data-select-topic]');
    if (!triggers.length) return;

    const handlers: Array<{ el: HTMLAnchorElement; fn: () => void }> = [];

    for (const el of triggers) {
      const fn = () => {
        const topic = el.dataset.selectTopic;
        if (topic) this.chatbotHandle?.selectTopic(topic);
      };
      el.addEventListener('click', fn);
      handlers.push({ el, fn });
    }

    this.topicCleanup = () => {
      for (const { el, fn } of handlers) {
        el.removeEventListener('click', fn);
      }
    };
  }

  /**
   * Decodes the studio WhatsApp number solely on click so raw digits never appear
   * in visible text, JSON-LD, status-bar link previews, or static HTML markup.
   */
  private bindWhatsAppTriggers(): void {
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-whatsapp-trigger]'));
    if (!buttons.length) return;

    const handlers: Array<{ el: HTMLButtonElement; fn: () => void }> = [];
    for (const el of buttons) {
      const fn = () => {
        try {
          const digits = atob(SITE.whatsappEncoded);
          if (!/^62\d{9,13}$/.test(digits)) return;
          const message = el.dataset.waMessage ?? '';
          const url = message
            ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
            : `https://wa.me/${digits}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        } catch {
          window.location.href = `mailto:${SITE.email}`;
        }
      };
      el.addEventListener('click', fn);
      handlers.push({ el, fn });
    }

    this.whatsappCleanup = () => {
      for (const { el, fn } of handlers) {
        el.removeEventListener('click', fn);
      }
    };
  }
}

if (!window.__MAJASTIC_APP__) {
  const runtime = new MajasticRuntime();
  window.__MAJASTIC_APP__ = runtime;
  runtime.boot();
}
