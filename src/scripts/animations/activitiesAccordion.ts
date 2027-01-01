/**
 * Controls the 4-Blade Cinematic Horizontal Accordion on desktop (`lg+`)
 * and the compact 01-04 focus switcher on mobile/tablet (`< lg`).
 * Zero layout thrashing — toggles `data-active` attributes driven by pure CSS transitions.
 */
export function bindActivitiesAccordion(): () => void {
  const root = document.querySelector<HTMLElement>('[data-activities-accordion]');
  if (!root) return () => {};

  const desktopBlades = Array.from(root.querySelectorAll<HTMLElement>('[data-activity-blade]'));
  const mobileTabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-activity-mobile-tab]'));
  const mobilePanels = Array.from(root.querySelectorAll<HTMLElement>('[data-activity-mobile-panel]'));

  if (!desktopBlades.length && !mobilePanels.length) return () => {};

  let activeIndex = 0;
  let hoverTimer: number | null = null;
  const cleanups: Array<() => void> = [];

  const setActive = (nextIndex: number) => {
    const total = Math.max(desktopBlades.length, mobilePanels.length);
    if (!total) return;
    activeIndex = ((nextIndex % total) + total) % total;
    root.dataset.activeIndex = String(activeIndex);

    desktopBlades.forEach((blade, idx) => {
      const isActive = idx === activeIndex;
      blade.dataset.active = isActive ? 'true' : 'false';
      blade.setAttribute('aria-expanded', isActive ? 'true' : 'false');
    });

    mobileTabs.forEach((tab, idx) => {
      const isActive = idx === activeIndex;
      tab.dataset.active = isActive ? 'true' : 'false';
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    mobilePanels.forEach((panel, idx) => {
      const isActive = idx === activeIndex;
      panel.dataset.active = isActive ? 'true' : 'false';
      panel.classList.toggle('hidden', !isActive);
      panel.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    });
  };

  desktopBlades.forEach((blade, idx) => {
    const onPointerEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (idx === activeIndex) return;
      if (hoverTimer !== null) window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        hoverTimer = null;
        setActive(idx);
      }, 55);
    };

    const onPointerLeave = () => {
      if (hoverTimer !== null) {
        window.clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    };

    const onFocusIn = () => {
      if (idx !== activeIndex) setActive(idx);
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-blade-cta]')) return;
      if (idx !== activeIndex) {
        e.preventDefault();
        setActive(idx);
      } else {
        blade.querySelector<HTMLAnchorElement>('[data-blade-cta]')?.click();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (activeIndex + 1) % desktopBlades.length;
        setActive(next);
        desktopBlades[next]?.focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (activeIndex - 1 + desktopBlades.length) % desktopBlades.length;
        setActive(prev);
        desktopBlades[prev]?.focus();
      }
    };

    blade.addEventListener('pointerenter', onPointerEnter);
    blade.addEventListener('pointerleave', onPointerLeave);
    blade.addEventListener('focusin', onFocusIn);
    blade.addEventListener('click', onClick);
    blade.addEventListener('keydown', onKeyDown);

    cleanups.push(() => {
      blade.removeEventListener('pointerenter', onPointerEnter);
      blade.removeEventListener('pointerleave', onPointerLeave);
      blade.removeEventListener('focusin', onFocusIn);
      blade.removeEventListener('click', onClick);
      blade.removeEventListener('keydown', onKeyDown);
    });
  });

  mobileTabs.forEach((tab, idx) => {
    const onClick = () => setActive(idx);
    tab.addEventListener('click', onClick);
    cleanups.push(() => tab.removeEventListener('click', onClick));
  });

  const onExternalSelect = (e: Event) => {
    const custom = e as CustomEvent<{ index?: number }>;
    if (typeof custom.detail?.index === 'number') {
      setActive(custom.detail.index);
    }
  };
  root.addEventListener('majastic:select-activity', onExternalSelect);
  cleanups.push(() => root.removeEventListener('majastic:select-activity', onExternalSelect));

  setActive(0);

  return () => {
    if (hoverTimer !== null) window.clearTimeout(hoverTimer);
    cleanups.forEach((fn) => fn());
  };
}
