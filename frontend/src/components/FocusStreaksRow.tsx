import { motion } from 'framer-motion';
import type { FocusStreakId, FocusStreakSummary } from '../hooks/useFocusStreaks';
import { formatPrettyDateIST, getTodayIST } from '../utils/dateIST';
import { EXPO_EASE } from './motion/MotionPrimitives';

interface FocusStreaksRowProps {
  activeDate?: string;
  dsa: FocusStreakSummary;
  guitar: FocusStreakSummary;
  onToggleToday: (id: FocusStreakId) => void;
  onToggleDate: (id: FocusStreakId, dateStr: string) => void;
}

function DsaIcon({ color }: { color: string }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m8 6-6 6 6 6" />
      <path d="m16 6 6 6-6 6" />
      <path d="m14 4-4 16" />
    </svg>
  );
}

function GuitarIcon({ color }: { color: string }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m19.5 4.5-6.2 6.2" />
      <path d="m20.5 3.5-2 2" />
      <path d="M12.6 10.6a4.2 4.2 0 0 0-5.4 1.6c-1.4 2.2-3.4 2.8-4.2 4.7-.8 2 .8 4.9 3.1 4.1 1.9-.8 2.5-2.8 4.7-4.2a4.2 4.2 0 0 0 1.8-6.2Z" />
      <circle cx={9.1} cy={14.9} r={1} fill={color} stroke="none" />
    </svg>
  );
}

interface SingleStreakCardProps {
  targetDate: string;
  isEditingPast: boolean;
  summary: FocusStreakSummary;
  title: string;
  subtitle: string;
  glassClass: string;
  accent: string;
  ink: string;
  muted: string;
  barBg: string;
  icon: 'dsa' | 'guitar';
  delay: number;
  onToggleDate: (id: FocusStreakId, dateStr: string) => void;
}

function SingleStreakCard({
  targetDate,
  isEditingPast,
  summary,
  title,
  subtitle,
  glassClass,
  accent,
  ink,
  muted,
  barBg,
  icon,
  delay,
  onToggleDate,
}: SingleStreakCardProps) {
  const unit = summary.currentStreak === 1 ? 'day' : 'days';
  const targetDayEntry = summary.weekDays.find((d) => d.dateStr === targetDate);
  const targetDone = targetDayEntry ? targetDayEntry.done : summary.doneToday;
  const targetLabel = isEditingPast ? formatPrettyDateIST(targetDate) : 'today';

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: EXPO_EASE }}
      className={`room-card ${glassClass} rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4`}
      aria-label={`${title} streak`}
    >
      {/* Top row: Icon + Title + Toggle Today */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-[13px] bg-white/75 border border-white/90 flex items-center justify-center shrink-0"
            style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)' }}
          >
            {icon === 'dsa' ? <DsaIcon color={accent} /> : <GuitarIcon color={accent} />}
          </span>
          <div className="min-w-0">
            <h3
              className="font-serif-editorial m-0 text-[24px] font-bold leading-[1.12] truncate"
              style={{ color: ink }}
            >
              {title}
            </h3>
            <p className="m-0 mt-0.5 text-[12.5px] font-medium truncate" style={{ color: muted }}>
              {subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleDate(summary.id, targetDate)}
          aria-pressed={targetDone}
          className="rounded-full px-3.5 py-2 text-[12px] font-bold tracking-[0.02em] border transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={
            targetDone
              ? {
                  backgroundColor: accent,
                  borderColor: accent,
                  color: '#FFFDF8',
                }
              : {
                  backgroundColor: 'rgba(255,255,255,0.78)',
                  borderColor: 'rgba(255,255,255,0.95)',
                  color: ink,
                }
          }
        >
          {targetDone ? `Done ${targetLabel} ✓` : `Mark ${targetLabel}`}
        </button>
      </div>

      {/* Prominent Streak Figure + Best */}
      <div className="relative z-10 flex items-baseline justify-between gap-3 flex-wrap">
        <div className="flex items-baseline gap-2">
          <span
            className="font-pixel text-[48px] sm:text-[54px] leading-none font-bold tabular-nums"
            style={{ color: ink }}
          >
            {summary.currentStreak}
          </span>
          <span className="text-[16px] font-semibold" style={{ color: muted }}>
            {unit} in a row
          </span>
        </div>

        <div className="text-right text-[12.5px] font-semibold tabular-nums" style={{ color: muted }}>
          Best {summary.bestStreak}d · {summary.totalDays} total
        </div>
      </div>

      {/* 7-day IST clickable strip */}
      <div className="relative z-10 grid grid-cols-7 gap-1.5" role="group" aria-label={`Last 7 days for ${title}`}>
        {summary.weekDays.map((day) => (
          <button
            key={day.dateStr}
            type="button"
            onClick={() => onToggleDate(summary.id, day.dateStr)}
            aria-pressed={day.done}
            aria-label={`${day.label} (${day.dateStr}): ${day.done ? 'done — select to undo' : 'select to log'}`}
            title={`${day.label} · ${day.dateStr}`}
            className="rounded-[12px] py-2 px-1 flex flex-col items-center gap-1 border cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-95"
            style={{
              backgroundColor: day.done ? accent : 'rgba(255, 255, 255, 0.56)',
              borderColor:
                day.dateStr === targetDate
                  ? ink
                  : day.done
                    ? accent
                    : 'rgba(255, 255, 255, 0.85)',
              color: day.done ? '#FFFDF8' : ink,
            }}
          >
            <span className="text-[11px] font-bold leading-none opacity-90">{day.label.slice(0, 2)}</span>
            <span
              className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold leading-none"
              style={{
                backgroundColor: day.done ? 'rgba(255,255,255,0.28)' : 'rgba(74,42,60,0.08)',
              }}
            >
              {day.done ? '✓' : day.isToday ? '•' : ''}
            </span>
          </button>
        ))}
      </div>

      {/* Next milestone progress bar */}
      <div className="relative z-10 space-y-1.5">
        <div className="flex items-center justify-between text-[12px] font-semibold" style={{ color: muted }}>
          <span>Next milestone: {summary.nextMilestone} days</span>
          <span className="tabular-nums">
            {summary.daysLeft === 0 ? 'Reached' : `${summary.daysLeft} left`}
          </span>
        </div>
        <div
          className="h-[7px] w-full rounded-full overflow-hidden border border-white/70"
          style={{ backgroundColor: barBg }}
        >
          <motion.div
            initial={false}
            animate={{ width: `${Math.max(summary.milestonePct, summary.currentStreak > 0 ? 6 : 0)}%` }}
            transition={{ duration: 0.5, ease: EXPO_EASE }}
            className="h-full rounded-full"
            style={{ backgroundColor: accent }}
          />
        </div>
      </div>
    </motion.section>
  );
}

export function FocusStreaksRow({
  activeDate,
  dsa,
  guitar,
  onToggleDate,
}: FocusStreaksRowProps) {
  const todayIST = getTodayIST();
  const targetDate = activeDate ?? todayIST;
  const isEditingPast = targetDate !== todayIST;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] w-full">
      <SingleStreakCard
        targetDate={targetDate}
        isEditingPast={isEditingPast}
        summary={dsa}
        title="DSA"
        subtitle="Data Structures & Algorithms"
        glassClass="glass-sky"
        accent="#2F629E"
        ink="#122640"
        muted="#2F4E73"
        barBg="rgba(255, 255, 255, 0.58)"
        icon="dsa"
        delay={0.08}
        onToggleDate={onToggleDate}
      />
      <SingleStreakCard
        targetDate={targetDate}
        isEditingPast={isEditingPast}
        summary={guitar}
        title="Guitar"
        subtitle="Daily practice"
        glassClass="glass-lavender"
        accent="#6B4CA8"
        ink="#261745"
        muted="#4A3478"
        barBg="rgba(255, 255, 255, 0.58)"
        icon="guitar"
        delay={0.14}
        onToggleDate={onToggleDate}
      />
    </div>
  );
}
