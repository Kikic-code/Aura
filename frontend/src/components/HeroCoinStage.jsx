import { useEffect, useRef } from 'react';
import '../styles/hero-stage.css';

/**
 * Full-bleed animated pixel-cube matrix backdrop.
 * - variant="hero": dense across top/middle with scattered pixel dissolve along bottom edge.
 * - variant="footer": scattered pixel dissolve emerging from top edge down into dense footer matrix.
 * - variant="banner": very low-contrast ambient pixel matrix for the logged-in header banner.
 */
export function HeroCoinStage({ variant = 'hero' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isFooter = variant === 'footer';
    const isBanner = variant === 'banner';
    const isOnboarding = variant === 'onboarding';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let width = 0;
    let height = 0;

    const CELL = 12;
    const CUBE = 8;
    let cols = 0;
    let rows = 0;
    let cells = [];
    let outlineFrames = [];

    const pointer = { x: -9999, y: -9999 };

    const initGrid = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / CELL) + 1;
      rows = Math.ceil(height / CELL) + 1;

      cells = [];
      for (let r = 0; r < rows; r++) {
        const ny = r / Math.max(rows - 1, 1);
        for (let c = 0; c < cols; c++) {
          const rnd = Math.random();
          const isScatterBand = isBanner
            ? ny > 0.54 && Math.random() < (ny - 0.5) * 2.1
            : isFooter
              ? ny < 0.28 && Math.random() < (0.3 - ny) * 3.1
              : isOnboarding
                ? false
                : ny > 0.82 && Math.random() < (ny - 0.8) * 3.2;
          const visible = isBanner
            ? ny <= 0.62 || isScatterBand
            : isFooter
              ? ny >= 0.22 || isScatterBand
              : isOnboarding
                ? true
                : ny <= 0.88 || isScatterBand;
          const isAmber = rnd > 0.86;
          cells.push({
            c,
            r,
            x: c * CELL,
            y: r * CELL,
            phase: Math.random() * Math.PI * 2,
            speed: isBanner || isOnboarding ? 0.8 + Math.random() * 1.6 : 0.9 + Math.random() * 2.1,
            baseAlpha: isBanner || isOnboarding ? 0.035 + Math.random() * 0.14 : 0.04 + Math.random() * 0.22,
            isAmber,
            isScatterBand,
            visible,
          });
        }
      }

      const frameCount = isBanner ? 8 : isFooter ? 8 : isOnboarding ? 12 : 14;
      outlineFrames = Array.from({ length: frameCount }, () => ({
        c: Math.floor(Math.random() * cols),
        r: isFooter
          ? Math.floor(rows * 0.25 + Math.random() * Math.max(1, rows * 0.7))
          : isOnboarding
            ? Math.floor(Math.random() * Math.max(1, rows))
            : Math.floor(Math.random() * Math.max(1, Math.floor(rows * 0.72))),
        life: Math.random() * 120,
        amber: Math.random() > 0.4,
      }));
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    initGrid();
    window.addEventListener('resize', initGrid);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      resizeObserver = new ResizeObserver(() => initGrid());
      resizeObserver.observe(canvas.parentElement);
    }

    let time = 0;

    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpRgb = (c1, c2, t) => [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t)),
    ];

    // Synced 14s 2-theme cycle: Coral Charcoal -> Solar Gold
    const getThemePalette = () => {
      if (prefersReducedMotion) {
        return {
          canvasHex: '#0c0c0d',
          bgRgb: [12, 12, 13],
          gradRgb: [18, 18, 20],
          baseRgb: [54, 54, 60],
          accentPrimary: [255, 93, 56],
          accentSecondary: [255, 143, 107],
        };
      }
      const p = (performance.now() % 14000) / 14000;
      const smooth = (t) => t * t * (3 - 2 * t);

      const t1 = {
        bg: [12, 12, 13],
        grad: [18, 18, 20],
        base: [54, 54, 60],
        p1: [255, 93, 56],
        p2: [255, 143, 107],
      };
      const t2 = {
        bg: [12, 12, 13],
        grad: [18, 18, 20],
        base: [54, 54, 60],
        p1: [245, 158, 11],
        p2: [255, 210, 125],
      };

      let k = 0;
      if (p <= 0.15 || p >= 0.95) {
        k = 0;
      } else if (p < 0.45) {
        k = smooth((p - 0.15) / 0.3);
      } else if (p <= 0.65) {
        k = 1;
      } else {
        k = 1 - smooth((p - 0.65) / 0.3);
      }

      const bgRgb = lerpRgb(t1.bg, t2.bg, k);
      return {
        canvasHex: `rgb(${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]})`,
        bgRgb,
        gradRgb: lerpRgb(t1.grad, t2.grad, k),
        baseRgb: lerpRgb(t1.base, t2.base, k),
        accentPrimary: lerpRgb(t1.p1, t2.p1, k),
        accentSecondary: lerpRgb(t1.p2, t2.p2, k),
      };
    };

    const render = () => {
      const pal = getThemePalette();
      const [bgR, bgG, bgB] = pal.bgRgb || [12, 12, 13];
      const [grR, grG, grB] = pal.gradRgb;
      const [bsR, bsG, bsB] = pal.baseRgb;
      const [pr, pg, pb] = pal.accentPrimary;
      const [sr, sg, sb] = pal.accentSecondary;

      ctx.fillStyle = pal.canvasHex;
      ctx.fillRect(0, 0, width, height);

      const bg = ctx.createLinearGradient(0, 0, 0, height);
      if (isBanner) {
        bg.addColorStop(0, `rgba(${grR}, ${grG}, ${grB}, 0.72)`);
        bg.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 0.94)`);
      } else if (isFooter) {
        bg.addColorStop(0, `rgba(${bgR}, ${bgG}, ${bgB}, 1)`);
        bg.addColorStop(0.32, `rgba(${grR}, ${grG}, ${grB}, 0.72)`);
        bg.addColorStop(1, `rgba(${grR}, ${grG}, ${grB}, 0.82)`);
      } else {
        bg.addColorStop(0, `rgba(${grR}, ${grG}, ${grB}, 0.76)`);
        bg.addColorStop(0.68, `rgba(${bgR}, ${bgG}, ${bgB}, 0.62)`);
        bg.addColorStop(1, `rgba(${bgR}, ${bgG}, ${bgB}, 1)`);
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.46;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (!cell.visible) continue;

        const wave = Math.sin(cell.c * 0.16 - time * 1.9 + cell.r * 0.11);
        const pulse = 0.5 + 0.5 * Math.sin(time * cell.speed + cell.phase);

        const dx = cell.x - pointer.x;
        const dy = cell.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        const hoverBoost = distSq < 19600 ? (1 - distSq / 19600) * (isBanner ? 0.35 : 0.55) : 0;

        let centerDamp = 1;
        if (!isFooter && !isBanner) {
          const cdx = (cell.x - cx) / Math.max(width * 0.34, 1);
          const cdy = (cell.y - cy) / Math.max(height * 0.28, 1);
          const centerDist = Math.sqrt(cdx * cdx + cdy * cdy);
          centerDamp = Math.min(1, Math.max(0.28, centerDist * 0.85));
        }

        const useSecondaryAccent = (cell.c + cell.r) % 3 === 0;
        const [ar, ag, ab] = useSecondaryAccent ? [sr, sg, sb] : [pr, pg, pb];

        if (cell.isScatterBand) {
          const scatterFlicker = 0.22 + 0.55 * pulse + hoverBoost;
          ctx.fillStyle = cell.isAmber
            ? `rgba(${ar}, ${ag}, ${ab}, ${(scatterFlicker * 0.48).toFixed(3)})`
            : `rgba(${bsR + 28}, ${bsG + 28}, ${bsB + 32}, ${(scatterFlicker * 0.36).toFixed(3)})`;
          ctx.fillRect(cell.x, cell.y, CUBE, CUBE);
          continue;
        }

        const alpha =
          (cell.baseAlpha + (wave > 0.45 ? 0.16 * pulse : 0.05 * pulse) + hoverBoost) * centerDamp;

        const maxCap = isBanner ? 0.32 : 0.58;
        const scaleMult = isBanner ? 0.85 : 1.25;

        if (cell.isAmber && (wave > 0.15 || hoverBoost > 0.08)) {
          ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${Math.min(maxCap, alpha * scaleMult).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(${bsR}, ${bsG}, ${bsB}, ${Math.min(isBanner ? 0.34 : 0.52, alpha * (isBanner ? 0.95 : 1.35)).toFixed(3)})`;
        }

        ctx.fillRect(cell.x, cell.y, CUBE, CUBE);
      }

      ctx.lineWidth = isBanner ? 1 : 1.5;
      for (let i = 0; i < outlineFrames.length; i++) {
        const f = outlineFrames[i];
        if (!prefersReducedMotion) {
          f.life += 0.65;
          if (f.life > 120) {
            f.life = 0;
            f.c = Math.floor(Math.random() * cols);
            f.r = isFooter
              ? Math.floor(rows * 0.25 + Math.random() * Math.max(1, rows * 0.7))
              : isOnboarding
                ? Math.floor(Math.random() * Math.max(1, rows))
                : Math.floor(Math.random() * Math.max(1, Math.floor(rows * 0.72)));
          }
        }
        const fade = Math.sin((f.life / 120) * Math.PI);
        const frameOp = isBanner ? 0.42 : 0.68;
        ctx.strokeStyle = f.amber
          ? `rgba(${sr}, ${sg}, ${sb}, ${(fade * frameOp).toFixed(3)})`
          : `rgba(${pr}, ${pg}, ${pb}, ${(fade * (isBanner ? 0.34 : 0.48)).toFixed(3)})`;
        ctx.strokeRect(f.c * CELL - 1, f.r * CELL - 1, CUBE + 2, CUBE + 2);
      }

      if (!prefersReducedMotion) {
        time += isBanner ? 0.016 : 0.018;
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', initGrid);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [variant]);

  return (
    <div
      className={`hero-cube-backdrop ${variant === 'footer' ? 'is-footer' : ''} ${variant === 'banner' ? 'is-banner' : ''} ${variant === 'onboarding' ? 'is-onboarding' : ''}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="hero-cube-canvas" />
      <div
        className={`hero-cube-vignette ${variant === 'footer' ? 'is-footer' : ''} ${variant === 'banner' ? 'is-banner' : ''} ${variant === 'onboarding' ? 'is-onboarding' : ''}`}
      />
    </div>
  );
}

export default HeroCoinStage;
