import { SITE } from '@data/site';
import {
  CITADEL_DISTRICTS,
  CITADEL_TOUR_STOPS,
  type CitadelSubTarget,
  type DistrictId,
} from '@data/citadelDistricts';
import { bindTriLogoOrb } from '../animations/triLogoOrb';
import { bindActivitiesAccordion } from '../animations/activitiesAccordion';
import { bindContactChatbot } from '../animations/contactChatbot';
import { initTeamShowcase } from '../animations/teamShowcase';
import { CitadelAmbientAudio } from './ambientAudio';
import { CitadelScene, type TimeMode, type TimeMood } from './CitadelScene';

function bindServicesTabsInDrawer(root: ParentNode): () => void {
  const stage = root.querySelector<HTMLElement>('[data-services-stage]');
  if (!stage) return () => {};

  const tabs = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-chapter-tab]'));
  const copies = Array.from(stage.querySelectorAll<HTMLElement>('[data-chapter-copy]'));
  const arts = Array.from(stage.querySelectorAll<HTMLElement>('[data-chapter-art]'));
  const indicator = stage.querySelector<HTMLElement>('[data-chapter-indicator]');
  const counterEl = stage.querySelector<HTMLElement>('[data-chapter-counter]');
  const platformEl = stage.querySelector<HTMLElement>('[data-chapter-platform]');
  const prevBtn = stage.querySelector<HTMLButtonElement>('[data-chapter-prev]');
  const nextBtn = stage.querySelector<HTMLButtonElement>('[data-chapter-next]');

  let activeIdx = 0;

  const setChapter = (nextIdx: number) => {
    const total = tabs.length;
    if (!total) return;
    activeIdx = ((nextIdx % total) + total) % total;
    stage.dataset.activeChapter = String(activeIdx);
    if (counterEl) counterEl.textContent = `0${activeIdx + 1}`;
    const activeTab = tabs[activeIdx];
    if (platformEl && activeTab?.dataset.platformLabel) {
      platformEl.textContent = activeTab.dataset.platformLabel;
    }
    if (indicator) {
      indicator.style.transform = `translateX(${activeIdx * 100}%)`;
    }
    tabs.forEach((tab, i) => tab.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false'));
    copies.forEach((c, i) => {
      c.style.opacity = i === activeIdx ? '1' : '0';
      c.style.visibility = i === activeIdx ? 'visible' : 'hidden';
      c.style.pointerEvents = i === activeIdx ? 'auto' : 'none';
    });
    arts.forEach((a, i) => {
      a.style.opacity = i === activeIdx ? '1' : '0';
      a.style.visibility = i === activeIdx ? 'visible' : 'hidden';
    });
  };

  const cleanups: Array<() => void> = [];
  tabs.forEach((tab, i) => {
    const fn = () => setChapter(i);
    tab.addEventListener('click', fn);
    cleanups.push(() => tab.removeEventListener('click', fn));
  });
  if (prevBtn) {
    const fn = () => setChapter(activeIdx - 1);
    prevBtn.addEventListener('click', fn);
    cleanups.push(() => prevBtn.removeEventListener('click', fn));
  }
  if (nextBtn) {
    const fn = () => setChapter(activeIdx + 1);
    nextBtn.addEventListener('click', fn);
    cleanups.push(() => nextBtn.removeEventListener('click', fn));
  }

  setChapter(0);
  return () => cleanups.forEach((fn) => fn());
}

function bindWhatsAppInCitadel(): () => void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-whatsapp-trigger]'));
  const cleanups: Array<() => void> = [];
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
    cleanups.push(() => el.removeEventListener('click', fn));
  }
  return () => cleanups.forEach((fn) => fn());
}

function selectActivityBlade(root: ParentNode, bladeIndex: number): void {
  const accordion = root.querySelector<HTMLElement>('[data-activities-accordion]');
  if (accordion) {
    accordion.dispatchEvent(
      new CustomEvent('majastic:select-activity', { detail: { index: bladeIndex } })
    );
  }
}

function selectTeamMemberInDrawer(root: ParentNode, sub: CitadelSubTarget): void {
  const showcase = root.querySelector<HTMLElement>('[data-team-showcase]');
  if (!showcase) return;
  if (sub.teamDivision) {
    const filterBtn = showcase.querySelector<HTMLButtonElement>(
      `[data-team-filter="${sub.teamDivision}"]`
    );
    filterBtn?.click();
  }
  if (sub.memberHashId) {
    const row = showcase.querySelector<HTMLButtonElement>(
      `[data-member-row="${sub.memberHashId}"]`
    );
    row?.click();
  }
}

export function bootCitadelExperience(): void {
  const canvas = document.getElementById('citadel-canvas') as HTMLCanvasElement | null;
  const root = document.querySelector<HTMLElement>('[data-citadel-root]');
  if (!canvas || !root) return;

  const loadingEl = root.querySelector<HTMLElement>('[data-citadel-loading]');
  const loadingPctEl = root.querySelector<HTMLElement>('[data-citadel-loading-pct]');
  const loadingBarEl = root.querySelector<HTMLElement>('[data-citadel-loading-bar]');
  const drawerOverlay = root.querySelector<HTMLElement>('[data-citadel-drawer-overlay]');
  const drawerScroll = root.querySelector<HTMLElement>('[data-citadel-drawer-scroll]');
  const drawerCloseBtn = root.querySelector<HTMLButtonElement>('[data-citadel-drawer-close]');
  const drawerBackdrop = root.querySelector<HTMLElement>('[data-citadel-drawer-backdrop]');
  const resetCamBtn = root.querySelector<HTMLButtonElement>('[data-citadel-reset-cam]');
  const audioToggleBtn = root.querySelector<HTMLButtonElement>('[data-citadel-audio-toggle]');
  const audioLabelEl = root.querySelector<HTMLElement>('[data-citadel-audio-label]');
  const audioDotEl = root.querySelector<HTMLElement>('[data-citadel-audio-dot]');
  const timeToggleBtn = root.querySelector<HTMLButtonElement>('[data-citadel-time-toggle]');
  const timeLabelEl = root.querySelector<HTMLElement>('[data-citadel-time-label]');
  const timeDotEl = root.querySelector<HTMLElement>('[data-citadel-time-dot]');
  const tourStartBtn = root.querySelector<HTMLButtonElement>('[data-citadel-tour-start]');
  const tourCard = root.querySelector<HTMLElement>('[data-citadel-tour-card]');
  const tourIndexEl = root.querySelector<HTMLElement>('[data-tour-index]');
  const tourTitleEl = root.querySelector<HTMLElement>('[data-tour-title]');
  const tourNarrationEl = root.querySelector<HTMLElement>('[data-tour-narration]');
  const tourAccentDotEl = root.querySelector<HTMLElement>('[data-tour-accent-dot]');
  const tourPrevBtn = root.querySelector<HTMLButtonElement>('[data-tour-prev]');
  const tourNextBtn = root.querySelector<HTMLButtonElement>('[data-tour-next]');
  const tourOpenDetailBtn = root.querySelector<HTMLButtonElement>('[data-tour-open-detail]');
  const tourCloseBtn = root.querySelector<HTMLButtonElement>('[data-tour-close]');
  const warpTriggerBtn = root.querySelector<HTMLButtonElement>('[data-citadel-trigger-warp]');
  const warpOverlay = root.querySelector<HTMLElement>('[data-citadel-web-warp]');
  const warpBackBtn = root.querySelector<HTMLButtonElement>('[data-citadel-warp-back]');
  const hintEl = root.querySelector<HTMLElement>('[data-citadel-hint]');
  const precinctBar = root.querySelector<HTMLElement>('[data-citadel-precinct-bar]');
  const precinctTitle = root.querySelector<HTMLElement>('[data-citadel-precinct-title]');
  const precinctBackBtn = root.querySelector<HTMLButtonElement>('[data-citadel-precinct-back]');
  const precinctOpenBtn = root.querySelector<HTMLButtonElement>('[data-citadel-precinct-open]');
  const drawerTitleEl = root.querySelector<HTMLElement>('[data-citadel-drawer-title]');
  const drawerIndexEl = root.querySelector<HTMLElement>('[data-citadel-drawer-index]');

  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-district-panel]'));
  const dockButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-district-trigger]'));
  const pinButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-district-pin]'));
  const subPinButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sub-pin]'));
  const slotPinButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-slot-pin]'));
  const showcaseToggleBtn = root.querySelector<HTMLButtonElement>('[data-citadel-showcase-toggle]');
  const showcaseExitBtn = root.querySelector<HTMLButtonElement>('[data-citadel-showcase-exit]');
  const mobileMenuBtn = root.querySelector<HTMLButtonElement>('[data-citadel-mobile-menu-btn]');
  const mobileMenuEl = root.querySelector<HTMLElement>('[data-citadel-mobile-menu]');
  const resetCamMobileBtn = root.querySelector<HTMLButtonElement>('[data-citadel-reset-cam-mobile]');
  const tourStartMobileBtn = root.querySelector<HTMLButtonElement>('[data-citadel-tour-start-m]');
  const timeToggleMobileBtn = root.querySelector<HTMLButtonElement>('[data-citadel-time-toggle-m]');
  const timeLabelMobileEl = root.querySelector<HTMLElement>('[data-citadel-time-label-m]');
  const audioToggleMobileBtn = root.querySelector<HTMLButtonElement>('[data-citadel-audio-toggle-m]');
  const audioLabelMobileEl = root.querySelector<HTMLElement>('[data-citadel-audio-label-m]');
  const showcaseToggleMobileBtn = root.querySelector<HTMLButtonElement>('[data-citadel-showcase-toggle-m]');
  const shipTooltipEl = root.querySelector<HTMLElement>('[data-citadel-ship-tooltip]');
  const shipTipDotEl = root.querySelector<HTMLElement>('[data-ship-tip-dot]');
  const shipTipNameEl = root.querySelector<HTMLElement>('[data-ship-tip-name]');
  const shipTipProjEl = root.querySelector<HTMLElement>('[data-ship-tip-proj]');

  let activeDistrict: DistrictId | null = null;
  let activePrecinct: 'activities' | 'team' | null = null;
  let drawerOpen = false;
  let tourActive = false;
  let tourIdx = 0;
  let tourTimer: number | null = null;
  let warpOpen = false;
  let showcaseMode = false;
  let scene: CitadelScene | null = null;
  const ambientAudio = new CitadelAmbientAudio();

  const isEn = document.documentElement.lang === 'en';
  const TIME_CYCLE: TimeMode[] = ['auto', 'night', 'dusk', 'day', 'dawn'];
  const TIME_LABELS: Record<TimeMood, { id: string; en: string; color: string }> = {
    dawn: { id: 'Fajar', en: 'Dawn', color: '#f2a488' },
    day: { id: 'Siang', en: 'Day', color: '#8ad4ff' },
    dusk: { id: 'Senja', en: 'Dusk', color: '#f29c5a' },
    night: { id: 'Malam', en: 'Night', color: '#9cc8ff' },
  };

  const updateTimePill = (mood: TimeMood, mode: TimeMode) => {
    const meta = TIME_LABELS[mood];
    const moodText = isEn ? meta.en : meta.id;
    if (timeLabelEl) {
      timeLabelEl.textContent = mode === 'auto' ? `Auto • ${moodText}` : moodText;
    }
    if (timeLabelMobileEl) {
      timeLabelMobileEl.textContent = mode === 'auto' ? `Auto • ${moodText}` : moodText;
    }
    if (timeDotEl) {
      timeDotEl.style.backgroundColor = meta.color;
    }
  };

  const clearTourTimer = () => {
    if (tourTimer !== null) {
      window.clearTimeout(tourTimer);
      tourTimer = null;
    }
  };

  const stopTour = (returnAerial = false) => {
    clearTourTimer();
    tourActive = false;
    delete root.dataset.tourActive;
    tourCard?.setAttribute('data-open', 'false');
    tourCard?.setAttribute('aria-hidden', 'true');
    scene?.setTourMode(false);
    if (returnAerial) {
      scene?.resetAerialView();
    }
  };

  const goToTourStop = (idx: number, autoAdvance = true) => {
    const total = CITADEL_TOUR_STOPS.length;
    tourIdx = ((idx % total) + total) % total;
    const stop = CITADEL_TOUR_STOPS[tourIdx];
    tourActive = true;
    root.dataset.tourActive = 'true';
    hintEl?.classList.add('opacity-0', 'pointer-events-none');

    if (tourIndexEl) tourIndexEl.textContent = stop.index;
    if (tourTitleEl) tourTitleEl.textContent = stop.title[isEn ? 'en' : 'id'];
    if (tourNarrationEl) tourNarrationEl.textContent = stop.narration[isEn ? 'en' : 'id'];
    if (tourAccentDotEl) tourAccentDotEl.style.backgroundColor = stop.accent;

    tourCard?.setAttribute('data-open', 'true');
    tourCard?.setAttribute('aria-hidden', 'false');
    scene?.flyToTourStop(stop);

    clearTourTimer();
    if (autoAdvance) {
      tourTimer = window.setTimeout(() => {
        if (tourActive) goToTourStop(tourIdx + 1, true);
      }, 6800);
    }
  };

  const districtMap = new Map(CITADEL_DISTRICTS.map((d) => [d.id, d]));

  // Hydrate all existing Majastic interactive sections inside the Sanctuary Drawer
  bindTriLogoOrb();
  bindActivitiesAccordion();
  bindContactChatbot();
  initTeamShowcase();
  bindServicesTabsInDrawer(root);
  bindWhatsAppInCitadel();

  const updateDockHighlight = (selected: DistrictId | null, hovered: DistrictId | null) => {
    for (const btn of dockButtons) {
      const id = btn.dataset.districtTrigger as DistrictId;
      btn.dataset.active = id === selected ? 'true' : 'false';
      btn.dataset.hovered = id === hovered ? 'true' : 'false';
    }
  };

  const setPrecinctBanner = (precinct: 'activities' | 'team' | null) => {
    activePrecinct = precinct;
    if (precinct) {
      root.dataset.activePrecinct = precinct;
      const spec = districtMap.get(precinct);
      const isEn = document.documentElement.lang === 'en';
      if (precinctTitle && spec) {
        precinctTitle.textContent = spec.name[isEn ? 'en' : 'id'];
      }
      precinctBar?.setAttribute('data-open', 'true');
      precinctBar?.setAttribute('aria-hidden', 'false');
    } else {
      delete root.dataset.activePrecinct;
      precinctBar?.setAttribute('data-open', 'false');
      precinctBar?.setAttribute('aria-hidden', 'true');
    }
  };

  const showDrawerPanel = (id: DistrictId, customTitle?: string) => {
    drawerOpen = true;
    activeDistrict = id;
    root.dataset.activeDistrict = id;
    hintEl?.classList.add('opacity-0', 'pointer-events-none');

    let matchedTitle = customTitle ?? '';
    let matchedIndex = '';
    for (const panel of panels) {
      const isMatch = panel.dataset.districtPanel === id;
      panel.classList.toggle('hidden', !isMatch);
      panel.setAttribute('aria-hidden', isMatch ? 'false' : 'true');
      if (isMatch) {
        if (!matchedTitle) matchedTitle = panel.dataset.districtTitle ?? '';
        matchedIndex = panel.dataset.districtIndex ?? '';
      }
    }

    if (drawerTitleEl) drawerTitleEl.textContent = matchedTitle;
    if (drawerIndexEl) drawerIndexEl.textContent = matchedIndex;
    if (drawerScroll) drawerScroll.scrollTop = 0;

    if (drawerOverlay) {
      drawerOverlay.dataset.open = 'true';
      drawerOverlay.setAttribute('aria-hidden', 'false');
    }
    updateDockHighlight(id, null);
  };

  const handleDistrictClick = (id: DistrictId, forceDrawer = false) => {
    if (tourActive) stopTour(false);
    ambientAudio.playChime();
    const spec = districtMap.get(id);
    if (!spec) return;
    hintEl?.classList.add('opacity-0', 'pointer-events-none');

    // Precincts (Kompleks Kegiatan & Kota Luar Pemukiman) zoom in FIRST to reveal individual buildings/houses!
    if (spec.isPrecinct && !forceDrawer && activePrecinct !== id) {
      drawerOpen = false;
      delete root.dataset.activeDistrict;
      drawerOverlay?.setAttribute('data-open', 'false');
      drawerOverlay?.setAttribute('aria-hidden', 'true');
      activeDistrict = id;
      setPrecinctBanner(id as 'activities' | 'team');
      updateDockHighlight(id, null);
      scene?.focusDistrict(id, false);
      return;
    }

    setPrecinctBanner(null);
    scene?.focusDistrict(id, true);
    showDrawerPanel(id);
  };

  const handleSubTargetClick = (sub: CitadelSubTarget) => {
    ambientAudio.playChime();
    const isEn = document.documentElement.lang === 'en';
    const subTitle = sub.label[isEn ? 'en' : 'id'];
    setPrecinctBanner(sub.parentDistrict);
    scene?.focusSubTarget(sub.id);
    showDrawerPanel(sub.parentDistrict, subTitle);

    if (sub.parentDistrict === 'activities' && typeof sub.activityBladeIndex === 'number') {
      selectActivityBlade(root, sub.activityBladeIndex);
    } else if (sub.parentDistrict === 'team') {
      selectTeamMemberInDrawer(root, sub);
    }
  };

  const closeDrawer = () => {
    if (!drawerOpen) {
      if (activePrecinct) {
        activeDistrict = null;
        setPrecinctBanner(null);
        updateDockHighlight(null, null);
        scene?.resetAerialView();
      }
      return;
    }

    drawerOpen = false;
    delete root.dataset.activeDistrict;
    drawerOverlay?.setAttribute('data-open', 'false');
    drawerOverlay?.setAttribute('aria-hidden', 'true');

    // If user came from a precinct sub-building, return cleanly to that precinct overview!
    if (activePrecinct) {
      activeDistrict = activePrecinct;
      updateDockHighlight(activePrecinct, null);
      scene?.focusDistrict(activePrecinct, false);
    } else {
      activeDistrict = null;
      updateDockHighlight(null, null);
      scene?.resetAerialView();
    }
  };

  const backToAerial = () => {
    if (tourActive) stopTour(false);
    drawerOpen = false;
    activeDistrict = null;
    delete root.dataset.activeDistrict;
    setPrecinctBanner(null);
    drawerOverlay?.setAttribute('data-open', 'false');
    drawerOverlay?.setAttribute('aria-hidden', 'true');
    updateDockHighlight(null, null);
    scene?.resetAerialView();
  };

  try {
    scene = new CitadelScene(canvas, {
      onSelectDistrict: (id) => handleDistrictClick(id, false),
      onSelectSubTarget: (sub) => handleSubTargetClick(sub),
      onHoverDistrict: (id) => updateDockHighlight(activeDistrict, id),
      onHoverShip: (tool, x, y) => {
        if (!shipTooltipEl) return;
        if (!tool) {
          shipTooltipEl.classList.add('hidden');
          return;
        }
        shipTooltipEl.classList.remove('hidden');
        shipTooltipEl.style.transform = `translate3d(${Math.round(x + 14)}px, ${Math.round(y - 18)}px, 0)`;
        if (shipTipDotEl) shipTipDotEl.style.backgroundColor = tool.accent;
        if (shipTipNameEl) shipTipNameEl.textContent = tool.name;
        if (shipTipProjEl) shipTipProjEl.textContent = tool.projects[isEn ? 'en' : 'id'];
      },
      onFirstInteract: () => {
        hintEl?.classList.add('opacity-0', 'pointer-events-none');
      },
      onLoadProgress: (pct) => {
        if (loadingPctEl) loadingPctEl.textContent = `${pct}%`;
        if (loadingBarEl) loadingBarEl.style.width = `${pct}%`;
      },
      onLoadComplete: () => {
        loadingEl?.setAttribute('data-loaded', 'true');
        window.setTimeout(() => {
          loadingEl?.classList.add('hidden');
        }, 420);
      },
      onLoadError: () => {
        root.dataset.webglFallback = 'true';
        loadingEl?.setAttribute('data-loaded', 'true');
      },
      onTimeMoodResolved: (mood, mode) => updateTimePill(mood, mode),
    });

    for (const pin of pinButtons) {
      const id = pin.dataset.districtPin as DistrictId | undefined;
      if (id) scene.registerPinElement(id, pin);
    }
    for (const subPin of subPinButtons) {
      const subId = subPin.dataset.subPin;
      if (subId) scene.registerSubPinElement(subId, subPin);
    }
    for (const slotPin of slotPinButtons) {
      const slotId = slotPin.dataset.slotPin;
      const rawPos = slotPin.dataset.slotPos;
      if (slotId && rawPos) {
        try {
          scene.registerSlotPinElement(slotId, slotPin, JSON.parse(rawPos) as [number, number, number]);
        } catch {
          // Ignore invalid slot coords
        }
      }
    }
  } catch {
    root.dataset.webglFallback = 'true';
    loadingEl?.setAttribute('data-loaded', 'true');
  }

  for (const btn of dockButtons) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.districtTrigger as DistrictId | undefined;
      if (!id) return;
      if (drawerOpen && activeDistrict === id) {
        closeDrawer();
      } else if (activePrecinct === id && !drawerOpen) {
        backToAerial();
      } else {
        handleDistrictClick(id, false);
      }
    });
  }

  for (const pin of pinButtons) {
    pin.addEventListener('click', () => {
      const id = pin.dataset.districtPin as DistrictId | undefined;
      if (id) handleDistrictClick(id, false);
    });
  }

  for (const subPin of subPinButtons) {
    subPin.addEventListener('click', () => {
      const raw = subPin.dataset.subPayload;
      if (!raw) return;
      try {
        handleSubTargetClick(JSON.parse(raw) as CitadelSubTarget);
      } catch {
        // Ignore malformed payload
      }
    });
  }

  for (const slotPin of slotPinButtons) {
    slotPin.addEventListener('click', () => {
      handleDistrictClick('partners', true);
    });
  }

  // Cross-drawer jump buttons (e.g. Partners -> Web Portal Scope Brief)
  for (const btn of Array.from(root.querySelectorAll<HTMLButtonElement>('[data-jump-district]'))) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.jumpDistrict as DistrictId | undefined;
      if (id) handleDistrictClick(id, true);
    });
  }

  // Clean Showcase Mode (Hide/show all HUD & pins for clean capture!)
  const setShowcaseMode = (on: boolean) => {
    showcaseMode = on;
    if (on) {
      root.dataset.showcase = 'true';
      drawerOpen = false;
      delete root.dataset.activeDistrict;
      drawerOverlay?.setAttribute('data-open', 'false');
      drawerOverlay?.setAttribute('aria-hidden', 'true');
      if (tourActive) stopTour(false);
    } else {
      delete root.dataset.showcase;
    }
    scene?.setShowcaseMode(on);
  };
  const closeMobileMenu = () => {
    mobileMenuEl?.setAttribute('data-open', 'false');
    mobileMenuEl?.setAttribute('aria-hidden', 'true');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  };

  mobileMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = mobileMenuEl?.getAttribute('data-open') === 'true';
    mobileMenuEl?.setAttribute('data-open', isOpen ? 'false' : 'true');
    mobileMenuEl?.setAttribute('aria-hidden', isOpen ? 'true' : 'false');
    mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
  });

  document.addEventListener('click', (e) => {
    if (!mobileMenuEl || mobileMenuEl.getAttribute('data-open') !== 'true') return;
    const t = e.target as Node;
    if (!mobileMenuEl.contains(t) && !mobileMenuBtn?.contains(t)) {
      closeMobileMenu();
    }
  });

  resetCamMobileBtn?.addEventListener('click', () => {
    closeMobileMenu();
    backToAerial();
  });
  tourStartMobileBtn?.addEventListener('click', () => {
    closeMobileMenu();
    tourStartBtn?.click();
  });
  timeToggleMobileBtn?.addEventListener('click', () => {
    timeToggleBtn?.click();
  });
  audioToggleMobileBtn?.addEventListener('click', () => {
    audioToggleBtn?.click();
  });
  showcaseToggleMobileBtn?.addEventListener('click', () => {
    closeMobileMenu();
    setShowcaseMode(!showcaseMode);
  });

  showcaseToggleBtn?.addEventListener('click', () => {
    ambientAudio.playChime();
    setShowcaseMode(!showcaseMode);
  });
  showcaseExitBtn?.addEventListener('click', () => {
    ambientAudio.playChime();
    setShowcaseMode(false);
  });

  // Kalawarsa 3-tab Lore Codex inside Benteng Majastic Games drawer
  const codexRoot = root.querySelector<HTMLElement>('[data-kalawarsa-codex]');
  if (codexRoot) {
    const cTabs = Array.from(codexRoot.querySelectorAll<HTMLButtonElement>('[data-codex-tab]'));
    const cPanels = Array.from(codexRoot.querySelectorAll<HTMLElement>('[data-codex-panel]'));
    for (const tab of cTabs) {
      tab.addEventListener('click', () => {
        const id = tab.dataset.codexTab;
        for (const t of cTabs) t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        for (const p of cPanels) p.classList.toggle('hidden', p.dataset.codexPanel !== id);
      });
    }
  }

  // 2-Rhythm Comparator (Web vs Game) inside Gerbang Prinsip drawer
  const rhythmRoot = root.querySelector<HTMLElement>('[data-rhythm-comparator]');
  if (rhythmRoot) {
    const rTabs = Array.from(rhythmRoot.querySelectorAll<HTMLButtonElement>('[data-rhythm-tab]'));
    const rPanels = Array.from(rhythmRoot.querySelectorAll<HTMLElement>('[data-rhythm-panel]'));
    for (const tab of rTabs) {
      tab.addEventListener('click', () => {
        const id = tab.dataset.rhythmTab;
        for (const t of rTabs) t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        for (const p of rPanels) p.classList.toggle('hidden', p.dataset.rhythmPanel !== id);
      });
    }
  }

  // Chronicle & Radar Category Filter Pills inside Menara Kronik drawer
  const chronicleFilterBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-chronicle-filter]'));
  const chronicleEntries = Array.from(root.querySelectorAll<HTMLElement>('[data-chronicle-entry]'));
  const radarItems = Array.from(root.querySelectorAll<HTMLElement>('[data-radar-item]'));
  for (const btn of chronicleFilterBtns) {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.chronicleFilter ?? 'all';
      for (const b of chronicleFilterBtns) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      for (const entry of chronicleEntries) {
        const show = cat === 'all' || entry.dataset.category === cat;
        entry.classList.toggle('hidden', !show);
      }
      for (const card of radarItems) {
        const show = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('hidden', !show);
      }
    });
  }

  // Quick Scope Estimator inside Portal Majastic Web drawer
  const scopeRoot = root.querySelector<HTMLElement>('[data-web-scope-estimator]');
  if (scopeRoot) {
    const typeBtns = Array.from(scopeRoot.querySelectorAll<HTMLButtonElement>('[data-scope-type]'));
    const contentBtns = Array.from(scopeRoot.querySelectorAll<HTMLButtonElement>('[data-scope-content]'));
    const timelineBtns = Array.from(scopeRoot.querySelectorAll<HTMLButtonElement>('[data-scope-timeline]'));
    const summaryEl = scopeRoot.querySelector<HTMLElement>('[data-scope-summary]');
    const waBtn = scopeRoot.querySelector<HTMLButtonElement>('[data-scope-wa-btn]');

    const state = {
      type: typeBtns[0]?.dataset.scopeLabel ?? 'Profil / Brand',
      content: contentBtns[0]?.dataset.scopeLabel ?? 'Konten Sudah Siap',
      timeline: timelineBtns[0]?.dataset.scopeLabel ?? 'Prioritas Cepat',
    };

    const syncScopeSummary = () => {
      if (summaryEl) {
        summaryEl.textContent = isEn
          ? `Summary: ${state.type} • ${state.content} • ${state.timeline}`
          : `Ringkasan: ${state.type} • ${state.content} • ${state.timeline}`;
      }
      if (waBtn) {
        waBtn.dataset.waMessage = isEn
          ? `Hello Majastic Web, I would like to discuss a project: ${state.type} (${state.content}, ${state.timeline}).`
          : `Halo Majastic Web, saya ingin konsultasi proyek: ${state.type} (${state.content}, target ${state.timeline}).`;
      }
    };

    const bindGroup = (btns: HTMLButtonElement[], key: 'type' | 'content' | 'timeline') => {
      for (const btn of btns) {
        btn.addEventListener('click', () => {
          for (const b of btns) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          state[key] = btn.dataset.scopeLabel ?? state[key];
          syncScopeSummary();
        });
      }
    };
    bindGroup(typeBtns, 'type');
    bindGroup(contentBtns, 'content');
    bindGroup(timelineBtns, 'timeline');
    syncScopeSummary();
  }

  // Harbor Tech Fleet category filter pills inside Dermaga Armada Tech drawer
  const harborFilterBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-harbor-filter]'));
  const harborToolCards = Array.from(root.querySelectorAll<HTMLElement>('[data-harbor-tool]'));
  for (const btn of harborFilterBtns) {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.harborFilter ?? 'all';
      for (const b of harborFilterBtns) b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      for (const card of harborToolCards) {
        const show = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('hidden', !show);
      }
    });
  }

  precinctBackBtn?.addEventListener('click', backToAerial);
  precinctOpenBtn?.addEventListener('click', () => {
    if (activePrecinct) handleDistrictClick(activePrecinct, true);
  });

  drawerCloseBtn?.addEventListener('click', closeDrawer);
  drawerBackdrop?.addEventListener('click', closeDrawer);
  resetCamBtn?.addEventListener('click', backToAerial);

  audioToggleBtn?.addEventListener('click', () => {
    const on = ambientAudio.toggle();
    if (audioLabelEl) {
      audioLabelEl.textContent = isEn ? (on ? 'Sound: On' : 'Sound: Off') : on ? 'Suara: On' : 'Suara: Off';
    }
    if (audioLabelMobileEl) {
      audioLabelMobileEl.textContent = on ? 'On' : 'Off';
    }
    if (audioDotEl) {
      audioDotEl.style.backgroundColor = on ? '#5ce9f7' : '#6f6b64';
      audioDotEl.style.boxShadow = on ? '0 0 8px #5ce9f7' : 'none';
    }
  });

  const openWebWarp = () => {
    warpOpen = true;
    drawerOpen = false;
    delete root.dataset.activeDistrict;
    drawerOverlay?.setAttribute('data-open', 'false');
    drawerOverlay?.setAttribute('aria-hidden', 'true');
    ambientAudio.playWarpChime();

    // Portal itself ignites to pure white first, then camera flies INSIDE it -> pure white viewport seamlessly reveals Majastic Web!
    scene?.flyIntoWebPortal(() => {
      if (!warpOpen) return;
      warpOverlay?.setAttribute('data-open', 'true');
      warpOverlay?.setAttribute('aria-hidden', 'false');
    });
  };

  const closeWebWarp = () => {
    warpOpen = false;
    warpOverlay?.setAttribute('data-open', 'false');
    warpOverlay?.setAttribute('aria-hidden', 'true');
    scene?.resetPortalState();
    backToAerial();
  };

  warpTriggerBtn?.addEventListener('click', openWebWarp);
  warpBackBtn?.addEventListener('click', closeWebWarp);

  timeToggleBtn?.addEventListener('click', () => {
    if (!scene) return;
    ambientAudio.playChime();
    const { mode } = scene.getTimeState();
    const nextIdx = (TIME_CYCLE.indexOf(mode) + 1) % TIME_CYCLE.length;
    scene.setTimeMode(TIME_CYCLE[nextIdx]);
  });

  tourStartBtn?.addEventListener('click', () => {
    ambientAudio.playChime();
    if (tourActive) {
      stopTour(true);
    } else {
      drawerOpen = false;
      delete root.dataset.activeDistrict;
      setPrecinctBanner(null);
      drawerOverlay?.setAttribute('data-open', 'false');
      drawerOverlay?.setAttribute('aria-hidden', 'true');
      goToTourStop(0, true);
    }
  });

  tourPrevBtn?.addEventListener('click', () => goToTourStop(tourIdx - 1, false));
  tourNextBtn?.addEventListener('click', () => goToTourStop(tourIdx + 1, false));
  tourCloseBtn?.addEventListener('click', () => stopTour(true));
  tourOpenDetailBtn?.addEventListener('click', () => {
    const stop = CITADEL_TOUR_STOPS[tourIdx];
    stopTour(false);
    if (stop) handleDistrictClick(stop.districtId, true);
  });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName ?? '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (!typing && (e.key === 'h' || e.key === 'H')) {
      setShowcaseMode(!showcaseMode);
      return;
    }
    if (e.key === 'Escape') {
      if (warpOpen) closeWebWarp();
      else if (showcaseMode) setShowcaseMode(false);
      else if (tourActive) stopTour(true);
      else if (drawerOpen) closeDrawer();
      else if (activePrecinct) backToAerial();
    }
  });
}
