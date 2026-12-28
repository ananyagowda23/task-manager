import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface WeeklyChartPoint {
  dateStr: string;
  label: string;
  count: number;
  x: number;
  y: number;
  isToday: boolean;
}

interface WeeklyLineChartProps {
  series: WeeklyChartPoint[];
  todayTotal: number;
}

const VIEW_W = 420;
const VIEW_H = 160;
const BASE_Y = 120;
const TOP_Y = 16;

/**
 * Converts sorted points into a smooth, gently curved cubic Bézier SVG path
 * clamped inside [TOP_Y, BASE_Y] so curves never overshoot the baseline or ceiling.
 */
function buildSmoothPath(points: WeeklyChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clampY = (y: number) => Math.max(TOP_Y, Math.min(BASE_Y, y));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const tension = 0.22;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = clampY(p1.y + (p2.y - p0.y) * tension);
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = clampY(p2.y - (p3.y - p1.y) * tension);

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

export function WeeklyLineChart({ series, todayTotal }: WeeklyLineChartProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const todayPoint = series[series.length - 1];
  const todayCount = todayPoint?.count ?? 0;
  const todayPct = todayTotal > 0 ? Math.min(100, Math.round((todayCount / todayTotal) * 100)) : 0;

  const linePath = useMemo(() => buildSmoothPath(series), [series]);
  const areaPath = useMemo(() => {
    if (series.length === 0) return '';
    const first = series[0];
    const last = series[series.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${BASE_Y} L ${first.x.toFixed(1)} ${BASE_Y} Z`;
  }, [linePath, series]);

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : null;
  const activePct =
    activePoint && todayTotal > 0
      ? Math.min(100, Math.round((activePoint.count / todayTotal) * 100))
      : 0;

  const chartLabel = `Little things done: ${series.map((d) => `${d.label} ${d.count}`).join(', ')}`;
  const gridYs = [TOP_Y, 51, 85, BASE_Y];

  return (
    <motion.section
      className="room-chart-card room-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-[10px]">
        <h2 className="m-0 text-[17px] font-semibold text-[#141414]">
          My week: little things done each day
        </h2>
        <span className="font-hand text-[18px] text-[#A24F77] leading-none">
          today: {todayCount}/{todayTotal} · {todayPct}%
        </span>
      </div>

      <div className="relative w-full">
        {/* Crisp HTML tooltip styled like a pastel journal tag */}
        <AnimatePresence>
          {activePoint && (
            <motion.div
              key={activePoint.dateStr}
              initial={{ opacity: 0, y: 4, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 2, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              role="tooltip"
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-[12px] bg-[#FFFDF9] border border-[#E5B8CE] px-2.5 py-1.5 text-center whitespace-nowrap"
              style={{
                left: `clamp(58px, ${(activePoint.x / VIEW_W) * 100}%, calc(100% - 58px))`,
                top: `max(4px, ${(activePoint.y / VIEW_H) * 100 - 8}%)`,
                boxShadow: '0 6px 16px rgba(138, 43, 99, 0.1)',
              }}
            >
              <div className="text-[11px] font-medium text-[#75626B] leading-[1.2]">
                {activePoint.label} · {activePoint.dateStr.slice(5)}
              </div>
              <div className="font-pixel text-[14px] text-[#141414] leading-[1.25] mt-[1px]">
                {activePct}%{' '}
                <span className="font-sans text-[11px] font-normal text-[#75626B]">
                  ({activePoint.count}/{todayTotal})
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={chartLabel}
          className="block w-full h-auto overflow-visible"
        >
          <defs>
            <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E589B3" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#F5B8DA" stopOpacity="0.11" />
              <stop offset="100%" stopColor="#F5B8DA" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${uid}-stroke`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E69CBE" />
              <stop offset="100%" stopColor="#D86C9E" />
            </linearGradient>
          </defs>

          {/* Subtle editorial horizontal guide lines */}
          <g>
            {gridYs.map((y, idx) => (
              <line
                key={y}
                x1={18}
                x2={402}
                y1={y}
                y2={y}
                stroke={idx === gridYs.length - 1 ? '#EADCE2' : '#F2EAE5'}
                strokeWidth={1}
                strokeDasharray={idx === gridYs.length - 1 ? undefined : '3 4'}
              />
            ))}
          </g>

          {/* Subtle vertical hover hairline */}
          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={TOP_Y}
              y2={BASE_Y}
              stroke="#E7BCD0"
              strokeWidth={1}
              strokeDasharray="3 3"
              pointerEvents="none"
            />
          )}

          {/* Soft rose gradient area fill */}
          {areaPath && (
            <motion.path
              fill={`url(#${uid}-area)`}
              initial={{ d: areaPath, opacity: 0 }}
              animate={{ d: areaPath, opacity: 1 }}
              transition={{
                d: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.75, delay: 0.25, ease: 'easeOut' },
              }}
            />
          )}

          {/* Smooth rose-pink curve */}
          {linePath && (
            <motion.path
              fill="none"
              stroke={`url(#${uid}-stroke)`}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ d: linePath, pathLength: 0, opacity: 0.6 }}
              animate={{ d: linePath, pathLength: 1, opacity: 1 }}
              transition={{
                d: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                pathLength: { duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.35 },
              }}
            />
          )}

          {/* Data points */}
          {series.map((d, idx) => {
            const isActive = hoveredIdx === idx;
            const dotR = d.isToday ? (isActive ? 7 : 5.6) : isActive ? 5.6 : 4.2;

            return (
              <g
                key={d.dateStr}
                tabIndex={0}
                role="button"
                aria-label={`${d.label} (${d.dateStr}): ${d.count} of ${todayTotal} (${todayTotal > 0 ? Math.round((d.count / todayTotal) * 100) : 0}%)`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className="cursor-pointer focus:outline-none"
              >
                {/* Generous invisible hit area for effortless hovering */}
                <circle cx={d.x} cy={d.y} r={16} fill="transparent" />

                {/* Soft expanding halo on today's point */}
                {d.isToday && (
                  <motion.circle
                    key={`halo-${d.count}`}
                    cx={d.x}
                    animate={{ cy: d.y, r: [6.5, 15], opacity: [0.48, 0] }}
                    transition={{ duration: 0.75, ease: 'easeOut' }}
                    fill="#F5B8DA"
                    pointerEvents="none"
                  />
                )}

                {/* Constant subtle outer glow ring for Today */}
                {d.isToday && (
                  <motion.circle
                    cx={d.x}
                    animate={{ cy: d.y }}
                    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                    r={isActive ? 11 : 9}
                    fill="#F5B8DA"
                    opacity={0.45}
                    pointerEvents="none"
                  />
                )}

                <motion.circle
                  cx={d.x}
                  initial={{ cy: d.y, r: 0 }}
                  animate={{ cy: d.y, r: dotR }}
                  transition={{
                    cy: { type: 'spring', stiffness: 280, damping: 24 },
                    r: { type: 'spring', stiffness: 420, damping: 24, delay: isActive ? 0 : 0.16 + idx * 0.05 },
                  }}
                  fill={d.isToday ? '#8A2B63' : '#FFFFFF'}
                  stroke={d.isToday ? '#FFFFFF' : isActive ? '#8A2B63' : '#DE7EAA'}
                  strokeWidth={d.isToday ? 2.4 : 2.1}
                />
              </g>
            );
          })}

          {/* Weekday labels with gentle highlight capsule for Today */}
          <g textAnchor="middle">
            {series.map((d, idx) => {
              const isActive = hoveredIdx === idx;
              return (
                <g key={`lbl-${d.dateStr}`}>
                  {d.isToday && (
                    <rect
                      x={d.x - 24}
                      y={131}
                      width={48}
                      height={20}
                      rx={10}
                      fill="#FCE3F0"
                    />
                  )}
                  <text
                    x={d.x}
                    y={145}
                    fontSize={d.isToday ? 12 : 12}
                    fontWeight={d.isToday || isActive ? 600 : 400}
                    fill={d.isToday ? '#8A2B63' : isActive ? '#141414' : '#73656B'}
                    style={{ transition: 'fill 0.15s ease' }}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </motion.section>
  );
}
