import { useEffect, useRef } from 'react';

const ROSE_QUARTZ = [249, 216, 225] as const;
const MISTY_BLUE = [171, 189, 206] as const;
const WHITE = [255, 255, 255] as const;

const rgba = (rgb: readonly [number, number, number], a: number) =>
  `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]} / ${a})`;

const MILESTONES = [
  { t: 0.12, label: 'CAREER' },
  { t: 0.37, label: 'SKILLS' },
  { t: 0.62, label: 'WELLNESS' },
  { t: 0.87, label: 'TRAVEL' },
] as const;

/** Parametric closed dream-orbit curve in normalized [0..1] artboard space. */
function orbitPoint(t: number, w: number, h: number): [number, number] {
  const a = t * Math.PI * 2 - Math.PI / 2;
  const cx = w * 0.56;
  const cy = h * 0.52;
  const rx = Math.min(w * 0.34, 420);
  const ry = Math.min(h * 0.3, 210);
  const lobe = 1 + 0.18 * Math.sin(a * 2 + 0.6) + 0.08 * Math.cos(a * 3 - 0.4);
  const x = cx + Math.cos(a) * rx * lobe;
  const y = cy + Math.sin(a) * ry * (1 + 0.12 * Math.cos(a * 2 - 0.5));
  return [x, y];
}

/**
 * Vision Board counterpart to the GRIDO1 circuit-map instrument panel:
 * halftone dot field + crawling dashed axes + concentric target rings +
 * self-drawing 2027 Dream Orbit loop + cursor reticle in Misty Blue.
 */
export function DreamOrbitMap({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = false;
    let startedAt: number | null = null;
    let traceDone = reduced;
    let rafId = 0;
    const pointer = { x: -999, y: -999, active: false };

    const LAP_MS = 4600;
    const COOL_MS = 900;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
    };

    const onLeave = () => {
      pointer.active = false;
    };

    const draw = (now: number) => {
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

      if (startedAt === null) startedAt = now;
      const elapsed = Math.max(0, now - startedAt);
      const tSec = reduced ? 0 : elapsed / 1000;

      // Lap progress (sine ease-in-out)
      let progress = 1;
      let heat = 0;
      if (!reduced) {
        const raw = Math.min(1, elapsed / LAP_MS);
        progress = 0.5 - 0.5 * Math.cos(Math.PI * raw);
        if (raw < 1) {
          heat = 1;
        } else {
          traceDone = true;
          heat = Math.max(0, 1 - (elapsed - LAP_MS) / COOL_MS);
        }
      }

      const cx = w * 0.56;
      const cy = h * 0.52;

      // 1. Halftone dot lattice + Misty Blue reticle
      const pitch = 24;
      const cols = Math.ceil(w / pitch);
      const rows = Math.ceil(h / pitch);
      const pCol = Math.floor(pointer.x / pitch);
      const pRow = Math.floor(pointer.y / pitch);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * pitch + pitch * 0.5;
          const y = r * pitch + pitch * 0.5;

          // Subtle elliptical landmass mask centered around the orbit
          const nx = (x - cx) / (w * 0.44);
          const ny = (y - cy) / (h * 0.44);
          const distCenter = Math.hypot(nx, ny);
          if (distCenter > 1.15) continue;

          let glow = 0;
          if (pointer.active && traceDone) {
            const d = Math.hypot(x - pointer.x, y - pointer.y);
            if (d < 150) glow = Math.max(glow, 1 - d / 150);
            if (c === pCol || r === pRow) glow = Math.max(glow, 0.34);
          }

          if (glow > 0.28 && (r + c) % 2 === 0) {
            const size = 2.6 + glow * 5.2;
            ctx.fillStyle = rgba(MISTY_BLUE, 0.24 + glow * 0.58);
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          } else {
            const baseAlpha = Math.max(0.05, 0.16 * (1 - distCenter * 0.55));
            ctx.fillStyle =
              glow > 0.1 ? rgba(MISTY_BLUE, 0.22 + glow * 0.4) : rgba(ROSE_QUARTZ, baseAlpha);
            ctx.beginPath();
            ctx.arc(x, y, glow > 0.1 ? 2.1 : 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 2. Crawling dashed grid axes
      const dashPeriod = 22;
      ctx.save();
      ctx.strokeStyle = rgba(ROSE_QUARTZ, 0.18);
      ctx.lineWidth = 1;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -(tSec * 3.1) % dashPeriod;
      const xs = [w * 0.26, cx, w * 0.86];
      for (const gx of xs) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
      ctx.restore();

      // 3. Concentric orbital rings + hub ping
      const ringRadii = [44, Math.min(w, h) * 0.28, Math.min(w, h) * 0.4];
      ringRadii.forEach((rad, i) => {
        ctx.strokeStyle = rgba(i === 0 ? MISTY_BLUE : ROSE_QUARTZ, i === 0 ? 0.36 : 0.12);
        ctx.lineWidth = i === 0 ? 1.4 : 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      });

      const pingPhase = (tSec / 4.2) % 1;
      const pingEase = 1 - (1 - pingPhase) * (1 - pingPhase);
      ctx.strokeStyle = rgba(MISTY_BLUE, 0.42 * (1 - pingPhase) * (1 - pingPhase));
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 8 + pingEase * 68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = rgba(MISTY_BLUE, 0.85);
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // 4. Resting Rose Quartz orbit track ribbon
      const STEPS = 180;
      ctx.strokeStyle = rgba(ROSE_QUARTZ, 0.22);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const [px, py] = orbitPoint(i / STEPS, w, h);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // 5. Progressive Misty Blue trace with additive glow + hot tip
      const activeSteps = Math.max(2, Math.round(progress * STEPS));
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (heat > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(MISTY_BLUE, 0.14 * heat);
        ctx.lineWidth = 11;
        ctx.beginPath();
        for (let i = 0; i <= activeSteps; i++) {
          const [px, py] = orbitPoint(i / STEPS, w, h);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }

      ctx.strokeStyle = rgba(MISTY_BLUE, 0.92);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= activeSteps; i++) {
        const [px, py] = orbitPoint(i / STEPS, w, h);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Hot filament tip spark while drawing/cooling
      if (heat > 0.02) {
        const [tx, ty] = orbitPoint(progress, w, h);
        ctx.globalCompositeOperation = 'lighter';
        const spark = ctx.createRadialGradient(tx, ty, 0, tx, ty, 18);
        spark.addColorStop(0, rgba(WHITE, 0.92 * heat));
        spark.addColorStop(0.4, rgba(MISTY_BLUE, 0.55 * heat));
        spark.addColorStop(1, rgba(MISTY_BLUE, 0));
        ctx.fillStyle = spark;
        ctx.beginPath();
        ctx.arc(tx, ty, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 6. Four Milestone Diamond Markers along the orbit
      ctx.font = '700 10px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      for (const m of MILESTONES) {
        const [mx, my] = orbitPoint(m.t, w, h);
        const lit = progress >= m.t;
        const age = lit ? Math.min(1, (progress - m.t) / 0.09) : 0;

        if (lit && age < 1) {
          ctx.strokeStyle = rgba(ROSE_QUARTZ, (1 - age) * 0.7);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(mx, my, 8 + age * 22, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = lit ? rgba(MISTY_BLUE, 1) : rgba(ROSE_QUARTZ, 0.25);
        ctx.fillRect(-5, -5, 10, 10);
        ctx.strokeStyle = lit ? rgba(WHITE, 0.7) : rgba(ROSE_QUARTZ, 0.4);
        ctx.lineWidth = 1;
        ctx.strokeRect(-5, -5, 10, 10);
        ctx.restore();

        ctx.fillStyle = lit ? rgba(ROSE_QUARTZ, 0.86) : rgba(ROSE_QUARTZ, 0.35);
        ctx.fillText(m.label, mx, my + 20);
      }

      // 7. Corner frame ticks
      const ticks = [
        [24, 24],
        [w - 24, 24],
        [24, h - 24],
        [w - 24, h - 24],
      ];
      ctx.fillStyle = rgba(ROSE_QUARTZ, 0.55);
      for (const [tx, ty] of ticks) {
        ctx.fillRect(tx - 3, ty - 3, 6, 6);
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !rafId) {
          rafId = window.requestAnimationFrame(draw);
        }
      },
      { threshold: 0.12 },
    );
    io.observe(canvas);

    const onVis = () => {
      if (!document.hidden && inView && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
