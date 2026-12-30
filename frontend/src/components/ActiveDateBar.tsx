import { motion } from 'framer-motion';
import { addDays, formatPrettyDateIST, getLastNDaysIST } from '../utils/dateIST';
import { EXPO_EASE } from './motion/MotionPrimitives';

interface ActiveDateBarProps {
  activeDate: string;
  todayIST: string;
  onChangeDate: (dateStr: string) => void;
}

export function ActiveDateBar({ activeDate, todayIST, onChangeDate }: ActiveDateBarProps) {
  const isToday = activeDate === todayIST;
  const isYesterday = activeDate === addDays(todayIST, -1);
  const canGoNext = activeDate < todayIST;
  const last7 = getLastNDaysIST(7);

  const label = isToday
    ? 'Today'
    : isYesterday
      ? `Yesterday · ${formatPrettyDateIST(activeDate)}`
      : formatPrettyDateIST(activeDate);

  const formattedFull = (() => {
    const [y, m, d] = activeDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(dt);
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EXPO_EASE }}
      className="room-card glass-white rounded-[22px] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col gap-3"
      role="region"
      aria-label="Choose day to view or edit"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onChangeDate(addDays(activeDate, -1))}
            aria-label="Previous day"
            title="Previous day"
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-white/95 text-[#22151C] font-bold flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0"
          >
            ‹
          </button>

          <div className="min-w-0 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif-editorial text-[22px] sm:text-[24px] font-bold leading-[1.15] text-[#1D1519]">
                {formattedFull}
              </span>
              <span
                className="rounded-full px-2.5 py-[2px] text-[11.5px] font-bold border whitespace-nowrap"
                style={
                  isToday
                    ? {
                        backgroundColor: 'rgba(255, 255, 255, 0.72)',
                        borderColor: 'rgba(229, 180, 206, 0.85)',
                        color: '#6F2B50',
                      }
                    : {
                        backgroundColor: '#FBE6B4',
                        borderColor: '#E6C273',
                        color: '#5B3D0E',
                      }
                }
              >
                {isToday ? 'Today (IST)' : `Editing past day`}
              </span>
            </div>
            {!isToday && (
              <p className="m-0 mt-0.5 text-[12px] font-medium text-[#5B3D0E]">
                Any habits, Tonight tasks, water, DSA, or Guitar you tick now save to {label}.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (canGoNext) onChangeDate(addDays(activeDate, 1));
            }}
            disabled={!canGoNext}
            aria-label="Next day"
            title={canGoNext ? 'Next day' : 'Already on today'}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-white/95 text-[#22151C] font-bold flex items-center justify-center cursor-pointer transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            ›
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="active-date-picker">
            Pick a specific date
          </label>
          <input
            id="active-date-picker"
            type="date"
            value={activeDate}
            max={todayIST}
            onChange={(e) => {
              const v = e.target.value;
              if (v && v <= todayIST) onChangeDate(v);
            }}
            className="rounded-full bg-white/80 border border-white/95 px-3 py-1.5 text-[12.5px] font-semibold text-[#2B1F25] focus:outline-none focus:border-[#8A2B63] cursor-pointer"
          />

          {!isToday && (
            <button
              type="button"
              onClick={() => onChangeDate(todayIST)}
              className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-3.5 py-1.5 text-[12px] font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              Back to today
            </button>
          )}
        </div>
      </div>

      {/* Quick 7-day chips (great for late-night catch-up on Wednesday / yesterday) */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Last 7 days">
        {last7.map((d) => {
          const selected = d.dateStr === activeDate;
          const dayNum = Number(d.dateStr.slice(-2));
          return (
            <button
              key={d.dateStr}
              type="button"
              onClick={() => onChangeDate(d.dateStr)}
              aria-pressed={selected}
              className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors whitespace-nowrap"
              style={
                selected
                  ? {
                      backgroundColor: '#141414',
                      borderColor: '#141414',
                      color: '#FFFDF8',
                    }
                  : {
                      backgroundColor: 'rgba(255, 255, 255, 0.65)',
                      borderColor: 'rgba(255, 255, 255, 0.90)',
                      color: '#3B2933',
                    }
              }
            >
              {d.isToday ? `Today (${dayNum})` : `${d.label} ${dayNum}`}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
