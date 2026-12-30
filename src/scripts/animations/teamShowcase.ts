import gsap from 'gsap';
import { prefersReducedMotion } from '../webgl/quality';

/**
 * Powers BOTH the Homepage `#team` Interactive Roster and the dedicated `/team` Editorial Stage.
 * On hover (fine-pointer desktop) or click/tap (all devices):
 *  1. Giant background display typography & concentric rings glide subtly into place
 *  2. Cutout transparent portrait rises smoothly from below with zero background seam
 *  3. Role, bio, skill pills & LinkedIn link stagger in cleanly afterward
 */
export function initTeamShowcase(): () => void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-team-showcase]'));
  if (!roots.length) return () => {};

  const reduced = prefersReducedMotion();
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cleanups: Array<() => void> = [];

  for (const root of roots) {
    const filterBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-team-filter]'));
    const rows = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-member-row]'));
    const panes = Array.from(root.querySelectorAll<HTMLElement>('[data-member-pane]'));
    const lens = root.querySelector<HTMLElement>('[data-stage-lens]');
    const stage = root.querySelector<HTMLElement>('[data-member-stage]');
    if (!rows.length || !panes.length) continue;

    let activeId = root.dataset.initialMember ?? rows[0].dataset.memberRow ?? '';
    let activeTl: gsap.core.Timeline | null = null;

    const hidePaneImmediately = (pane: HTMLElement) => {
      gsap.killTweensOf(pane);
      const children = pane.querySelectorAll<HTMLElement | SVGElement>(
        '[data-member-ghost], [data-member-rings], [data-member-portrait], [data-member-detail]'
      );
      if (children.length) gsap.killTweensOf(children);
      gsap.set(pane, {
        opacity: 0,
        visibility: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      });
    };

    const showMember = (id: string, animate = true) => {
      if (!id) return;
      if (id === activeId && animate) return;
      const targetPane = panes.find((p) => p.dataset.memberPane === id);
      if (!targetPane) return;

      const prevPane = panes.find((p) => p.dataset.memberPane === activeId);
      activeId = id;
      root.dataset.activeMember = id;

      rows.forEach((row) => {
        const isCurrent = row.dataset.memberRow === id;
        row.dataset.active = isCurrent ? 'true' : 'false';
        row.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
      });

      // Kill any in-flight timeline AND immediately clear every pane except target & single outgoing prevPane
      activeTl?.kill();
      activeTl = null;

      for (const pane of panes) {
        if (pane === targetPane) {
          gsap.killTweensOf(pane);
          const children = pane.querySelectorAll<HTMLElement | SVGElement>(
            '[data-member-ghost], [data-member-rings], [data-member-portrait], [data-member-detail]'
          );
          if (children.length) gsap.killTweensOf(children);
        } else if (!animate || reduced || pane !== prevPane) {
          hidePaneImmediately(pane);
        } else {
          gsap.killTweensOf(pane);
          const children = pane.querySelectorAll<HTMLElement | SVGElement>(
            '[data-member-ghost], [data-member-rings], [data-member-portrait], [data-member-detail]'
          );
          if (children.length) gsap.killTweensOf(children);
        }
      }

      if (!animate || reduced) {
        gsap.set(targetPane, {
          opacity: 1,
          visibility: 'visible',
          pointerEvents: 'auto',
          zIndex: 2,
        });
        return;
      }

      const tl = gsap.timeline();
      activeTl = tl;

      // 1. Swiftly clear outgoing member BEFORE incoming portrait rises (zero ghost overlap!)
      const hasPrev = Boolean(prevPane && prevPane !== targetPane);
      const enterAt = hasPrev ? 0.13 : 0.02;

      if (prevPane && hasPrev) {
        gsap.set(prevPane, { zIndex: 1, pointerEvents: 'none' });
        tl.to(
          prevPane,
          {
            opacity: 0,
            duration: 0.14,
            ease: 'power2.in',
            onComplete: () => {
              hidePaneImmediately(prevPane);
            },
          },
          0
        );
      }

      // 2. Prepare incoming pane & animate layered depth (ghost text + rings -> cutout portrait -> details)
      const ghost = targetPane.querySelector<HTMLElement>('[data-member-ghost]');
      const rings = targetPane.querySelector<SVGElement | HTMLElement>('[data-member-rings]');
      const portrait = targetPane.querySelector<HTMLElement>('[data-member-portrait]');
      const details = Array.from(targetPane.querySelectorAll<HTMLElement>('[data-member-detail]'));

      // Pre-hide incoming elements so zero frame flashes before `enterAt`
      if (ghost) gsap.set(ghost, { opacity: 0, y: 20 });
      if (rings) gsap.set(rings, { opacity: 0, scale: 0.92, rotation: -10 });
      if (portrait) gsap.set(portrait, { opacity: 0, y: 30, scale: 0.96 });
      if (details.length) gsap.set(details, { opacity: 0, y: 14 });

      gsap.set(targetPane, { visibility: 'visible', pointerEvents: 'auto', opacity: 1, zIndex: 2 });

      if (ghost) {
        tl.to(
          ghost,
          { opacity: 1, y: 0, duration: 0.58, ease: 'power3.out', clearProps: 'transform' },
          enterAt
        );
      }

      if (rings) {
        tl.to(
          rings,
          {
            opacity: 1,
            scale: 1,
            rotation: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          enterAt
        );
      }

      if (portrait) {
        tl.to(
          portrait,
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          enterAt + 0.04
        );
      }

      if (details.length) {
        tl.to(
          details,
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          enterAt + 0.14
        );
      }
    };

    const applyFilter = (division: string, animateSwitch = true) => {
      root.dataset.activeDivision = division;
      filterBtns.forEach((btn) => {
        const isSelected = btn.dataset.teamFilter === division;
        btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        btn.dataset.active = isSelected ? 'true' : 'false';
      });

      const visibleRows: HTMLButtonElement[] = [];
      rows.forEach((row) => {
        const rowDiv = row.dataset.memberDivision ?? '';
        const match = division === 'all' || rowDiv === division;
        row.hidden = !match;
        if (match) visibleRows.push(row);
      });

      // Keep current active member if still visible; otherwise activate first visible row
      const stillVisible = visibleRows.some((r) => r.dataset.memberRow === activeId);
      if (!stillVisible && visibleRows[0]?.dataset.memberRow) {
        showMember(visibleRows[0].dataset.memberRow, animateSwitch);
      }
    };

    // Deep-link via URL hash (both initial load & same-page hashchange)
    const syncFromHash = (animate: boolean) => {
      const hashId = window.location.hash.replace('#', '');
      const hashRow = hashId ? rows.find((r) => r.dataset.memberRow === hashId) : undefined;
      if (hashRow?.dataset.memberRow) {
        if (filterBtns.length && root.dataset.activeDivision !== 'all') {
          const targetDiv = hashRow.dataset.memberDivision ?? 'all';
          if (root.dataset.activeDivision !== targetDiv) {
            applyFilter(targetDiv, false);
          }
        }
        showMember(hashRow.dataset.memberRow, animate);
        return true;
      }
      return false;
    };

    const initialDiv = root.dataset.defaultFilter ?? 'web';
    if (filterBtns.length) {
      applyFilter(initialDiv, false);
    }
    if (!syncFromHash(false)) {
      showMember(activeId, false);
    }

    // Event bindings
    const listeners: Array<() => void> = [];
    const onHashChange = () => {
      syncFromHash(true);
    };
    window.addEventListener('hashchange', onHashChange);
    listeners.push(() => window.removeEventListener('hashchange', onHashChange));

    for (const btn of filterBtns) {
      const fn = () => {
        const div = btn.dataset.teamFilter ?? 'all';
        applyFilter(div, true);
      };
      btn.addEventListener('click', fn);
      listeners.push(() => btn.removeEventListener('click', fn));
    }

    for (const row of rows) {
      const id = row.dataset.memberRow ?? '';
      const onClick = () => showMember(id, true);
      row.addEventListener('click', onClick);
      listeners.push(() => row.removeEventListener('click', onClick));

      if (isFinePointer) {
        const onEnter = () => showMember(id, true);
        row.addEventListener('pointerenter', onEnter);
        listeners.push(() => row.removeEventListener('pointerenter', onEnter));
      }
    }

    // Subtle circular editorial lens ring following pointer across /team portrait stage (reference detail!)
    if (lens && stage && isFinePointer && !reduced) {
      const xTo = gsap.quickTo(lens, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(lens, 'y', { duration: 0.35, ease: 'power3.out' });

      const onMove = (e: PointerEvent) => {
        const rect = stage.getBoundingClientRect();
        xTo(e.clientX - rect.left - lens.offsetWidth / 2);
        yTo(e.clientY - rect.top - lens.offsetHeight / 2);
        lens.style.opacity = '1';
      };
      const onLeave = () => {
        lens.style.opacity = '0';
      };

      stage.addEventListener('pointermove', onMove, { passive: true });
      stage.addEventListener('pointerleave', onLeave, { passive: true });
      listeners.push(() => {
        stage.removeEventListener('pointermove', onMove);
        stage.removeEventListener('pointerleave', onLeave);
      });
    }

    cleanups.push(() => {
      activeTl?.kill();
      for (const off of listeners) off();
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}