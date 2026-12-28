import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, getLastNDaysIST, getTodayIST } from '../utils/dateIST';

export type FocusStreakId = 'dsa' | 'guitar';

export interface FocusStreakDay {
  dateStr: string;
  label: string;
  isToday: boolean;
  done: boolean;
}

export interface FocusStreakSummary {
  id: FocusStreakId;
  currentStreak: number;
  bestStreak: number;
  totalDays: number;
  doneToday: boolean;
  nextMilestone: number;
  daysLeft: number;
  milestonePct: number;
  weekDays: FocusStreakDay[];
}

const STORAGE_KEY = 'ananyas-room-focus-streaks-v1';
const MILESTONES = [3, 7, 14, 30, 100] as const;

type StreakHistoryMap = Record<FocusStreakId, string[]>;

function loadHistory(): StreakHistoryMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { dsa: [], guitar: [] };
    const parsed = JSON.parse(raw) as Partial<StreakHistoryMap>;
    const clean = (arr: unknown) =>
      Array.isArray(arr)
        ? Array.from(new Set(arr.filter((v): v is string => typeof v === 'string'))).sort()
        : [];
    return {
      dsa: clean(parsed.dsa),
      guitar: clean(parsed.guitar),
    };
  } catch {
    return { dsa: [], guitar: [] };
  }
}

function computeBestStreak(sortedDates: string[]): number {
  if (sortedDates.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    if (addDays(sortedDates[i - 1], 1) === sortedDates[i]) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }
  return best;
}

function summarize(id: FocusStreakId, dates: string[], todayIST: string): FocusStreakSummary {
  const dateSet = new Set(dates);
  const doneToday = dateSet.has(todayIST);

  let currentStreak = 0;
  let cursor = doneToday ? todayIST : addDays(todayIST, -1);
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  const bestStreak = computeBestStreak(dates);
  const nextMilestone = MILESTONES.find((m) => m > currentStreak) ?? 100;
  const prevMilestone = [...MILESTONES].reverse().find((m) => m <= currentStreak) ?? 0;
  const daysLeft = Math.max(0, nextMilestone - currentStreak);
  const milestonePct =
    nextMilestone === prevMilestone
      ? 100
      : Math.min(
          100,
          Math.round(((currentStreak - prevMilestone) / (nextMilestone - prevMilestone)) * 100),
        );

  const weekDays: FocusStreakDay[] = getLastNDaysIST(7).map((d) => ({
    dateStr: d.dateStr,
    label: d.label,
    isToday: d.isToday,
    done: dateSet.has(d.dateStr),
  }));

  return {
    id,
    currentStreak,
    bestStreak,
    totalDays: dates.length,
    doneToday,
    nextMilestone,
    daysLeft,
    milestonePct,
    weekDays,
  };
}

interface UseFocusStreaksOptions {
  onCompleteToday?: (id: FocusStreakId, nextStreak: number) => void;
}

export function useFocusStreaks({ onCompleteToday }: UseFocusStreaksOptions = {}) {
  const [history, setHistory] = useState<StreakHistoryMap>(loadHistory);
  const todayIST = getTodayIST();

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const toggleDate = useCallback(
    (id: FocusStreakId, dateStr: string) => {
      const current = history[id];
      const alreadyDone = current.includes(dateStr);
      const nextDates = alreadyDone
        ? current.filter((d) => d !== dateStr)
        : [...current, dateStr].sort();

      setHistory((prev) => ({
        ...prev,
        [id]: prev[id].includes(dateStr)
          ? prev[id].filter((d) => d !== dateStr)
          : [...prev[id], dateStr].sort(),
      }));

      if (!alreadyDone && dateStr === todayIST) {
        const nextSummary = summarize(id, nextDates, todayIST);
        onCompleteToday?.(id, nextSummary.currentStreak);
      }
    },
    [history, onCompleteToday, todayIST],
  );

  const toggleToday = useCallback(
    (id: FocusStreakId) => toggleDate(id, todayIST),
    [toggleDate, todayIST],
  );

  const dsa = useMemo(() => summarize('dsa', history.dsa, todayIST), [history.dsa, todayIST]);
  const guitar = useMemo(
    () => summarize('guitar', history.guitar, todayIST),
    [history.guitar, todayIST],
  );

  return { dsa, guitar, toggleDate, toggleToday };
}
