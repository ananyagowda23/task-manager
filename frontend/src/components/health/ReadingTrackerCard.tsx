import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';
import { getTodayIST } from '../../utils/dateIST';

const STORAGE_KEY = 'ananyas-room-reading-v1';
const DAILY_GOAL_MIN = 30;
const TIMER_DURATION_SEC = 30 * 60;

interface ReadingState {
  minutesByDate: Record<string, number>;
  bookTitle: string;
  currentPage: string;
  totalPages: string;
  timerStatus: 'idle' | 'running' | 'paused';
  timerStartedAtMs: number | null;
  timerAccumulatedSec: number;
}

const DEFAULT_STATE: ReadingState = {
  minutesByDate: {}, // Zero fabricated reading history
  bookTitle: '',
  currentPage: '',
  totalPages: '',
  timerStatus: 'idle',
  timerStartedAtMs: null,
  timerAccumulatedSec: 0,
};

function loadReadingState(): ReadingState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ReadingState>;
    return {
      minutesByDate:
        parsed.minutesByDate && typeof parsed.minutesByDate === 'object'
          ? parsed.minutesByDate
          : {},
      bookTitle: typeof parsed.bookTitle === 'string' ? parsed.bookTitle : '',
      currentPage: typeof parsed.currentPage === 'string' ? parsed.currentPage : '',
      totalPages: typeof parsed.totalPages === 'string' ? parsed.totalPages : '',
      timerStatus:
        parsed.timerStatus === 'running' || parsed.timerStatus === 'paused'
          ? parsed.timerStatus
          : 'idle',
      timerStartedAtMs:
        typeof parsed.timerStartedAtMs === 'number' ? parsed.timerStartedAtMs : null,
      timerAccumulatedSec:
        typeof parsed.timerAccumulatedSec === 'number' ? Math.max(0, parsed.timerAccumulatedSec) : 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function formatMMSS(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function ReadingTrackerCard() {
  const { pushToast, triggerMode, say } = useMochi();
  const [state, setState] = useState<ReadingState>(loadReadingState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const finishingRef = useRef(false);

  const todayIST = getTodayIST();
  const todayMinutes = state.minutesByDate[todayIST] ?? 0;
  const readingPct = Math.min(100, Math.round((todayMinutes / DAILY_GOAL_MIN) * 100));
  const goalMet = todayMinutes >= DAILY_GOAL_MIN;

  const curPageNum = Math.max(0, parseInt(state.currentPage, 10) || 0);
  const totalPageNum = Math.max(0, parseInt(state.totalPages, 10) || 0);
  const bookPct =
    totalPageNum > 0 ? Math.min(100, Math.round((curPageNum / totalPageNum) * 100)) : 0;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  // Timestamp-based 30m reading timer (accurate across tabs & refresh)
  useEffect(() => {
    if (state.timerStatus !== 'running' || state.timerStartedAtMs === null) return;

    const sync = () => {
      const current = Date.now();
      setNowMs(current);
      const elapsed =
        state.timerAccumulatedSec + Math.max(0, (current - state.timerStartedAtMs!) / 1000);
      if (elapsed >= TIMER_DURATION_SEC && !finishingRef.current) {
        finishingRef.current = true;
        const today = getTodayIST();
        setState((prev) => ({
          ...prev,
          minutesByDate: {
            ...prev.minutesByDate,
            [today]: (prev.minutesByDate[today] ?? 0) + DAILY_GOAL_MIN,
          },
          timerStatus: 'idle',
          timerStartedAtMs: null,
          timerAccumulatedSec: 0,
        }));
        pushToast('30-Min Reading complete!', 'Logged +30m for today.', '#B6CBEA');
        triggerMode('happy', 2600);
        say('Yay! 30 lovely minutes of reading done!', 3600);
        window.setTimeout(() => {
          finishingRef.current = false;
        }, 0);
      }
    };

    sync();
    const id = window.setInterval(sync, 250);
    const onVis = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pushToast, say, state.timerAccumulatedSec, state.timerStartedAtMs, state.timerStatus, triggerMode]);

  const elapsedSec =
    state.timerStatus === 'running' && state.timerStartedAtMs !== null
      ? Math.min(TIMER_DURATION_SEC, state.timerAccumulatedSec + Math.max(0, (nowMs - state.timerStartedAtMs) / 1000))
      : state.timerStatus === 'paused'
        ? Math.min(TIMER_DURATION_SEC, state.timerAccumulatedSec)
        : 0;
  const remainingSec = Math.max(0, TIMER_DURATION_SEC - elapsedSec);

  const adjustMinutes = (delta: number) => {
    setState((prev) => {
      const next = Math.max(0, (prev.minutesByDate[todayIST] ?? 0) + delta);
      return {
        ...prev,
        minutesByDate: { ...prev.minutesByDate, [todayIST]: next },
      };
    });
  };

  const handleTimerToggle = () => {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      if (prev.timerStatus === 'running') {
        const acc =
          prev.timerAccumulatedSec +
          (prev.timerStartedAtMs !== null ? Math.max(0, (now - prev.timerStartedAtMs) / 1000) : 0);
        return { ...prev, timerStatus: 'paused', timerStartedAtMs: null, timerAccumulatedSec: acc };
      }
      return {
        ...prev,
        timerStatus: 'running',
        timerStartedAtMs: now,
        timerAccumulatedSec: prev.timerStatus === 'paused' ? prev.timerAccumulatedSec : 0,
      };
    });
  };

  const handleTimerReset = () => {
    setState((prev) => ({
      ...prev,
      timerStatus: 'idle',
      timerStartedAtMs: null,
      timerAccumulatedSec: 0,
    }));
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFFFF] border-[1.5px] border-[#ECDFE6] p-5 sm:p-6 font-soft space-y-4"
      style={{ boxShadow: '0 8px 26px rgba(138, 43, 99, 0.06)' }}
      aria-label="30-minute daily reading tracker"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#6D5461]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#8A2B63]" />
            Daily Mind
          </span>
          <h2 className="m-0 mt-1 text-[24px] font-bold tracking-[-0.015em] text-[#141414] leading-tight">
            30-Min Reading
          </h2>
        </div>

        <span
          className="rounded-full px-3 py-1 text-[12.5px] font-bold tabular-nums border"
          style={{
            backgroundColor: goalMet ? '#EBF5E6' : '#F8EEF3',
            borderColor: goalMet ? '#B5CE96' : '#EADCE4',
            color: goalMet ? '#385C1E' : '#5B2A44',
          }}
        >
          {todayMinutes}/{DAILY_GOAL_MIN}M
        </span>
      </div>

      {/* Smooth Reading Progress Bar */}
      <div className="h-[13px] w-full rounded-full bg-[#EFF3F7] overflow-hidden">
        <motion.div
          initial={false}
          animate={{ width: `${readingPct}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{
            background: goalMet
              ? 'linear-gradient(90deg, #62829E 0%, #4E6F8E 100%)'
              : 'linear-gradient(90deg, #98B8D8 0%, #6A8FB5 100%)',
          }}
        />
      </div>

      {/* Quick Minute Buttons (+10M / +15M / +30M / -10M) */}
      <div className="flex flex-wrap items-center gap-2">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => adjustMinutes(10)}
          className="rounded-full bg-[#240B14] hover:bg-[#3A1422] text-white border-0 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.05em] cursor-pointer transition-colors"
        >
          +10m
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => adjustMinutes(15)}
          className="rounded-full bg-[#8A2B63] hover:bg-[#70204F] text-white border-0 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.05em] cursor-pointer transition-colors"
        >
          +15m
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => adjustMinutes(30)}
          className="rounded-full bg-[#FCE0EF] hover:bg-[#F6CBE2] text-[#7A2150] border-0 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.05em] cursor-pointer transition-colors"
        >
          +30m
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          disabled={todayMinutes === 0}
          onClick={() => adjustMinutes(-10)}
          className="rounded-full bg-white hover:bg-[#F8F1F5] disabled:opacity-40 text-[#5B3A4B] border border-[#E2D4DC] px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.05em] cursor-pointer transition-colors"
        >
          -10m
        </motion.button>
      </div>

      {/* Subtle divider */}
      <hr className="border-0 border-t border-[#EFE3EA] m-0" />

      {/* Current Book & Page Inputs */}
      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#6D5461]">
            Current book
          </span>
          <input
            type="text"
            maxLength={90}
            value={state.bookTitle}
            onChange={(e) => setState((prev) => ({ ...prev, bookTitle: e.target.value }))}
            placeholder="e.g. Atomic Habits"
            className="w-full rounded-[14px] border border-[#E3D4DC] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#141414] placeholder:text-[#A4919B] focus:outline-none focus:border-[#8A2B63] focus:ring-2 focus:ring-[#F5B8DA]/40"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#6D5461]">
              Current page
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={state.currentPage}
              onChange={(e) => setState((prev) => ({ ...prev, currentPage: e.target.value }))}
              placeholder="0"
              className="w-full rounded-[14px] border border-[#E3D4DC] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#141414] placeholder:text-[#A4919B] tabular-nums focus:outline-none focus:border-[#8A2B63] focus:ring-2 focus:ring-[#F5B8DA]/40"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#6D5461]">
              Total pages
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={state.totalPages}
              onChange={(e) => setState((prev) => ({ ...prev, totalPages: e.target.value }))}
              placeholder="320"
              className="w-full rounded-[14px] border border-[#E3D4DC] bg-white px-4 py-2.5 text-[15px] font-semibold text-[#141414] placeholder:text-[#A4919B] tabular-nums focus:outline-none focus:border-[#8A2B63] focus:ring-2 focus:ring-[#F5B8DA]/40"
            />
          </label>
        </div>

        {/* Slim book progress track */}
        <div
          className="h-[8px] w-full rounded-full bg-[#EFE6EB] overflow-hidden"
          title={totalPageNum > 0 ? `Book progress: ${bookPct}%` : 'Enter total pages to track progress'}
        >
          <motion.div
            initial={false}
            animate={{ width: `${bookPct}%` }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-[#8A2B63]"
          />
        </div>
      </div>

      {/* Full-width 30m Reading Timer Button */}
      <div className="flex items-center gap-2 pt-0.5">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          onClick={handleTimerToggle}
          className="flex-1 min-h-[46px] rounded-full border-[1.5px] px-5 py-2.5 text-[12.5px] font-bold uppercase tracking-[0.1em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          style={{
            backgroundColor:
              state.timerStatus === 'running' ? '#8A2B63' : '#FFFFFF',
            borderColor:
              state.timerStatus === 'running' ? '#8A2B63' : '#E2D4DC',
            color:
              state.timerStatus === 'running' ? '#FFFFFF' : '#2C1B24',
          }}
        >
          <svg
            width={15}
            height={15}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx={12} cy={13} r={8} />
            <path d="M12 9v4l2.5 2" />
            <path d="M9 2h6" />
          </svg>
          {state.timerStatus === 'running' ? (
            <span className="tabular-nums">Pause timer · {formatMMSS(remainingSec)}</span>
          ) : state.timerStatus === 'paused' ? (
            <span className="tabular-nums">Resume timer · {formatMMSS(remainingSec)}</span>
          ) : (
            <span>Start 30m reading timer</span>
          )}
        </motion.button>

        {state.timerStatus !== 'idle' && (
          <button
            type="button"
            onClick={handleTimerReset}
            className="min-h-[46px] rounded-full bg-[#FBF2F7] border border-[#E5C9D8] px-4 text-[12px] font-bold uppercase tracking-[0.08em] text-[#7A2150] cursor-pointer hover:bg-[#F5DCEB]"
          >
            Reset
          </button>
        )}
      </div>
    </motion.section>
  );
}
