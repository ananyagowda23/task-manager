import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { WeeklyChartPoint } from './WeeklyLineChart';

const MILESTONES = [3, 7, 14, 30, 100] as const;

const MESSAGES = [
  'Look at you showing up every day!',
  'Little steps, lovely progress.',
  'Mochi is proud of you!',
  "One day at a time, you're doing amazing.",
] as const;

interface StreakCardProps {
  streak: number;
  todayQualifies: boolean;
  thresholdForToday: number;
  todayCompleted: number;
  todayTotal: number;
  completionPct: number;
  weekHours: string;
  weekThings: number;
  series: WeeklyChartPoint[];
}

export function StreakCard({
  streak,
  todayQualifies,
  thresholdForToday,
  todayCompleted,
  todayTotal,
  completionPct,
  weekHours,
  weekThings,
  series,
}: StreakCardProps) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 18000);
    return () => window.clearInterval(id);
  }, []);

  const isMilestone = MILESTONES.some((m) => m === streak);
  const nextMilestone = MILESTONES.find((m) => m > streak) ?? 100;
  const prevMilestone = [...MILESTONES].reverse().find((m) => m <= streak) ?? 0;
  const daysLeft = Math.max(0, nextMilestone - streak);
  const milestonePct =
    nextMilestone === prevMilestone
      ? 100
      : Math.min(100, Math.round(((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100));
  const remaining = Math.max(0, todayTotal - todayCompleted);

  return (
    <motion.section
      className="room-streak-card room-card overflow-hidden"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Delicate corner sparkles */}
      <svg
        aria-hidden="true"
        width={52}
        height={52}
        viewBox="0 0 48 48"
        className="pointer-events-none absolute top-1.5 right-2 opacity-70"
      >
        <path
          d="M32 6l1.9 5.6L39.5 13.5l-5.6 1.9L32 21l-1.9-5.6-5.6-1.9 5.6-1.9L32 6z"
          fill="#F5B8DA"
        />
        <path
          d="M15 24l1.1 3.3 3.3 1.1-3.3 1.1-1.1 3.3-1.1-3.3-3.3-1.1 3.3-1.1L15 24z"
          fill="#F5D867"
        />
        <circle cx={40} cy={27} r={2.2} fill="#B6CBEA" />
      </svg>

      {/* A. Streak Header */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 text-[16px] sm:text-[17px] font-semibold text-[#4A3528]">
            Daily Streak
          </h2>
          <span
            className="inline-flex items-center gap-1 rounded-[99px] px-2.5 py-[3px] text-[13px] font-medium whitespace-nowrap"
            style={{
              backgroundColor: isMilestone ? '#F5B8DA' : '#FFFDF8',
              color: '#141414',
              border: '1px solid #E5C7A6',
            }}
          >
            {isMilestone ? `★ ${streak}d badge!` : `${weekHours}h study`}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          {/* Glowing layered flame charm */}
          <motion.div
            key={todayQualifies ? 'lit' : 'warm'}
            animate={todayQualifies ? { scale: [1, 1.1, 1] } : { scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="w-[54px] h-[54px] rounded-[18px] bg-[#FFFDF8] border border-[#E5C7A6] flex items-center justify-center shrink-0"
            style={{
              boxShadow: todayQualifies
                ? '0 0 0 4px rgba(245, 184, 218, 0.48)'
                : '0 2px 8px rgba(176, 128, 76, 0.1)',
            }}
            aria-hidden="true"
          >
            <svg
              width={32}
              height={32}
              viewBox="0 0 28 28"
              className={todayQualifies ? 'flame-sway' : undefined}
            >
              <path
                d="M14 3c.8 4.8-3.8 6.8-3.8 11.4a4.8 4.8 0 0 0 9.6 0c0-2.4-1.2-4-1.2-4 2.4 2 4.2 4.8 4.2 8A8.8 8.8 0 0 1 5.2 18c0-5 4.2-8.8 5.4-12 .2 2.2 1 3.5 1.8 4C13 8.4 13.6 5.6 14 3z"
                fill={todayQualifies ? '#F08DBB' : '#F5D867'}
                stroke="#4A3B3F"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
              <path
                d="M14 13.2c1.2 2 2.8 3.2 2.8 5.2a2.8 2.8 0 0 1-5.6 0c0-2 1.6-3.2 2.8-5.2z"
                fill="#FFF8D6"
              />
            </svg>
          </motion.div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-none overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.span
                  key={streak}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className="font-pixel text-[52px] sm:text-[60px] font-medium leading-[0.95] text-[#141414]"
                >
                  {streak}
                </motion.span>
              </AnimatePresence>
              <span className="text-[18px] sm:text-[19px] font-semibold text-[#3F2E24] leading-tight">
                {streak === 1 ? 'day in a row' : 'days in a row'}
              </span>
            </div>

            <div className="min-h-[24px] mt-1.5 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={msgIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.25 }}
                  className="m-0 font-hand text-[17px] sm:text-[18px] leading-[1.2] text-[#8A2B63]"
                >
                  {MESSAGES[msgIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* B. Weekly Consistency Calendar */}
      <div className="relative z-10 rounded-[16px] bg-[#FFFDF8] border border-[#EBD8BF] px-2.5 py-2.5">
        <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#4A3528]">
            <svg width={15} height={15} viewBox="0 0 16 16" aria-hidden="true">
              <rect x={2} y={3} width={12} height={11} rx={2.5} fill="#FCE3F0" stroke="#4A3B3F" strokeWidth={1.3} />
              <line x1={2} y1={6.5} x2={14} y2={6.5} stroke="#4A3B3F" strokeWidth={1.2} />
              <line x1={5.5} y1={1.5} x2={5.5} y2={4} stroke="#4A3B3F" strokeWidth={1.3} strokeLinecap="round" />
              <line x1={10.5} y1={1.5} x2={10.5} y2={4} stroke="#4A3B3F" strokeWidth={1.3} strokeLinecap="round" />
            </svg>
            This week
          </span>
          <span className="text-[13px] font-medium text-[#5C4436] tabular-nums">
            {weekThings} done
          </span>
        </div>

        <div
          className="grid grid-cols-[repeat(6,minmax(0,1fr))_auto] gap-1 items-start"
          aria-label="Past 7 days consistency calendar"
        >
          {series.map((d) => {
            const minNeeded = thresholdForToday > 0 ? Math.min(4, thresholdForToday) : 4;
            const qualified = d.count >= minNeeded;
            return (
              <div key={d.dateStr} className="flex flex-col items-center gap-1 min-w-0">
                <motion.div
                  initial={false}
                  animate={qualified && d.isToday ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  title={`${d.label} (${d.dateStr}): ${d.count} habits`}
                  className="w-full max-w-[28px] min-w-[24px] aspect-square rounded-full flex items-center justify-center text-[13px] font-semibold"
                  style={{
                    backgroundColor: qualified
                      ? d.isToday
                        ? '#F5B8DA'
                        : '#F5D867'
                      : '#FBF5E6',
                    border: d.isToday
                      ? qualified
                        ? '2px solid #8A2B63'
                        : '2px dashed #8A2B63'
                      : qualified
                        ? '1.5px solid #4A3B3F'
                        : '1.5px solid #DECBB2',
                    boxShadow:
                      qualified && d.isToday ? '0 0 0 3px rgba(245, 184, 218, 0.45)' : undefined,
                    color: '#141414',
                  }}
                >
                  {qualified ? (d.isToday ? '★' : '✓') : ''}
                </motion.div>
                <span
                  className="text-[13px] leading-none whitespace-nowrap"
                  style={{
                    color: d.isToday ? '#8A2B63' : '#4D382B',
                    fontWeight: d.isToday ? 700 : 500,
                  }}
                >
                  {d.isToday ? 'Today' : d.label.slice(0, 1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* C. Next Milestone */}
      <div className="relative z-10 rounded-[16px] bg-[#FCE8F2] border border-[#EBC4D8] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1.5 text-[15px] sm:text-[16px] font-semibold text-[#4E1F38]">
            <svg width={16} height={16} viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 2.5l2.6 5.6 6.2.8-4.5 4.3 1.1 6.1L12 16.4 6.6 19.3l1.1-6.1-4.5-4.3 6.2-.8L12 2.5z"
                fill="#F5D867"
                stroke="#4A3B3F"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </svg>
            Next milestone: {nextMilestone}d
          </span>
          <span className="font-pixel text-[15px] sm:text-[16px] font-medium text-[#8A2B63] whitespace-nowrap">
            {daysLeft === 0 ? 'Reached!' : `${daysLeft}d left`}
          </span>
        </div>
        <div className="h-[8px] rounded-[99px] bg-[#FFFDF8] overflow-hidden border border-[#E4B4CB]">
          <motion.div
            className="h-full bg-[#DF7AA9]"
            initial={{ width: 0 }}
            animate={{ width: `${milestonePct}%` }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      {/* D. Daily Progress Summary */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[14px] sm:text-[15px]">
        <div className="flex items-center gap-1.5">
          <span className="rounded-[99px] bg-[#FFFDF8] border border-[#E5C7A6] px-3 py-1 font-semibold text-[#141414] tabular-nums">
            {todayCompleted} done
          </span>
          <span className="rounded-[99px] bg-[#FFFDF8] border border-[#E5C7A6] px-3 py-1 font-medium text-[#4D382B] tabular-nums">
            {remaining} left
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="font-pixel text-[15px] sm:text-[16px] font-medium px-2.5 py-1 rounded-[99px]"
            style={{
              backgroundColor: todayQualifies ? '#9BAE64' : '#F5D867',
              color: '#141414',
            }}
          >
            {completionPct}%
          </span>
          <span
            title="Mochi is cheering for you!"
            aria-hidden="true"
            className="text-[15px] text-[#8A2B63]"
          >
            ♥
          </span>
        </div>
      </div>
    </motion.section>
  );
}
