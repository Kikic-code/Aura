import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Fullscreen CRT / RGB phosphor dot-matrix splash screen.
 * Simulates a rolling thermal/light wave "cooking" across a curved subpixel grid.
 */
export function CookingSplash({ visible }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let time = 0;

    const draw = () => {
      ctx.fillStyle = '#060709';
      ctx.fillRect(0, 0, width, height);

      // Spacing for dense phosphor subpixel matrix
      const spacing = width < 768 ? 14 : 16;
      const cols = Math.ceil(width / spacing) + 4;
      const rows = Math.ceil(height / spacing) + 4;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxDim = Math.max(width, height);

      for (let r = -2; r < rows; r++) {
        for (let c = -2; c < cols; c++) {
          const baseX = c * spacing + (r % 2 === 0 ? 0 : spacing * 0.5);
          const baseY = r * spacing;

          // Normalized coords [-1, 1]
          const nx = (baseX - cx) / (width * 0.5);
          const ny = (baseY - cy) / (height * 0.5);
          const dist = Math.sqrt(nx * nx + ny * ny);

          // CRT barrel warp + rolling cooking wave displacement
          const warp = 1 + dist * dist * 0.14;
          const waveRipple =
            Math.sin(nx * 3.4 - time * 3.2 + ny * 2.2) * 5.5 +
            Math.cos(ny * 4.1 + time * 2.4 - nx * 1.8) * 4.0;

          const px = cx + (baseX - cx) * warp + waveRipple * 0.65;
          const py = cy + (baseY - cy) * warp - waveRipple * 0.55;

          // Diagonal sweeping thermal/iridescent bands
          const band1 = Math.sin(nx * 2.8 + ny * 2.1 - time * 3.6);
          const band2 = Math.cos(nx * 2.1 - ny * 2.9 + time * 2.7);
          const heat = Math.max(0, band1 * 0.58 + band2 * 0.42);
          const shimmer = 0.25 + heat * 0.75;

          // Soft curved screen edge mask (like rounded CRT bezel in reference)
          const edgeX = Math.max(0, 1 - Math.pow(Math.abs(nx), 4.2));
          const edgeY = Math.max(0, 1 - Math.pow(Math.abs(ny), 4.2));
          const vignette = Math.min(1, edgeX * edgeY * 1.15);
          if (vignette <= 0.03) continue;

          // Subpixel RGB triad cycling across grid + heat amber highlight
          const triad = (c + r) % 3;
          let cr, cg, cb;
          if (triad === 0) {
            // Phosphor Red / Coral-Amber when heated
            cr = 235 + heat * 20;
            cg = 52 + heat * 110;
            cb = 58;
          } else if (triad === 1) {
            // Phosphor Green / Lime-Gold
            cr = 46 + heat * 120;
            cg = 220 + heat * 35;
            cb = 78;
          } else {
            // Phosphor Blue / Cyan-Violet
            cr = 62 + heat * 85;
            cg = 105 + heat * 90;
            cb = 245;
          }

          const radius = (width < 768 ? 1.8 : 2.15) + heat * 1.15;
          const alpha = (0.16 + shimmer * 0.72) * vignette;

          ctx.fillStyle = `rgba(${Math.round(cr)}, ${Math.round(cg)}, ${Math.round(cb)}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle glowing specular sweep across the curved dot-matrix screen
      const sweepX = cx + Math.sin(time * 1.5) * (width * 0.25);
      const sweepY = cy + Math.cos(time * 1.2) * (height * 0.18);
      const spec = ctx.createRadialGradient(sweepX, sweepY, 10, sweepX, sweepY, maxDim * 0.48);
      spec.addColorStop(0, 'rgba(255, 196, 110, 0.12)');
      spec.addColorStop(0.5, 'rgba(72, 160, 255, 0.05)');
      spec.addColorStop(1, 'rgba(6, 7, 9, 0)');
      ctx.fillStyle = spec;
      ctx.fillRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        time += 0.022;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cooking-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-live="polite"
          aria-label="Loading Aura"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: '#050608',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              display: 'block',
            }}
          />

          {/* Minimal central brand emblem & heat-bar */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              padding: '22px 34px',
              borderRadius: '14px',
              background: 'rgba(5, 7, 11, 0.62)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7)',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-family-display)',
                fontSize: '1.6rem',
                fontWeight: 700,
                letterSpacing: '0.28em',
                color: 'var(--color-primary-bright)',
                paddingLeft: '0.28em',
              }}
            >
              AURA
            </span>

            <div
              style={{
                width: '148px',
                height: '3px',
                borderRadius: '2px',
                background: 'rgba(255, 255, 255, 0.1)',
                overflow: 'hidden',
              }}
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{
                  duration: 0.85,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                style={{
                  width: '55%',
                  height: '100%',
                  background: 'linear-gradient(90deg, transparent, var(--color-primary-bright), var(--color-primary), transparent)',
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
