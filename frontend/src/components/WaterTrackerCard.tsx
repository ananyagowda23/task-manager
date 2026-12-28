import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { LITRES_PER_GLASS, WATER_GOAL_GLASSES } from '../data/homeData';

interface Bubble {
  x: number; // 0..1 normalized across tank width
  yOffset: number; // px below water surface (or 0..1 bottom->surface)
  r: number;
  speed: number;
  wobblePhase: number;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

interface WaterTrackerCardProps {
  water: number;
  onSetWater: (glasses: number) => void;
  goalGlasses?: number;
  litresPerGlass?: number;
}

const WAVE_NODES = 48;

function useAnimatedValue(target: number, durationMs = 420): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (target - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) rafId = window.requestAnimationFrame(tick);
      else {
        currentRef.current = target;
        setDisplay(target);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

function createBubbles(): Bubble[] {
  return Array.from({ length: 14 }, (_, i) => ({
    x: 0.08 + ((i * 0.067 + (i % 3) * 0.025) % 0.84),
    yOffset: Math.random(),
    r: 2.2 + (i % 4) * 1.15,
    speed: 0.14 + (i % 5) * 0.038,
    wobblePhase: Math.random() * Math.PI * 2,
  }));
}

export function WaterTrackerCard({
  water,
  onSetWater,
  goalGlasses = WATER_GOAL_GLASSES,
  litresPerGlass = LITRES_PER_GLASS,
}: WaterTrackerCardProps) {
  const uid = useId().replace(/:/g, '');
  const tankWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const clampedWater = Math.max(0, Math.min(goalGlasses, water));
  const targetLitres = clampedWater * litresPerGlass;
  const maxLitres = goalGlasses * litresPerGlass;
  const animatedLitres = useAnimatedValue(targetLitres);
  const fillRatio = goalGlasses > 0 ? clampedWater / goalGlasses : 0;
  const pct = Math.round(fillRatio * 100);
  const goalMet = clampedWater >= goalGlasses;

  // Shared live refs so canvas physics loop never triggers React re-renders
  const fillTargetRef = useRef(fillRatio);
  fillTargetRef.current = fillRatio;

  const waveHeightsRef = useRef<Float32Array>(new Float32Array(WAVE_NODES));
  const waveVelsRef = useRef<Float32Array>(new Float32Array(WAVE_NODES));
  const splashDropsRef = useRef<SplashDrop[]>([]);
  const lastPointerXRef = useRef<number | null>(null);
  const currentFillRef = useRef(fillRatio);
  const inViewRef = useRef(true);

  const triggerSplash = useCallback((normX: number, strength = 15, withDrops = true) => {
    const heights = waveHeightsRef.current;
    const vels = waveVelsRef.current;
    const center = Math.round(Math.max(1, Math.min(WAVE_NODES - 2, normX * (WAVE_NODES - 1))));
    const spread = 4;
    for (let i = Math.max(0, center - spread); i <= Math.min(WAVE_NODES - 1, center + spread); i++) {
      const dist = Math.abs(i - center);
      const falloff = Math.cos((dist / (spread + 1)) * (Math.PI / 2));
      vels[i] += strength * falloff * 18;
      heights[i] += strength * falloff * 0.28;
    }

    if (withDrops && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const px = normX * rect.width;
      const fillVisual = Math.max(0.08, currentFillRef.current);
      const py = rect.height * (1 - fillVisual * 0.88);
      for (let d = 0; d < 7; d++) {
        splashDropsRef.current.push({
          x: px + (Math.random() - 0.5) * 14,
          y: py,
          vx: (Math.random() - 0.5) * 130,
          vy: -(90 + Math.random() * 115),
          r: 2 + Math.random() * 2.5,
          life: 1,
        });
      }
      if (splashDropsRef.current.length > 28) {
        splashDropsRef.current.splice(0, splashDropsRef.current.length - 28);
      }
    }
  }, []);

  // Gentle ripple pulse whenever water count increases/decreases via buttons or glasses
  const prevWaterRef = useRef(clampedWater);
  useEffect(() => {
    if (clampedWater !== prevWaterRef.current) {
      const added = clampedWater > prevWaterRef.current;
      prevWaterRef.current = clampedWater;
      const spot = 0.18 + Math.random() * 0.64;
      triggerSplash(spot, added ? 13 : -7, added);
    }
  }, [clampedWater, triggerSplash]);

  // Interactive 1D spring-wave blue water physics loop (GPU-light, pauses when hidden/offscreen)
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = tankWrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 1;
    let height = 1;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(100, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]) inViewRef.current = entries[0].isIntersecting;
            },
            { threshold: 0.01 },
          )
        : null;
    io?.observe(wrap);

    const bubbles = createBubbles();
    const heights = waveHeightsRef.current;
    const vels = waveVelsRef.current;
    const leftDeltas = new Float32Array(WAVE_NODES);
    const rightDeltas = new Float32Array(WAVE_NODES);
    let clock = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const drawStaticOrFrame = (dt: number, animate: boolean) => {
      if (animate) clock += dt;

      // Smooth damped fill level rise/drain
      const targetFill = fillTargetRef.current;
      currentFillRef.current += (targetFill - currentFillRef.current) * (1 - Math.exp(-5.2 * dt));
      const visualFill = Math.max(0.06, currentFillRef.current); // keep a subtle shimmering base line even at 0L
      const baseSurfaceY = height * (1 - visualFill * 0.9);

      if (animate) {
        // Spring-wave surface update
        const k = 160;
        const damping = 3.2;
        const spread = 0.24;

        for (let i = 0; i < WAVE_NODES; i++) {
          const gentle =
            Math.sin(clock * 1.9 + i * 0.34) * 2.2 +
            Math.sin(clock * 1.15 - i * 0.19) * 1.4;
          const acc = k * (gentle - heights[i]) - damping * vels[i];
          vels[i] += acc * dt;
          heights[i] += vels[i] * dt;
        }

        for (let pass = 0; pass < 4; pass++) {
          for (let i = 0; i < WAVE_NODES; i++) {
            if (i > 0) {
              leftDeltas[i] = spread * (heights[i] - heights[i - 1]);
              vels[i - 1] += leftDeltas[i];
            }
            if (i < WAVE_NODES - 1) {
              rightDeltas[i] = spread * (heights[i] - heights[i + 1]);
              vels[i + 1] += rightDeltas[i];
            }
          }
          for (let i = 0; i < WAVE_NODES; i++) {
            if (i > 0) heights[i - 1] += leftDeltas[i] * dt * 20;
            if (i < WAVE_NODES - 1) heights[i + 1] += rightDeltas[i] * dt * 20;
          }
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Soft back translucent sky-blue wave layer
      ctx.beginPath();
      const stepX = width / (WAVE_NODES - 1);
      ctx.moveTo(0, height);
      for (let i = 0; i < WAVE_NODES; i++) {
        const x = i * stepX;
        const backOffset =
          Math.sin(clock * 1.45 - i * 0.26) * 5.2 +
          Math.cos(clock * 0.9 + i * 0.14) * 3.0;
        const y = baseSurfaceY - 5 + heights[i] * 0.55 + (animate ? backOffset : 0);
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * stepX;
          ctx.quadraticCurveTo(prevX, y, (prevX + x) * 0.5, y);
        }
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      const backGrad = ctx.createLinearGradient(0, baseSurfaceY - 12, 0, height);
      backGrad.addColorStop(0, 'rgba(155, 212, 246, 0.52)');
      backGrad.addColorStop(1, 'rgba(92, 166, 218, 0.42)');
      ctx.fillStyle = backGrad;
      ctx.fill();

      // Main front rich sky-to-ocean BLUE wave layer
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < WAVE_NODES; i++) {
        const x = i * stepX;
        const y = Math.min(height - 4, Math.max(8, baseSurfaceY + heights[i]));
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * stepX;
          const prevY = Math.min(height - 4, Math.max(8, baseSurfaceY + heights[i - 1]));
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const frontGrad = ctx.createLinearGradient(0, baseSurfaceY - 6, 0, height);
      frontGrad.addColorStop(0, '#7AC8F2');
      frontGrad.addColorStop(0.28, '#4CA2DA');
      frontGrad.addColorStop(0.72, '#2B77B0');
      frontGrad.addColorStop(1, '#1B4F7A');
      ctx.fillStyle = frontGrad;
      ctx.fill();

      // Luminous white meniscus highlight riding the wave crest
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < WAVE_NODES; i++) {
        const x = i * stepX;
        const y = Math.min(height - 4, Math.max(8, baseSurfaceY + heights[i]));
        if (i === 0) ctx.moveTo(x, y);
        else {
          const prevX = (i - 1) * stepX;
          const prevY = Math.min(height - 4, Math.max(8, baseSurfaceY + heights[i - 1]));
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Clip rising pearlescent bubbles strictly inside the blue water volume
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < WAVE_NODES; i++) {
        const x = i * stepX;
        const y = Math.min(height - 4, Math.max(8, baseSurfaceY + heights[i]));
        if (i === 0) ctx.lineTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.clip();

      const waterDepth = Math.max(16, height - baseSurfaceY);
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (animate) {
          b.yOffset += b.speed * dt;
          if (b.yOffset > 1) b.yOffset = 0;
        }
        const bx = b.x * width + Math.sin(clock * 2.2 + b.wobblePhase) * 4;
        const by = height - b.yOffset * waterDepth;
        const bGrad = ctx.createRadialGradient(bx - b.r * 0.3, by - b.r * 0.35, b.r * 0.1, bx, by, b.r);
        bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        bGrad.addColorStop(0.55, 'rgba(205, 238, 255, 0.52)');
        bGrad.addColorStop(1, 'rgba(130, 198, 240, 0.18)');
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fillStyle = bGrad;
        ctx.fill();
      }
      ctx.restore();

      // Flying splash droplets when user taps or logs water
      const drops = splashDropsRef.current;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (animate) {
          d.vy += 420 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.life -= dt * 1.45;
        }
        if (d.life <= 0 || d.y > height + 10) {
          drops.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * d.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(98, 180, 232, ${(d.life * 0.85).toFixed(2)})`;
        ctx.fill();
      }
    };

    // Draw initial frame immediately
    drawStaticOrFrame(0.016, !prefersReduced);
    if (prefersReduced) {
      return () => {
        ro.disconnect();
        io?.disconnect();
      };
    }

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!document.hidden && inViewRef.current) {
        drawStaticOrFrame(dt, true);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io?.disconnect();
    };
  }, []);

  const handleTankPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const wrap = tankWrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (lastPointerXRef.current !== null && Math.abs(normX - lastPointerXRef.current) > 0.015) {
      triggerSplash(normX, 5.2, false);
    }
    lastPointerXRef.current = normX;
  };

  const handleTankClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const wrap = tankWrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    triggerSplash(normX, 18, true);
  };

  const adjustGlasses = (delta: number) => {
    const next = Math.max(0, Math.min(goalGlasses, clampedWater + delta));
    onSetWater(next);
  };

  const maxStr = Number.isInteger(maxLitres) ? maxLitres.toFixed(1) : maxLitres.toFixed(2);
  const ticks = [
    { label: `${maxLitres.toFixed(1)}L`, top: '12%' },
    { label: `${(maxLitres * 0.76).toFixed(1)}L`, top: '34%' },
    { label: `${(maxLitres * 0.52).toFixed(1)}L`, top: '57%' },
    { label: `${(maxLitres * 0.24).toFixed(1)}L`, top: '81%' },
  ];

  return (
    <motion.section
      className="room-water-card room-card font-soft"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Interactive water tank tracker"
    >
      {/* Clean Header matching screenshot */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#6D5461]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#4CA2DA]" />
            Hydration
          </span>
          <h2 className="m-0 mt-1 text-[22px] sm:text-[24px] font-bold tracking-[-0.015em] text-[#141414] leading-tight">
            Water Tank (2–3L)
          </h2>
        </div>

        <span
          className="rounded-full px-3 py-1 text-[12px] font-bold tabular-nums border"
          style={{
            backgroundColor: goalMet ? '#DFF1FC' : '#F6EEF2',
            borderColor: goalMet ? '#85C4EA' : '#EADCE4',
            color: goalMet ? '#1B5A86' : '#5B3A4B',
          }}
        >
          {goalMet ? '★ 100%' : `${pct}%`}
        </span>
      </div>

      {/* Interactive Glass Water Tank with Live Blue Spring-Wave Physics */}
      <div
        ref={tankWrapRef}
        onPointerMove={handleTankPointerMove}
        onPointerLeave={() => {
          lastPointerXRef.current = null;
        }}
        onClick={handleTankClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSplash(0.5, 18, true);
          }
        }}
        aria-label={`Interactive blue water tank at ${animatedLitres.toFixed(2)} litres of ${maxStr} litre goal. Click to splash.`}
        className="relative w-full h-[215px] sm:h-[245px] rounded-[24px] overflow-hidden cursor-pointer select-none border border-[#D4E2EE]"
        style={{
          background:
            'linear-gradient(180deg, #FFFFFF 0%, #F7FBFE 45%, #EBF4FB 100%)',
          boxShadow:
            'inset 0 2px 16px rgba(34, 88, 134, 0.1), inset 0 -4px 14px rgba(34, 88, 134, 0.08)',
        }}
      >
        {/* Left & right glossy glass reflection pills */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[6%] top-[8%] bottom-[12%] w-[10%] rounded-full"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.82), rgba(255,255,255,0.18))' }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[5%] top-[10%] bottom-[18%] w-[3.8%] rounded-full"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0.12))' }}
        />

        {/* Subtle volume tick marks inside left glass edge */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 z-10 w-12">
          {ticks.map((tick) => (
            <div
              key={tick.label}
              className="absolute left-0 flex items-center gap-1.5"
              style={{ top: tick.top }}
            >
              <span className="w-2.5 h-[1.5px] rounded-full bg-[#4A6A86]/55" />
              <span className="text-[10.5px] font-bold text-[#4A6A86]/75 tabular-nums leading-none">
                {tick.label}
              </span>
            </div>
          ))}
        </div>

        {/* Live Blue Water Physics Canvas */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
        />

        {/* Centered Frosted Readout Pill matching reference */}
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4">
          <div
            className="rounded-[20px] px-6 sm:px-8 py-4 text-center text-white border border-white/40"
            style={{
              background:
                'linear-gradient(145deg, rgba(32, 82, 122, 0.58) 0%, rgba(72, 126, 168, 0.5) 100%)',
              boxShadow: '0 10px 26px rgba(22, 62, 98, 0.2)',
            }}
          >
            <div className="font-sans text-[34px] sm:text-[42px] font-bold leading-none tracking-[-0.02em] tabular-nums">
              {animatedLitres.toFixed(2)}L
            </div>
            <div className="mt-1 text-[13px] font-semibold text-white/95">
              of {maxStr}L daily goal
            </div>
            <div className="mt-1.5 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">
              Move cursor to ripple · tap to splash
            </div>
          </div>
        </div>
      </div>

      {/* Row of 10 Mini Glass Indicators */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5" role="group" aria-label="10 daily water glasses">
        {Array.from({ length: goalGlasses }, (_, i) => {
          const filled = i < clampedWater;
          const isTop = filled && i === clampedWater - 1;
          const label = isTop
            ? `Undo glass ${i + 1} (${i} of ${goalGlasses})`
            : `Set water to ${i + 1} of ${goalGlasses} glasses`;
          const clipId = `${uid}-mini-glass-${i}`;
          return (
            <motion.button
              key={i}
              type="button"
              whileHover={{ y: -2, scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => onSetWater(isTop ? i : i + 1)}
              aria-label={label}
              aria-pressed={filled}
              title={label}
              className="w-[30px] h-[34px] bg-transparent border-0 p-0 cursor-pointer flex items-center justify-center focus-visible:outline-[#1E6091] rounded-[8px]"
            >
              <svg width={26} height={32} viewBox="0 0 26 32" aria-hidden="true">
                <defs>
                  <clipPath id={clipId}>
                    <path d="M4 5 H22 L20 26 Q19.5 29 16 29 H10 Q6.5 29 6 26 Z" />
                  </clipPath>
                  <linearGradient id={`${clipId}-g`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8FD4F6" />
                    <stop offset="100%" stopColor="#1E5F8F" />
                  </linearGradient>
                </defs>
                <path
                  d="M3 4 H23 L20.8 26.5 Q20.4 30 16 30 H10 Q5.6 30 5.2 26.5 Z"
                  fill="#FFFFFF"
                />
                {filled && (
                  <g clipPath={`url(#${clipId})`}>
                    <rect x={2} y={7} width={22} height={24} fill={`url(#${clipId}-g)`} />
                    <rect x={6} y={9} width={3} height={15} rx={1.5} fill="rgba(255,255,255,0.48)" />
                  </g>
                )}
                <path
                  d="M3 4 H23 L20.8 26.5 Q20.4 30 16 30 H10 Q5.6 30 5.2 26.5 Z"
                  fill="none"
                  stroke={filled ? '#1D5884' : '#C8D6E2'}
                  strokeWidth={filled ? 1.8 : 1.5}
                  strokeLinejoin="round"
                />
              </svg>
            </motion.button>
          );
        })}
      </div>

      {/* Quick Increment Action Pills (+250ML / +500ML / +750ML / UNDO) */}
      <div className="flex flex-wrap items-center gap-2">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          disabled={goalMet}
          onClick={() => adjustGlasses(1)}
          className="rounded-full bg-[#1E6091] hover:bg-[#164A72] disabled:opacity-45 text-white border-0 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors"
        >
          +250ml
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          disabled={goalMet}
          onClick={() => adjustGlasses(2)}
          className="rounded-full bg-[#102E4A] hover:bg-[#18436B] disabled:opacity-45 text-white border-0 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors"
        >
          +500ml
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          disabled={goalMet}
          onClick={() => adjustGlasses(3)}
          className="rounded-full bg-white hover:bg-[#EEF6FC] disabled:opacity-45 text-[#143754] border border-[#C6D8E7] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors"
        >
          +750ml
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          disabled={clampedWater === 0}
          onClick={() => adjustGlasses(-1)}
          className="rounded-full bg-white hover:bg-[#F8F1F5] disabled:opacity-40 text-[#5B3A4B] border border-[#E2D4DC] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors"
        >
          Undo
        </motion.button>
      </div>
    </motion.section>
  );
}
