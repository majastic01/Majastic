import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../webgl/quality';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface SegmentEntry {
  activePath: SVGPathElement;
  length: number;
  orb: SVGCircleElement;
  nodeGroup: SVGGElement;
  targetCard: HTMLElement;
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, tag);
}

/**
 * Dynamically builds the winding ("nguler") rounded serpentine SVG conduit on
 * BOTH Desktop (>= 768px) and Mobile (< 768px):
 * - Desktop: exits side edge of card i -> rounded 90deg bend -> rune node (○) above card i+1
 * - Mobile: exits bottom-center of alternating card i -> smooth rounded S-curve across -> rune node (○) above card i+1
 * Every node circle renders opaque fill ON TOP of the path end so the line NEVER pierces through any circle.
 */
export function initWorkflowSerpentine(): () => void {
  const track = document.querySelector<HTMLElement>('[data-workflow-track]');
  const svg = document.querySelector<SVGSVGElement>('[data-workflow-svg]');
  if (!track || !svg) return () => {};

  const reduced = prefersReducedMotion();
  let triggers: ScrollTrigger[] = [];
  let rebuildFrame = 0;

  const clearTriggers = () => {
    for (const tr of triggers) tr.kill();
    triggers = [];
  };

  const renderPaths = () => {
    clearTriggers();

    const cards = Array.from(track.querySelectorAll<HTMLElement>('[data-workflow-card]'));
    const layer = svg.querySelector<SVGGElement>('[data-workflow-layer]');
    if (!layer || cards.length < 2) return;

    while (layer.firstChild) layer.removeChild(layer.firstChild);

    const isDesktop = window.innerWidth >= 768;
    const trackRect = track.getBoundingClientRect();
    const width = Math.max(trackRect.width, 1);
    const height = Math.max(trackRect.height, 1);

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));

    const segments: SegmentEntry[] = [];
    const nodeRadius = isDesktop ? 11 : 9;

    for (let i = 0; i < cards.length - 1; i++) {
      const fromCard = cards[i];
      const toCard = cards[i + 1];
      const fromSide = fromCard.dataset.side ?? 'left';

      const a = fromCard.getBoundingClientRect();
      const b = toCard.getBoundingClientRect();

      let dMain: string;
      let originX: number;
      let originY: number;
      let nodeX: number;
      let nodeY: number;
      const toTop = b.top - trackRect.top;

      if (isDesktop) {
        const fromTop = a.top - trackRect.top;
        const fromMidY = fromTop + a.height * 0.42;
        originX = fromSide === 'left' ? a.right - trackRect.left : a.left - trackRect.left;
        originY = fromMidY;

        nodeX = b.left - trackRect.left + b.width * 0.5;
        nodeY = toTop - 30;
        const stopY = nodeY - nodeRadius;

        const dir = nodeX > originX ? 1 : -1;
        const radius = Math.min(30, Math.abs(nodeX - originX) * 0.4, Math.max(8, Math.abs(stopY - originY) * 0.45));
        const turnX = nodeX - dir * radius;

        dMain = [
          `M ${originX.toFixed(1)} ${originY.toFixed(1)}`,
          `L ${turnX.toFixed(1)} ${originY.toFixed(1)}`,
          `Q ${nodeX.toFixed(1)} ${originY.toFixed(1)} ${nodeX.toFixed(1)} ${(originY + radius).toFixed(1)}`,
          `L ${nodeX.toFixed(1)} ${stopY.toFixed(1)}`,
        ].join(' ');
      } else {
        // Mobile true "nguler" S-curve: cleanly exits bottom of alternating card i -> sweeps smoothly -> stops at node top rim
        const fromBottom = a.bottom - trackRect.top;
        const aLeft = a.left - trackRect.left;
        const bLeft = b.left - trackRect.left;

        // Bias exit slightly toward the outer edge and entry slightly toward the opposite side for unmistakable S-curve flow
        originX = fromSide === 'left' ? aLeft + a.width * 0.28 : aLeft + a.width * 0.72;
        originY = fromBottom;

        nodeX = fromSide === 'left' ? bLeft + b.width * 0.72 : bLeft + b.width * 0.28;
        nodeY = toTop - 22;
        const stopY = nodeY - nodeRadius;

        const midY = originY + (stopY - originY) * 0.5;
        const dx = nodeX - originX;
        const dir = dx >= 0 ? 1 : -1;
        const r = Math.min(16, Math.abs(dx) * 0.35, Math.max(6, (stopY - originY) * 0.24));

        dMain = [
          `M ${originX.toFixed(1)} ${originY.toFixed(1)}`,
          `L ${originX.toFixed(1)} ${(midY - r).toFixed(1)}`,
          `Q ${originX.toFixed(1)} ${midY.toFixed(1)} ${(originX + dir * r).toFixed(1)} ${midY.toFixed(1)}`,
          `L ${(nodeX - dir * r).toFixed(1)} ${midY.toFixed(1)}`,
          `Q ${nodeX.toFixed(1)} ${midY.toFixed(1)} ${nodeX.toFixed(1)} ${(midY + r).toFixed(1)}`,
          `L ${nodeX.toFixed(1)} ${stopY.toFixed(1)}`,
        ].join(' ');
      }

      // Dim architectural dashed guide rail
      const basePath = createSvgEl('path');
      basePath.setAttribute('d', dMain);
      basePath.setAttribute('fill', 'none');
      basePath.setAttribute('stroke', 'rgba(169, 243, 248, 0.18)');
      basePath.setAttribute('stroke-width', '1.4');
      basePath.setAttribute('stroke-dasharray', '4 6');
      layer.appendChild(basePath);

      // Tiny vertical stem strictly between node bottom rim and target card top edge (never crosses circle!)
      const stemPath = createSvgEl('line');
      stemPath.setAttribute('x1', nodeX.toFixed(1));
      stemPath.setAttribute('y1', (nodeY + nodeRadius).toFixed(1));
      stemPath.setAttribute('x2', nodeX.toFixed(1));
      stemPath.setAttribute('y2', toTop.toFixed(1));
      stemPath.setAttribute('stroke', 'rgba(169, 243, 248, 0.36)');
      stemPath.setAttribute('stroke-width', '1.25');
      layer.appendChild(stemPath);

      // Active glowing energy path that draws ("nguler") forward with scroll
      const activePath = createSvgEl('path');
      activePath.setAttribute('d', dMain);
      activePath.setAttribute('fill', 'none');
      activePath.setAttribute('stroke', 'url(#serpentine-grad)');
      activePath.setAttribute('stroke-width', isDesktop ? '2.1' : '1.9');
      activePath.setAttribute('stroke-linecap', 'round');
      activePath.setAttribute('filter', 'url(#serpentine-glow)');
      layer.appendChild(activePath);

      const length = activePath.getTotalLength();
      activePath.setAttribute('stroke-dasharray', String(length));
      activePath.setAttribute('stroke-dashoffset', reduced ? '0' : String(length));

      // Circular arcane node (○) rendered AFTER lines with solid #05070b core fill (never pierced!)
      const nodeGroup = createSvgEl('g');
      nodeGroup.setAttribute('transform', `translate(${nodeX.toFixed(1)} ${nodeY.toFixed(1)})`);
      nodeGroup.setAttribute('class', 'serpentine-node');
      nodeGroup.setAttribute('data-lit', reduced ? 'true' : 'false');

      const nodeHalo = createSvgEl('circle');
      nodeHalo.setAttribute('r', isDesktop ? '18' : '15');
      nodeHalo.setAttribute('fill', 'url(#node-halo-grad)');
      nodeHalo.setAttribute('class', 'node-halo');

      const nodeOuter = createSvgEl('circle');
      nodeOuter.setAttribute('r', String(nodeRadius));
      nodeOuter.setAttribute('fill', '#05070b');
      nodeOuter.setAttribute('stroke', '#a9f3f8');
      nodeOuter.setAttribute('stroke-width', '1.35');
      nodeOuter.setAttribute('class', 'node-outer');

      const nodeDash = createSvgEl('circle');
      nodeDash.setAttribute('r', String(nodeRadius + 4));
      nodeDash.setAttribute('fill', 'none');
      nodeDash.setAttribute('stroke', '#e6c989');
      nodeDash.setAttribute('stroke-opacity', '0.55');
      nodeDash.setAttribute('stroke-width', '0.9');
      nodeDash.setAttribute('stroke-dasharray', '3 5');
      nodeDash.setAttribute('class', 'node-dash');

      const nodeCore = createSvgEl('circle');
      nodeCore.setAttribute('r', isDesktop ? '3.5' : '2.9');
      nodeCore.setAttribute('fill', '#ccf8fb');
      nodeCore.setAttribute('class', 'node-core');

      nodeGroup.append(nodeHalo, nodeDash, nodeOuter, nodeCore);
      layer.appendChild(nodeGroup);

      // Tiny glowing orb traveling along the active tip of the snaking path
      const orb = createSvgEl('circle');
      orb.setAttribute('r', isDesktop ? '4.0' : '3.4');
      orb.setAttribute('fill', '#ffffff');
      orb.setAttribute('filter', 'url(#serpentine-glow)');
      orb.setAttribute('opacity', '0');
      layer.appendChild(orb);

      // Origin anchor pin dot sitting cleanly on source card edge
      const originPin = createSvgEl('circle');
      originPin.setAttribute('cx', originX.toFixed(1));
      originPin.setAttribute('cy', originY.toFixed(1));
      originPin.setAttribute('r', '3.2');
      originPin.setAttribute('fill', '#e6c989');
      originPin.setAttribute('filter', 'url(#serpentine-glow)');
      layer.appendChild(originPin);

      segments.push({ activePath, length, orb, nodeGroup, targetCard: toCard });
    }

    // First card is always lit as the entry point
    cards[0].setAttribute('data-lit', 'true');

    if (reduced) {
      for (const seg of segments) {
        seg.targetCard.setAttribute('data-lit', 'true');
      }
      return;
    }

    const masterTrigger = ScrollTrigger.create({
      trigger: track,
      start: 'top 72%',
      end: 'bottom 78%',
      scrub: 0.35,
      onUpdate(self) {
        const totalSegments = segments.length;
        const scaled = self.progress * totalSegments;

        for (let i = 0; i < totalSegments; i++) {
          const seg = segments[i];
          const local = Math.max(0, Math.min(1, scaled - i));

          seg.activePath.setAttribute('stroke-dashoffset', String(seg.length * (1 - local)));

          if (local > 0.01 && local < 0.995) {
            const pt = seg.activePath.getPointAtLength(local * seg.length);
            seg.orb.setAttribute('cx', pt.x.toFixed(1));
            seg.orb.setAttribute('cy', pt.y.toFixed(1));
            seg.orb.setAttribute('opacity', '1');
          } else {
            seg.orb.setAttribute('opacity', '0');
          }

          const reached = local >= 0.92;
          seg.nodeGroup.setAttribute('data-lit', reached ? 'true' : 'false');
          seg.targetCard.setAttribute('data-lit', reached ? 'true' : 'false');
        }
      },
    });

    triggers.push(masterTrigger);
  };

  let lastWidth = 0;
  const scheduleRebuild = (force = false) => {
    const currentWidth = Math.round(track.getBoundingClientRect().width);
    if (!force && currentWidth === lastWidth) return;
    lastWidth = currentWidth;
    cancelAnimationFrame(rebuildFrame);
    rebuildFrame = requestAnimationFrame(() => renderPaths());
  };

  scheduleRebuild(true);

  const ro = new ResizeObserver(() => scheduleRebuild(false));
  ro.observe(track);

  return () => {
    cancelAnimationFrame(rebuildFrame);
    ro.disconnect();
    clearTriggers();
  };
}