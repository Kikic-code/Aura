import { useEffect, useRef } from 'react';

/**
 * Ambient animated sparkling starfield for open margins and blank canvas spaces,
 * synced with the 14s Coral-Orange ↔ Solar Gold theme rotation.
 */
export function AuraWaveCanvas({ mood = 'amber', intensity = 1 }) {
  const canvasRef = useRef(null);
  const moodRef = useRef(mood);
  const intensityRef = useRef(intensity);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = null;
    let width = 0;
    let height = 0;

    const pointer = { x: -1, y: -1, targetX: -1, targetY: -1, active: false };

    const getSyncedColors = () => {
      const m = moodRef.current;
      if (m === 'positive') {
        return { primary: [52, 211, 153], bright: [167, 243, 208] };
      }
      if (m === 'negative') {
        return { primary: [248, 113, 113], bright: [254, 202, 202] };
      }

      const p = prefersReducedMotion ? 0 : (performance.now() % 14000) / 14000;
      const smooth = (t) => t * t * (3 - 2 * t);
      let k = 0;
      if (p <= 0.15 || p >= 0.95) k = 0;
      else if (p < 0.45) k = smooth((p - 0.15) / 0.3);
      else if (p <= 0.65) k = 1;
      else k = 1 - smooth((p - 0.65) / 0.3);

      return {
        primary: [
          Math.round(255 + (245 - 255) * k),
          Math.round(93 + (158 - 93) * k),
          Math.round(56 + (11 - 56) * k),
        ],
        bright: [
          255,
          Math.round(143 + (210 - 143) * k),
          Math.round(107 + (125 - 107) * k),
        ],
      };
    };

    const rgba = (rgb, alpha) =>
      `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;

    // Rotating 4-point sparkling stars
    const SPARKLE_COUNT = 52;
    const sparkles = Array.from({ length: SPARKLE_COUNT }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 4.2 + 2.8,
      speedY: -(Math.random() * 0.00026 + 0.00008),
      speedX: (Math.random() - 0.5) * 0.00012,
      alpha: Math.random() * 0.44 + 0.32,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 0.012,
      isWarmBright: idx % 2 === 0,
    }));

    const drawFourPointSparkle = (cx, cy, radius, rotation, colorRgb, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      const arm = radius;
      const waist = Math.max(0.7, radius * 0.2);

      // Soft outer halo
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, arm * 2.1);
      halo.addColorStop(0, rgba(colorRgb, alpha * 0.42));
      halo.addColorStop(1, rgba(colorRgb, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, arm * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 4-point diamond star
      ctx.beginPath();
      ctx.moveTo(0, -arm);
      ctx.quadraticCurveTo(waist * 0.65, -waist * 0.65, arm, 0);
      ctx.quadraticCurveTo(waist * 0.65, waist * 0.65, 0, arm);
      ctx.quadraticCurveTo(-waist * 0.65, waist * 0.65, -arm, 0);
      ctx.quadraticCurveTo(-waist * 0.65, -waist * 0.65, 0, -arm);
      ctx.closePath();

      ctx.fillStyle = rgba(colorRgb, alpha);
      ctx.fill();

      // Bright crisp core pin
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.8, radius * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 240, ${Math.min(0.95, alpha * 1.15).toFixed(3)})`;
      ctx.fill();

      ctx.restore();
    };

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

    const onPointerMove = (e) => {
      pointer.targetX = e.clientX / Math.max(width, 1);
      pointer.targetY = e.clientY / Math.max(height, 1);
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    let time = 0;

    const render = () => {
      const { primary, bright } = getSyncedColors();

      if (pointer.active) {
        if (pointer.x < 0) {
          pointer.x = pointer.targetX;
          pointer.y = pointer.targetY;
        } else {
          pointer.x += (pointer.targetX - pointer.x) * 0.08;
          pointer.y += (pointer.targetY - pointer.y) * 0.08;
        }
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        if (!prefersReducedMotion) {
          sp.y += sp.speedY * intensityRef.current;
          sp.x += sp.speedX + Math.sin(time * 0.45 + sp.phase) * 0.00006;
          sp.rot += sp.rotSpeed;
          if (sp.y < -0.05) sp.y = 1.05;
          if (sp.x < -0.05) sp.x = 1.05;
          if (sp.x > 1.05) sp.x = -0.05;
        }

        const sx = sp.x * width + (pointer.active ? (pointer.x - 0.5) * -14 : 0);
        const sy = sp.y * height + (pointer.active ? (pointer.y - 0.5) * -10 : 0);
        const twinkle = 0.45 + 0.55 * Math.sin(time * 2.3 + sp.phase);
        const scalePulse = 0.76 + 0.36 * Math.sin(time * 1.9 + sp.phase);
        const col = sp.isWarmBright ? bright : primary;
        const alpha = sp.alpha * twinkle * intensityRef.current;

        drawFourPointSparkle(sx, sy, sp.size * scalePulse, sp.rot, col, alpha);
      }

      if (!prefersReducedMotion) {
        time += 0.018 * intensityRef.current;
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
