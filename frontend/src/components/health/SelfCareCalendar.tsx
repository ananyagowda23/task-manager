import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  HaircareLog,
  HealthRoutineCompletion,
  WellnessJournalEntry,
} from '../../types/health';
import { formatPrettyDateIST } from '../../utils/dateIST';

interface SelfCareCalendarProps {
  todayIST: string;
  getRecordsForDate: (dateStr: string) => {
    skincare: HealthRoutineCompletion[];
    hygiene: HealthRoutineCompletion[];
    haircare: HaircareLog[];
    journal: WellnessJournalEntry[];
  };
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export function SelfCareCalendar({ todayIST, getRecordsForDate }: SelfCareCalendarProps) {
  const [initYear, initMonth] = todayIST.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth - 1); // 0..11
  const [direction, setDirection] = useState<1 | -1>(1);
  const [selectedDate, setSelectedDate] = useState(todayIST);

  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const list: ({ dateStr: string; day: number } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({ dateStr, day: d });
    }
    return list;
  }, [viewMonth, viewYear]);

  const prevMonth = () => {
    setDirection(-1);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    setDirection(1);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToday = () => {
    const [y, m] = todayIST.split('-').map(Number);
    setDirection(y * 12 + (m - 1) >= viewYear * 12 + viewMonth ? 1 : -1);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDate(todayIST);
  };

  const selectedRecords = useMemo(
    () => getRecordsForDate(selectedDate),
    [getRecordsForDate, selectedDate],
  );

  const monthKey = `${viewYear}-${viewMonth}`;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden room-card rounded-[24px] border-[1.8px] border-[#EBC4D8] p-5 font-soft space-y-3.5 flex flex-col justify-between"
      style={{
        background: 'linear-gradient(155deg, #FFFDFB 0%, #FDF2F7 65%, #FBF5E6 100%)',
        boxShadow: '0 6px 20px rgba(176, 108, 146, 0.12)',
      }}
      aria-label="Monthly self-care calendar"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="overflow-hidden min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={monthKey}
                initial={{ opacity: 0, x: direction * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -direction * 14 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif-editorial m-0 text-[28px] font-bold leading-none text-[#2B1F25] whitespace-nowrap"
              >
                {MONTH_NAMES[viewMonth]} {viewYear}
              </motion.h2>
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={prevMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full bg-[#FCEBF4] hover:bg-[#F7DCE9] border border-[#EBC2D8] text-[#5B2743] font-bold cursor-pointer"
            >
              ‹
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={jumpToday}
              className="rounded-[99px] bg-[#FBF5E6] hover:bg-[#F3E9CE] border border-[#E4D3B3] px-3 py-1 text-[12px] font-bold text-[#4E3A25] cursor-pointer"
            >
              Today
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={nextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-full bg-[#FCEBF4] hover:bg-[#F7DCE9] border border-[#EBC2D8] text-[#5B2743] font-bold cursor-pointer"
            >
              ›
            </motion.button>
          </div>
        </div>

        {/* Day labels */}
        <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-bold text-[#7A616E]">
          {DAY_HEADERS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>

        {/* Smoothly transitioning month grid */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: direction * 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * 18 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-7 gap-1.5"
          >
            {cells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />;
              const recs = getRecordsForDate(cell.dateStr);
              const hasSkin = recs.skincare.length > 0;
              const hasHyg = recs.hygiene.length > 0;
              const hasHair = recs.haircare.length > 0;
              const hasJournal = recs.journal.length > 0;
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayIST;

              return (
                <motion.button
                  key={cell.dateStr}
                  type="button"
                  whileHover={{ y: -2, scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSelectedDate(cell.dateStr)}
                  aria-pressed={isSelected}
                  aria-label={`${formatPrettyDateIST(cell.dateStr)}: ${recs.skincare.length} skincare, ${recs.hygiene.length} hygiene, ${recs.haircare.length} haircare`}
                  className="relative rounded-[12px] py-2 px-1 border-[1.5px] flex flex-col items-center gap-1 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? '#FCE0EF'
                      : isToday
                        ? '#FFF3DA'
                        : '#FFFFFF',
                    borderColor: isSelected
                      ? '#D6699F'
                      : isToday
                        ? '#E2BC72'
                        : '#F0E1E9',
                    boxShadow: isSelected ? '0 3px 10px rgba(214, 105, 159, 0.24)' : undefined,
                  }}
                >
                  <span
                    className="text-[13px] leading-none tabular-nums"
                    style={{
                      color: isSelected ? '#6F2248' : '#2D2127',
                      fontWeight: isSelected || isToday ? 800 : 600,
                    }}
                  >
                    {cell.day}
                  </span>
                  <span className="flex items-center justify-center gap-[2.5px] h-[6px]">
                    {hasSkin && <span className="w-[5px] h-[5px] rounded-full bg-[#DF7AA9]" />}
                    {hasHyg && <span className="w-[5px] h-[5px] rounded-full bg-[#8CA556]" />}
                    {hasHair && <span className="w-[5px] h-[5px] rounded-full bg-[#6AAAD8]" />}
                    {hasJournal && <span className="w-[5px] h-[5px] rounded-full bg-[#E5BD4B]" />}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Legend & Animated Date Details */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] font-semibold text-[#6A545F]">
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#DF7AA9] inline-block" />Skincare</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#8CA556] inline-block" />Hygiene</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#6AAAD8] inline-block" />Haircare</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#E5BD4B] inline-block" />Journal</span>
        </div>

        <div className="rounded-[16px] bg-[#FFFFFF]/90 border border-[#ECD6E2] p-3.5 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-1.5"
            >
              <div className="text-[13.5px] font-bold text-[#3C2230]">
                {formatPrettyDateIST(selectedDate)}{' '}
                <span className="font-semibold text-[#7A616E]">({selectedDate})</span>
              </div>
              {selectedRecords.skincare.length === 0 &&
              selectedRecords.hygiene.length === 0 &&
              selectedRecords.haircare.length === 0 &&
              selectedRecords.journal.length === 0 ? (
                <p className="m-0 text-[13px] text-[#785F6B]">
                  No self-care records saved for this date.
                </p>
              ) : (
                <div className="space-y-1 text-[13px] text-[#45313B]">
                  {selectedRecords.skincare.length > 0 && (
                    <div>
                      <strong>Skincare:</strong>{' '}
                      {selectedRecords.skincare.map((c) => c.titleSnapshot).join(', ')}
                    </div>
                  )}
                  {selectedRecords.hygiene.length > 0 && (
                    <div>
                      <strong>Hygiene:</strong>{' '}
                      {selectedRecords.hygiene.map((c) => c.titleSnapshot).join(', ')}
                    </div>
                  )}
                  {selectedRecords.haircare.length > 0 && (
                    <div>
                      <strong>Haircare:</strong>{' '}
                      {selectedRecords.haircare.map((l) => l.title).join(', ')}
                    </div>
                  )}
                  {selectedRecords.journal.length > 0 && (
                    <div>
                      <strong>Journal:</strong>{' '}
                      {selectedRecords.journal.map((j) => `${j.mood} (${j.energy}/5 energy)`).join(', ')}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}
