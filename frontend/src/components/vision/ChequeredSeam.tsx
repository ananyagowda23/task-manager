import { useEffect, useRef } from 'react';

interface ChequeredSeamProps {
  /** Which surface carries in from above: light surface into dark, or dark into light. */
  carry: 'light' | 'dark';
  surfaceColor?: string;
  accentColor?: string;
  className?: string;
}

const CELL = 22;
const SOLID_UNTIL = 0.16;
const ACCENT_SHARE = 0.08;

function hashCell(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Scroll-scrubbed chequered flag dissolve seam between light & dark editorial bands. */
export function ChequeredSeam({
  carry,
  surfaceColor,
  accentColor = '#abbdce',
  className = '',
}: ChequeredSeamProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const surface = surfaceColor ?? (carry === 'light' ? '#f9d8e1' : '#4c0220');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const draw = () => {
      rafId = 0;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const vh = window.innerHeight || 1;
      const progress = reduced
        ? 0.25
        : Math.max(0, Math.min(1, 1 - rect.top / vh));

      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      const lift = progress * 0.65;

      for (let y = 0; y < rows; y += 1) {
        const depth = y / Math.max(1, rows - 1) + lift;
        if (depth > 1) break;
        const solid = depth <= SOLID_UNTIL;
        const fade = Math.max(0, Math.min(1, 1 - (depth - SOLID_UNTIL) / (1 - SOLID_UNTIL)));
        if (!solid && fade <= 0) break;

        for (let x = 0; x < cols; x += 1) {
          if (!solid) {
            if ((x + y) % 2 !== 0) continue;
            if (hashCell(x, y) > fade) continue;
          }
          ctx.fillStyle =
            !solid && hashCell(x + 101, y + 57) < ACCENT_SHARE ? accentColor : surface;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [accentColor, carry, surfaceColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-[96px] sm:h-[126px] ${className}`}
    />
  );
}
