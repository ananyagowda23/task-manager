import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { getShortWeekdayLabel } from '../../utils/dateIST';

const CELEB_BITS = [
  { left: '10%', top: '76%', kind: 'petal', color: '#F5B8DA', dx: '12px', dur: '2.4s', delay: '0s' },
  { left: '28%', top: '82%', kind: 'star', color: '#F5D867', dx: '-8px', dur: '2.7s', delay: '0.35s' },
  { left: '52%', top: '80%', kind: 'petal', color: '#9BAE64', dx: '9px', dur: '2.5s', delay: '0.6s' },
  { left: '74%', top: '78%', kind: 'star', color: '#E07AB5', dx: '-10px', dur: '2.8s', delay: '0.2s' },
  { left: '88%', top: '74%', kind: 'petal', color: '#F5B8DA', dx: '-6px', dur: '2.3s', delay: '0.8s' },
] as const;

interface HealthOverviewProps {
  summary: {
    amSkin: { done: number; total: number; pct: number };
    pmSkin: { done: number; total: number; pct: number };
    skincareDone: number;
    skincareTotal: number;
    skincarePct: number;
    hygieneDone: number;
    hygieneTotal: number;
    hygienePct: number;
    haircareToday: number;
    done: number;
    total: number;
    remaining: number;
    pct: number;
  };
  streakInfo: {
    streak: number;
    req: number;
    todayQualifies: boolean;
    weekStrip: { dateStr: string; qualified: boolean; count: number; isToday: boolean }[];
    nextMilestone: number;
    daysLeft: number;
    milestonePct: number;
  };
}

export function HealthOverview({ summary, streakInfo }: HealthOverviewProps) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, summary.pct));
  const dashOffset = c * (1 - pct / 100);
  const tipAngleRad = ((pct / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = 44 + r * Math.cos(tipAngleRad);
  const tipY = 44 + r * Math.sin(tipAngleRad);
  const allDone = summary.total > 0 && pct === 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-[18px] font-soft">
      {/* A. Bold Animated Daily Progress Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden room-card rounded-[24px] border-[1.8px] border-[#E7B1CE] p-5 flex flex-col justify-between gap-3.5"
        style={{
          background: 'linear-gradient(155deg, #FFFDFB 0%, #FCEBF4 62%, #F9DFEE 100%)',
          boxShadow: '0 6px 20px rgba(190, 98, 146, 0.14)',
        }}
        aria-label="Daily self-care progress"
      >
        {/* Tasteful miniature celebration when all routines are complete */}
        {allDone && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
            {CELEB_BITS.map((b, idx) => (
              <span
                key={idx}
                className="health-celeb-bit absolute"
                style={
                  {
                    left: b.left,
                    top: b.top,
                    '--cp-dx': b.dx,
                    '--cp-dur': b.dur,
                    '--cp-delay': b.delay,
                  } as CSSProperties
                }
              >
                {b.kind === 'petal' ? (
                  <svg width={12} height={12} viewBox="0 0 12 12">
                    <path d="M6 1c3 1 5 3.5 4.5 7C7.5 9.5 4 9 2 6 1.5 3.5 3.5 1.5 6 1z" fill={b.color} opacity={0.85} />
                  </svg>
                ) : (
                  <svg width={11} height={11} viewBox="0 0 12 12">
                    <path d="M6 .5l1.3 3.7L11 5.5 7.3 6.8 6 10.5 4.7 6.8 1 5.5l3.7-1.3L6 .5z" fill={b.color} />
                  </svg>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Decorative floating corner sparkles */}
        <svg
          aria-hidden="true"
          width={56}
          height={42}
          viewBox="0 0 56 42"
          className="pointer-events-none absolute top-1.5 right-2 opacity-75"
        >
          <path
            d="M38 6l1.5 4.2L44 12l-4.5 1.5L38 18l-1.5-4.5L32 12l4.5-1.8L38 6z"
            fill="#F5D867"
            className="roadmap-sparkle"
          />
          <circle cx={18} cy={14} r={2.2} fill="#E07AB5" opacity={0.55} />
          <circle cx={48} cy={26} r={2} fill="#9BAE64" opacity={0.7} />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div>
              <h2 className="font-serif-editorial m-0 text-[28px] font-bold leading-none text-[#2B1522]">
                Daily progress
              </h2>
              <p className="m-0 mt-1 text-[13.5px] font-semibold text-[#7A355B]">
                {allDone
                  ? 'Every ritual complete!'
                  : pct >= 50
                    ? 'Glowing steadily!'
                    : 'Soft steps forward'}
              </p>
            </div>

            {/* Bold readable stat chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-[99px] bg-[#FFFFFF] border border-[#E6B8D1] px-2.5 py-[3px] text-[13px] font-bold text-[#2D1724] tabular-nums shadow-xs">
                {summary.done} done
              </span>
              <span className="rounded-[99px] bg-[#FFF5FA] border border-[#E8C5D9] px-2.5 py-[3px] text-[13px] font-semibold text-[#763759] tabular-nums">
                {summary.remaining} left
              </span>
            </div>
          </div>

          {/* Bold 88px luminous animated circular ring */}
          <div className="relative w-[88px] h-[88px] shrink-0 flex items-center justify-center">
            {pct > 0 && (
              <span
                aria-hidden="true"
                className="health-ring-glow pointer-events-none absolute inset-[4px] rounded-full"
                style={{
                  background: allDone
                    ? 'radial-gradient(circle, rgba(155,174,100,0.45) 0%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(224,122,181,0.42) 0%, transparent 72%)',
                }}
              />
            )}

            <svg width={88} height={88} viewBox="0 0 88 88" aria-hidden="true" className="relative z-10">
              <defs>
                <linearGradient id="health-prog-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={allDone ? '#8CB153' : '#F29CC8'} />
                  <stop offset="55%" stopColor={allDone ? '#A6C46D' : '#D95E9A'} />
                  <stop offset="100%" stopColor={allDone ? '#6F943E' : '#9E346E'} />
                </linearGradient>
              </defs>
              <circle cx={44} cy={44} r={r} fill="rgba(255,255,255,0.88)" stroke="#F0D4E4" strokeWidth={9} />
              <circle
                cx={44}
                cy={44}
                r={r}
                fill="none"
                stroke="url(#health-prog-ring)"
                strokeWidth={9}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 44 44)"
                style={{ transition: 'stroke-dashoffset 0.65s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
              {pct > 2 && pct < 100 && (
                <circle
                  cx={tipX}
                  cy={tipY}
                  r={5.2}
                  fill="#FFFFFF"
                  stroke="#B83E7D"
                  strokeWidth={2.2}
                  style={{ transition: 'cx 0.65s cubic-bezier(0.22,1,0.36,1), cy 0.65s cubic-bezier(0.22,1,0.36,1)' }}
                />
              )}
            </svg>

            <motion.span
              key={pct}
              initial={{ scale: 0.85, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              className="absolute inset-0 z-20 flex items-center justify-center font-pixel text-[21px] font-bold text-[#2B1522] tabular-nums"
            >
              {allDone ? '★' : `${pct}%`}
            </motion.span>
          </div>
        </div>

        {/* Bold animated candy-stripe & sheen full-pill progress bar */}
        <div className="relative z-10 space-y-1.5">
          <div
            className="relative h-[20px] rounded-[99px] bg-[#FFFFFF] border-[1.6px] border-[#E4B4CE] overflow-hidden"
            style={{ boxShadow: 'inset 0 2px 4px rgba(138, 43, 99, 0.08)' }}
          >
            {/* Subtle quarter milestone guide ticks */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex justify-evenly items-center z-0">
              <span className="w-[1.5px] h-[10px] rounded-full bg-[#EBCFE0]" />
              <span className="w-[1.5px] h-[10px] rounded-full bg-[#EBCFE0]" />
              <span className="w-[1.5px] h-[10px] rounded-full bg-[#EBCFE0]" />
            </div>

            <motion.div
              className="relative z-10 h-full rounded-[99px] overflow-hidden flex items-center justify-end pr-1"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: allDone
                  ? 'linear-gradient(90deg, #86A94F 0%, #9BAE64 55%, #6F913E 100%)'
                  : 'linear-gradient(90deg, #F5A8D0 0%, #DC6AA2 55%, #9BAE64 100%)',
                boxShadow: pct > 0 ? '0 0 12px rgba(217, 94, 154, 0.32)' : undefined,
              }}
            >
              {pct > 0 && (
                <>
                  <span aria-hidden="true" className="health-progress-stripes absolute inset-0 pointer-events-none" />
                  <span aria-hidden="true" className="health-progress-shine absolute inset-y-0 w-[38%] pointer-events-none" />
                  <span
                    aria-hidden="true"
                    className="relative z-10 w-[8px] h-[8px] rounded-full bg-white shadow-sm shrink-0"
                  />
                </>
              )}
            </motion.div>
          </div>

          <div className="flex items-center justify-between text-[12.5px] font-bold text-[#6E3454]">
            <span>{pct === 0 ? 'Ready when you are' : `${summary.done} of ${summary.total} rituals`}</span>
            <span className="font-pixel text-[14px] text-[#8A2B63] tabular-nums">{pct}%</span>
          </div>
        </div>
      </motion.section>

      {/* B. Bold Luminous Self-Care Streak Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden room-card rounded-[24px] border-[1.8px] border-[#E8C089] p-5 flex flex-col justify-between gap-3"
        style={{
          background: 'linear-gradient(155deg, #FFFDF7 0%, #FCEFD8 56%, #F8DFBA 100%)',
          boxShadow: '0 6px 20px rgba(186, 128, 48, 0.14)',
        }}
        aria-label="Self-care streak"
      >
        {/* Twinkling warm sparkles */}
        <svg
          aria-hidden="true"
          width={56}
          height={44}
          viewBox="0 0 56 44"
          className="pointer-events-none absolute top-1.5 right-2 opacity-75"
        >
          <path
            d="M36 6l1.5 4.2L42 12l-4.5 1.5L36 18l-1.5-4.5L30 12l4.5-1.8L36 6z"
            fill="#F5B8DA"
            className="roadmap-sparkle"
          />
          <circle cx={48} cy={28} r={2} fill="#E4964C" opacity={0.65} />
          <circle cx={18} cy={14} r={1.8} fill="#FFFFFF" />
        </svg>

        {/* Top header + pill */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <h2 className="font-serif-editorial m-0 text-[28px] font-bold leading-none text-[#3D2617]">
            Self-care streak
          </h2>
          <span className="rounded-[99px] bg-[#FFFFFF] border border-[#E6BF8D] px-2.5 py-[2px] text-[12px] font-bold text-[#6E441E] whitespace-nowrap shadow-xs">
            {streakInfo.req}+ / day
          </span>
        </div>

        {/* Hero glowing flame medallion + bold streak number */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="relative w-[64px] h-[64px] shrink-0 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="health-ring-glow pointer-events-none absolute inset-0 rounded-[20px]"
              style={{
                background: streakInfo.todayQualifies
                  ? 'radial-gradient(circle, rgba(242,140,185,0.52) 0%, rgba(245,216,103,0.35) 55%, transparent 80%)'
                  : 'radial-gradient(circle, rgba(245,216,103,0.42) 0%, transparent 78%)',
              }}
            />
            <motion.div
              key={streakInfo.todayQualifies ? 'flame-lit' : 'flame-warm'}
              animate={streakInfo.todayQualifies ? { scale: [1, 1.09, 1] } : { scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[56px] h-[56px] rounded-[18px] bg-[#FFFDF8] border-[1.8px] border-[#E6BC82] flex items-center justify-center"
              style={{
                boxShadow: streakInfo.todayQualifies
                  ? '0 0 0 4px rgba(245, 184, 218, 0.42), 0 6px 14px rgba(186, 128, 48, 0.16)'
                  : '0 4px 12px rgba(186, 128, 48, 0.12)',
              }}
            >
              <svg width={34} height={34} viewBox="0 0 28 28" className="flame-sway" aria-hidden="true">
                <defs>
                  <linearGradient id="health-streak-flame" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor={streakInfo.todayQualifies ? '#D95E9A' : '#E79D45'} />
                    <stop offset="55%" stopColor={streakInfo.todayQualifies ? '#F294BF' : '#F4C158'} />
                    <stop offset="100%" stopColor="#FFE88A" />
                  </linearGradient>
                </defs>
                <path
                  d="M14 2.5c1 5-4 7-4 11.8a4.9 4.9 0 0 0 9.8 0c0-2.4-1.2-4-1.2-4 2.5 2.1 4.4 4.9 4.4 8.2A9 9 0 0 1 5 18.5c0-5.2 4.3-9 5.6-12.3.2 2.2 1 3.6 1.8 4.1C13 8.6 13.6 5.6 14 2.5z"
                  fill="url(#health-streak-flame)"
                  stroke="#4A2E22"
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                />
                <path
                  d="M14 13.4c1.3 2 2.9 3.3 2.9 5.4a2.9 2.9 0 0 1-5.8 0c0-2.1 1.6-3.4 2.9-5.4z"
                  fill="#FFF9DA"
                />
              </svg>
            </motion.div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 leading-none">
              <motion.span
                key={streakInfo.streak}
                initial={{ scale: 0.78, y: 6, opacity: 0.6 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                className="font-pixel text-[46px] font-bold leading-[0.9] text-[#2B180E] tabular-nums"
              >
                {streakInfo.streak}
              </motion.span>
              <span className="text-[16px] font-bold text-[#5C3A21]">
                {streakInfo.streak === 1 ? 'day in a row' : 'days in a row'}
              </span>
            </div>
            <p className="m-0 mt-1 text-[13px] font-semibold text-[#8A4A27]">
              {streakInfo.todayQualifies
                ? 'Today’s glow is locked in!'
                : streakInfo.streak > 0
                  ? 'Keep the little flame glowing.'
                  : 'Complete a few rituals to start!'}
            </p>
          </div>
        </div>

        {/* Weekly consistency strip inside crisp cream capsule */}
        <div className="relative z-10 rounded-[16px] bg-[#FFFDF8]/90 border border-[#EBD1AE] px-2.5 py-2">
          <div className="grid grid-cols-7 gap-1">
            {streakInfo.weekStrip.map((d) => (
              <div key={d.dateStr} className="flex flex-col items-center gap-1">
                <motion.span
                  whileHover={{ y: -2, scale: 1.08 }}
                  title={`${d.dateStr}: ${d.count} completed`}
                  className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[13px] font-bold transition-shadow"
                  style={{
                    backgroundColor: d.qualified
                      ? d.isToday
                        ? '#F29CC8'
                        : '#F5D867'
                      : '#FFF8ED',
                    border: d.isToday
                      ? d.qualified
                        ? '2px solid #8A2B63'
                        : '2px dashed #B54D7E'
                      : d.qualified
                        ? '1.6px solid #4A3224'
                        : '1.5px solid #E2C6A1',
                    boxShadow: d.isToday && d.qualified ? '0 0 0 3px rgba(242,156,200,0.45)' : undefined,
                    color: '#2B180E',
                  }}
                >
                  {d.qualified ? (d.isToday ? '★' : '✓') : ''}
                </motion.span>
                <span
                  className="text-[12px] leading-none"
                  style={{
                    color: d.isToday ? '#8A2B63' : '#5E402C',
                    fontWeight: d.isToday ? 800 : 600,
                  }}
                >
                  {d.isToday ? 'Today' : getShortWeekdayLabel(d.dateStr).slice(0, 1)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bold animated milestone bar with moving stripes & sheen */}
        <div className="relative z-10 space-y-1">
          <div className="flex items-center justify-between text-[12.5px] font-bold text-[#5C3A21]">
            <span>Next milestone: {streakInfo.nextMilestone}d</span>
            <span className="font-pixel text-[14px] text-[#8A2B63] tabular-nums">
              {streakInfo.daysLeft === 0 ? 'Reached!' : `${streakInfo.daysLeft}d left`}
            </span>
          </div>
          <div
            className="relative h-[14px] rounded-[99px] bg-[#FFFFFF] border-[1.5px] border-[#E6C18E] overflow-hidden"
            style={{ boxShadow: 'inset 0 1px 3px rgba(138, 86, 30, 0.1)' }}
          >
            <motion.div
              className="relative h-full rounded-[99px] overflow-hidden"
              initial={false}
              animate={{ width: `${streakInfo.milestonePct}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: 'linear-gradient(90deg, #F5A8D0 0%, #EE9C5E 55%, #F5D867 100%)',
              }}
            >
              {streakInfo.milestonePct > 0 && (
                <>
                  <span aria-hidden="true" className="health-progress-stripes absolute inset-0 pointer-events-none" />
                  <span aria-hidden="true" className="health-progress-shine absolute inset-y-0 w-[38%] pointer-events-none" />
                </>
              )}
            </motion.div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
