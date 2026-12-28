import { useEffect, useRef } from 'react';

interface ContourBackdropProps {
  /** Stroke color (subtle cherry/rose on light ground, subtle blush on dark). */
  lineColor?: string;
  /** Optional subtle halftone dot grid on dark surfaces. */
  halftone?: boolean;
  /** Accent rgb triplet for halftone cursor reticle, e.g. '171, 189, 206' for Misty Blue. */
  accentRgb?: string;
  /** Resting dot color rgb/rgba for halftone. */
  dotColor?: string;
  className?: string;
}

/**
 * Lightweight 2D procedural contour / halftone canvas backdrop.
 * Pauses offscreen via IntersectionObserver and respects prefers-reduced-motion.
 */
export function ContourBackdrop({
  lineColor = 'rgba(76, 2, 32, 0.09)',
  halftone = false,
  accentRgb = '171, 189, 206',
  dotColor = 'rgba(249, 216, 225, 0.16)',
  className = '',
}: ContourBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = true;
    let rafId = 0;
    let startMs = performance.now();
    const pointer = { x: -999, y: -999, active: false };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
    };

    const drawContours = (w: number, h: number, t: number) => {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1.15;
      const bands = 7;
      for (let b = 0; b < bands; b++) {
        const baseY = ((b + 0.5) / bands) * h;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 22) {
          const wave =
            Math.sin(x * 0.0045 + b * 0.9 + t * 0.45) * 28 +
            Math.cos(x * 0.0028 - b * 1.1 - t * 0.32) * 20;
          let pull = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = baseY + wave - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 32000) {
              pull = (1 - d2 / 32000) * Math.sign(dy || 1) * 14;
            }
          }
          const y = baseY + wave + pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const drawHalftone = (w: number, h: number, t: number) => {
      const pitch = 24;
      const cols = Math.ceil(w / pitch);
      const rows = Math.ceil(h / pitch);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * pitch + pitch * 0.5;
          const y = r * pitch + pitch * 0.5;
          const ambient =
            Math.sin(x * 0.006 + t * 0.4) * Math.cos(y * 0.007 - t * 0.3) * 0.5 + 0.5;

          let glow = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 140) glow = 1 - dist / 140;
          }

          if (glow > 0.25 && (r + c) % 2 === 0) {
            const size = 2.5 + glow * 6.5;
            ctx.fillStyle = `rgba(${accentRgb}, ${0.3 + glow * 0.65})`;
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          } else {
            const rad = 1.15 + ambient * 0.65 + glow * 1.4;
            ctx.fillStyle =
              glow > 0.1
                ? `rgba(${accentRgb}, ${0.22 + glow * 0.48})`
                : dotColor;
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const render = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const t = reduced ? 0 : (now - startMs) / 1000;
      if (halftone) {
        drawHalftone(w, h, t);
      } else {
        drawContours(w, h, t);
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !rafId) {
          rafId = window.requestAnimationFrame(render);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    const onVis = () => {
      if (!document.hidden && inView && !rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    rafId = window.requestAnimationFrame(render);

    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [accentRgb, dotColor, halftone, lineColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
