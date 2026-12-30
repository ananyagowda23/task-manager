import { useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Habit, HabitCompletion } from '../types/routines';
import {
  formatPrettyDateIST,
  formatRepeatLabel,
  getTodayIST,
  getWeekdayForDate,
  isScheduledOnDay,
} from '../utils/dateIST';
import { CuteSticker } from './CuteSticker';
import { CATEGORY_PALETTES, HabitIconBadge } from './HabitIconBadge';

type FilterView = 'all' | 'pending' | 'done' | 'manage';

const SPARK_OFFSETS = [
  { sx: '-14px', sy: '-12px', color: '#F5B8DA', size: 7 },
  { sx: '14px', sy: '-11px', color: '#F5D867', size: 6 },
  { sx: '-15px', sy: '8px', color: '#9BAE64', size: 5 },
  { sx: '15px', sy: '9px', color: '#B6CBEA', size: 6 },
  { sx: '0px', sy: '-17px', color: '#E07AB5', size: 6 },
] as const;

interface DailyChecklistCardProps {
  activeDate?: string;
  allHabits: Habit[];
  todayCompletedIds: Set<string>;
  completionPct: number;
  todayCompleted: number;
  todayTotal: number;
  availableHistoryDates: string[];
  getHistoryForDate: (dateStr: string) => HabitCompletion[];
  onToggleHabit: (id: string, dateStr: string) => void;
  onAddClick: () => void;
  onEditClick: (habit: Habit) => void;
  onToggleActive: (id: string) => void;
  onReorder: (fromId: string, toId: string) => void;
  onStickerClick: (message: string) => void;
}

function getProgressMessage(pct: number, total: number): string {
  if (total === 0) return 'No habits yet. Select + to add one.';
  if (pct === 0) return '0 completed so far today.';
  if (pct < 50) return 'Good start — keep ticking items off.';
  if (pct < 100) return 'More than halfway done.';
  return 'All habits completed today.';
}

export function DailyChecklistCard({
  activeDate,
  allHabits,
  todayCompletedIds,
  completionPct,
  todayCompleted,
  todayTotal,
  availableHistoryDates,
  getHistoryForDate,
  onToggleHabit,
  onAddClick,
  onEditClick,
  onToggleActive,
  onReorder,
  onStickerClick,
}: DailyChecklistCardProps) {
  const [filter, setFilter] = useState<FilterView>('all');
  const [showHistory, setShowHistory] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIST());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [sparkMap, setSparkMap] = useState<Record<string, number>>({});

  const today = getTodayIST();
  const targetDate = activeDate ?? today;
  const isEditingPast = targetDate !== today;
  const todayWd = getWeekdayForDate(targetDate);
  const allDone = todayTotal > 0 && todayCompleted === todayTotal;
  const ringRadius = 14;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, completionPct)) / 100);

  const visibleHabits = useMemo(() => {
    if (filter === 'manage') return allHabits;
    const scheduled = allHabits.filter(
      (h) => h.isActive && isScheduledOnDay(h.repeatDays, todayWd),
    );
    if (filter === 'pending') return scheduled.filter((h) => !todayCompletedIds.has(h.id));
    if (filter === 'done') return scheduled.filter((h) => todayCompletedIds.has(h.id));
    return scheduled;
  }, [allHabits, filter, todayCompletedIds, todayWd]);

  const historyRecords = useMemo(
    () => getHistoryForDate(selectedDate),
    [getHistoryForDate, selectedDate],
  );

  const handleToggle = (habit: Habit) => {
    if (!habit.isActive) return;
    const wasDone = todayCompletedIds.has(habit.id);
    if (!wasDone) {
      const key = Date.now();
      setSparkMap((prev) => ({ ...prev, [habit.id]: key }));
      window.setTimeout(() => {
        setSparkMap((prev) => {
          if (prev[habit.id] !== key) return prev;
          const next = { ...prev };
          delete next[habit.id];
          return next;
        });
      }, 600);
    }
    onToggleHabit(habit.id, targetDate);
  };

  return (
    <motion.section
      className="room-checklist-card room-card font-soft"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Today's little things daily checklist"
    >
      {/* Delicate corner doodle sparkles */}
      <svg
        aria-hidden="true"
        width={52}
        height={40}
        viewBox="0 0 52 40"
        className="pointer-events-none absolute top-1.5 right-24 opacity-60 hidden sm:block"
      >
        <path
          d="M28 6l1.3 3.7L33 11l-3.7 1.3L28 16l-1.3-3.7L23 11l3.7-1.3L28 6z"
          fill="#F5B8DA"
        />
        <circle cx={40} cy={22} r={2} fill="#9BAE64" opacity={0.7} />
        <circle cx={14} cy={18} r={1.8} fill="#F5D867" />
      </svg>

      {/* Header Row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 mb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Compact circular progress indicator */}
          <div className="relative w-[36px] h-[36px] shrink-0" aria-hidden="true">
            <svg width={36} height={36} viewBox="0 0 36 36">
              <defs>
                <linearGradient id="checklist-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9BAE64" />
                  <stop offset="100%" stopColor="#E07AB5" />
                </linearGradient>
              </defs>
              <circle
                cx={18}
                cy={18}
                r={ringRadius}
                fill="#FFF8F0"
                stroke="#F2DFEA"
                strokeWidth={3.5}
              />
              <circle
                cx={18}
                cy={18}
                r={ringRadius}
                fill="none"
                stroke="url(#checklist-ring-grad)"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 18 18)"
                style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-pixel text-[11px] font-medium text-[#3D2C34]">
              {allDone ? '★' : `${todayCompleted}`}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h2 className="font-serif-editorial m-0 text-[28px] sm:text-[31px] font-bold leading-[1.15] tracking-[-0.01em] text-[#2B1F25]">
                {isEditingPast ? `${formatPrettyDateIST(targetDate)} · habits` : 'Today’s little things'}
              </h2>
              <span className="rounded-[99px] bg-[#FBF2F7] border border-[#ECC3DA] px-2.5 py-[2px] text-[12px] font-semibold tracking-[0.015em] text-[#6F2B50] tabular-nums whitespace-nowrap">
                {todayCompleted} of {todayTotal} · {completionPct}%
              </span>
            </div>
            <p className="m-0 mt-0.5 text-[13px] font-medium tracking-[0.005em] text-[#614C56]">
              {getProgressMessage(completionPct, todayTotal)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            aria-pressed={showHistory}
            className="text-[12px] font-semibold px-3 py-1.5 rounded-[99px] border transition-colors cursor-pointer"
            style={{
              background: showHistory ? '#E5EEF9' : '#FBF5E6',
              borderColor: showHistory ? '#9FBCE0' : '#E7D8C2',
              color: '#34272D',
            }}
          >
            History
          </button>
          <motion.button
            type="button"
            onClick={onAddClick}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            aria-label="Add new habit"
            className="inline-flex items-center gap-1 rounded-[99px] bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer shadow-sm"
          >
            <span className="text-[14px] leading-none" aria-hidden="true">+</span>
            <span>Add</span>
          </motion.button>
          <CuteSticker
            kind="flower"
            angle={12}
            label="Tap flower sticker"
            onActivate={() => onStickerClick('A tiny blossom for your day!')}
          />
        </div>
      </div>

      {/* Slim animated sage-to-blush daily progress bar */}
      <div className="relative z-10 flex items-center gap-2.5 mb-2.5">
        <div className="flex-1 h-[7px] rounded-[99px] bg-[#F5ECF1] overflow-hidden border border-[#EED9E4]">
          <motion.div
            className="h-full rounded-[99px]"
            initial={false}
            animate={{ width: `${completionPct}%` }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: allDone
                ? 'linear-gradient(90deg, #9BAE64 0%, #7B9B4B 100%)'
                : 'linear-gradient(90deg, #F5B8DA 0%, #DF7AA9 55%, #9BAE64 100%)',
            }}
          />
        </div>
        <AnimatePresence>
          {allDone && (
            <motion.span
              key="all-done-pill"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className="rounded-[99px] bg-[#EFF5E6] border border-[#BFD39E] px-2.5 py-[1px] font-hand text-[16px] text-[#436120] leading-tight whitespace-nowrap"
            >
              ★ all done! +20 coins
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Filter pills row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter habits">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'done', label: 'Done' },
              { id: 'manage', label: 'Manage' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className="text-[12px] px-2.5 py-[3px] rounded-[99px] border transition-colors cursor-pointer"
                style={{
                  background: active ? '#FCE3F0' : 'transparent',
                  borderColor: active ? '#E8B2CF' : 'transparent',
                  color: active ? '#6B2248' : '#56434C',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <span className="text-[12px] font-medium tracking-[0.015em] text-[#8A2B63]/85 leading-none">
          {filter === 'manage'
            ? 'drag to reorder · pause · edit'
            : allDone
              ? 'you did wonderfully today'
              : 'drag any card to reorder'}
        </span>
      </div>

      {/* Historical completion viewer */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden mb-3 relative z-10"
          >
            <div className="rounded-[16px] bg-[#FBF5E6] p-3 space-y-2 border border-dashed border-[#E07AB5]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#3C2B33]">
                  Completion history (IST)
                </span>
                <select
                  aria-label="Choose history date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-[12px] rounded-[8px] border border-[#141414]/20 bg-white px-2 py-1"
                >
                  {availableHistoryDates.map((d) => (
                    <option key={d} value={d}>
                      {formatPrettyDateIST(d)} ({d})
                    </option>
                  ))}
                </select>
              </div>
              {historyRecords.length === 0 ? (
                <p className="m-0 text-[13px] text-[#5C4952]">
                  No completed habits recorded for {formatPrettyDateIST(selectedDate)}.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {historyRecords.map((rec) => (
                    <span
                      key={rec.id}
                      className="text-[12px] rounded-[99px] bg-[#FCE3F0] border border-[#EBC0D7] px-2.5 py-1 text-[#5A1F3E] font-medium"
                      title={`${rec.habitCategorySnapshot} · ${rec.completedDate}`}
                    >
                      ✓ {rec.habitTitleSnapshot}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main habit grid */}
      {visibleHabits.length === 0 ? (
        <div className="relative z-10 rounded-[16px] bg-[#FBF5E6] border border-[#EADBC8] p-4 text-center text-[14px] text-[#56434C]">
          {filter === 'pending'
            ? 'Everything scheduled for today is complete!'
            : filter === 'done'
              ? 'No habits checked off yet today.'
              : 'No habits yet — click + Add to create your first little thing.'}
        </div>
      ) : (
        <div className="relative z-10 room-checklist-grid">
          {visibleHabits.map((habit) => {
            const isDone = todayCompletedIds.has(habit.id);
            const palette = CATEGORY_PALETTES[habit.category];
            const isDragOver = dragOverId === habit.id && dragId !== habit.id;
            const sparkKey = sparkMap[habit.id];

            return (
              <div
                key={habit.id}
                draggable
                onDragStart={(e) => {
                  setDragId(habit.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', habit.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverId !== habit.id) setDragOverId(habit.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === habit.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId = dragId || e.dataTransfer.getData('text/plain');
                  if (sourceId && sourceId !== habit.id) {
                    onReorder(sourceId, habit.id);
                  }
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                className="habit-row-card group relative flex items-center rounded-[15px] border"
                style={{
                  backgroundColor: !habit.isActive
                    ? '#F2EDE2'
                    : isDone
                      ? palette.doneBg
                      : palette.bg,
                  borderColor: isDragOver ? '#8A2B63' : palette.border,
                  borderStyle: isDragOver ? 'dashed' : 'solid',
                  opacity: habit.isActive ? (dragId === habit.id ? 0.5 : 1) : 0.62,
                }}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(habit)}
                  disabled={!habit.isActive}
                  aria-pressed={isDone}
                  aria-label={`${isDone ? 'Undo' : 'Complete'} ${habit.title}`}
                  title={
                    habit.description
                      ? `${habit.description} (${habit.category} · ${formatRepeatLabel(habit.repeatDays)})`
                      : `${habit.category} · ${formatRepeatLabel(habit.repeatDays)}`
                  }
                  className="room-habit-btn flex-1 min-w-0 bg-transparent disabled:cursor-not-allowed cursor-pointer"
                >
                  {/* Custom rounded animated checkbox + tiny burst sparkles */}
                  <span className="relative w-[22px] h-[22px] shrink-0 flex items-center justify-center">
                    {sparkKey &&
                      SPARK_OFFSETS.map((sp, idx) => (
                        <span
                          key={`${sparkKey}-${idx}`}
                          aria-hidden="true"
                          className="habit-spark"
                          style={
                            {
                              width: sp.size,
                              height: sp.size,
                              borderRadius: '99px',
                              backgroundColor: sp.color,
                              '--sx': sp.sx,
                              '--sy': sp.sy,
                            } as CSSProperties
                          }
                        />
                      ))}
                    <motion.span
                      initial={false}
                      animate={
                        isDone
                          ? { scale: [0.78, 1.18, 1], backgroundColor: palette.checkBg }
                          : { scale: 1, backgroundColor: '#FFFFFF' }
                      }
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="w-[22px] h-[22px] rounded-[8px] flex items-center justify-center border-[1.75px]"
                      style={{
                        borderColor: isDone ? palette.checkBg : palette.border,
                      }}
                    >
                      <svg
                        width={13}
                        height={13}
                        viewBox="0 0 14 14"
                        fill="none"
                        aria-hidden="true"
                      >
                        <motion.path
                          d="M2.8 7.3L5.6 10.1L11.2 4.1"
                          stroke="#FFFFFF"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={false}
                          animate={{
                            pathLength: isDone ? 1 : 0,
                            opacity: isDone ? 1 : 0,
                          }}
                          transition={{ duration: 0.24, ease: 'easeOut' }}
                        />
                      </svg>
                    </motion.span>
                  </span>

                  {/* Coordinated category-tinted SVG icon */}
                  <HabitIconBadge icon={habit.icon} category={habit.category} done={isDone} />

                  {/* Readable habit title & optional manage subtitle */}
                  <span className="min-w-0 flex-1 truncate">
                    <span
                      className="text-[14.5px] sm:text-[15px] font-semibold tracking-[0.01em] transition-colors duration-200 leading-snug"
                      style={{
                        color: isDone ? '#66505A' : '#241B20',
                        textDecoration: isDone ? 'line-through' : 'none',
                        textDecorationColor: isDone ? `${palette.accent}88` : undefined,
                      }}
                    >
                      {habit.title}
                    </span>
                    {filter === 'manage' && (
                      <span className="block text-[11.5px] font-medium tracking-[0.015em] text-[#6A5760] truncate mt-[1px]">
                        {habit.category} · {formatRepeatLabel(habit.repeatDays)}
                        {!habit.isActive ? ' · Paused' : ''}
                      </span>
                    )}
                  </span>
                </button>

                {/* Hover / Manage controls */}
                <div
                  className={`flex items-center gap-0.5 pr-2 transition-opacity ${
                    filter === 'manage'
                      ? 'opacity-100'
                      : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                  }`}
                >
                  {filter === 'manage' && (
                    <button
                      type="button"
                      onClick={() => onToggleActive(habit.id)}
                      aria-label={habit.isActive ? `Pause ${habit.title}` : `Resume ${habit.title}`}
                      title={habit.isActive ? 'Pause habit' : 'Resume habit'}
                      className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-[#E7D8DF] text-[11px] flex items-center justify-center cursor-pointer"
                    >
                      {habit.isActive ? '⏸' : '▶'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditClick(habit)}
                    aria-label={`Edit ${habit.title}`}
                    title={`Edit ${habit.title}`}
                    className="w-6 h-6 rounded-full bg-white/85 hover:bg-white border border-[#E7D8DF] text-[#553D49] flex items-center justify-center cursor-pointer"
                  >
                    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
