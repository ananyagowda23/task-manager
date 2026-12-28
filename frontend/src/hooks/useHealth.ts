import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CycleRecord,
  CycleRecordDraft,
  HaircareLog,
  HaircareLogDraft,
  HealthIconId,
  HealthPersistedState,
  HealthRoutineCompletion,
  HealthRoutineDraft,
  HealthRoutineItem,
  RoutineSection,
  WellnessJournalDraft,
  WellnessJournalEntry,
} from '../types/health';
import type { Weekday } from '../types/routines';
import { addDays, getTodayIST, getWeekdayForDate } from '../utils/dateIST';

const STORAGE_KEY = 'ananyas-room-health-v1';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultItems(): HealthRoutineItem[] {
  const now = new Date().toISOString();
  const build = (
    section: RoutineSection,
    entries: readonly [string, HealthIconId][],
  ): HealthRoutineItem[] =>
    entries.map(([title, icon], idx) => ({
      id: `${section}-default-${idx + 1}`,
      section,
      title,
      icon,
      isActive: true,
      displayOrder: idx,
      createdAt: now,
    }));

  return [
    ...build('skincare_pm', [
      ['Makeup removal', 'makeup'],
      ['Cleanser', 'cleanser'],
      ['Toner', 'toner'],
      ['Serum', 'serum'],
      ['Moisturizer', 'cream'],
      ['Night treatment', 'sparkle'],
      ['Lip care', 'lip'],
    ]),
    ...build('hygiene_pm', [
      ['Brush teeth (night)', 'brush'],
      ['Personal hygiene', 'heart'],
      ['Keep personal space clean', 'home'],
    ]),
  ];
}

function createDefaultState(): HealthPersistedState {
  return {
    version: 1,
    items: createDefaultItems(),
    completions: [], // NEVER fabricate historical completions
    haircareSchedule: {
      washWeekdays: [], // User chooses their own schedule
      customRoutines: [],
    },
    haircareLogs: [],
    journalEntries: [],
    cycle: {
      enabled: true,
      records: [],
      userToggled: false,
    },
  };
}

function loadHealthState(): HealthPersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<HealthPersistedState>;
    if (!parsed || typeof parsed !== 'object') return createDefaultState();

    const base = createDefaultState();
    return {
      version: 1,
      items: Array.isArray(parsed.items) ? parsed.items : base.items,
      completions: Array.isArray(parsed.completions) ? parsed.completions : [],
      haircareSchedule: {
        washWeekdays: Array.isArray(parsed.haircareSchedule?.washWeekdays)
          ? parsed.haircareSchedule.washWeekdays
          : [],
        nextPlannedWashDate:
          typeof parsed.haircareSchedule?.nextPlannedWashDate === 'string'
            ? parsed.haircareSchedule.nextPlannedWashDate
            : undefined,
        customRoutines: Array.isArray(parsed.haircareSchedule?.customRoutines)
          ? parsed.haircareSchedule.customRoutines
          : [],
      },
      haircareLogs: Array.isArray(parsed.haircareLogs) ? parsed.haircareLogs : [],
      journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
      cycle: {
        enabled: parsed.cycle?.userToggled ? Boolean(parsed.cycle?.enabled) : true,
        records: Array.isArray(parsed.cycle?.records) ? parsed.cycle.records : [],
        userToggled: Boolean(parsed.cycle?.userToggled),
      },
    };
  } catch {
    // Gracefully recover from corrupted localStorage
    return createDefaultState();
  }
}

export interface HealthMilestoneEvent {
  kind: 'skincare_am' | 'skincare_pm' | 'hygiene_all' | 'all_done';
  message: string;
}

interface UseHealthOptions {
  onMilestone?: (event: HealthMilestoneEvent) => void;
}

export function useHealth(options: UseHealthOptions = {}) {
  const { onMilestone } = options;
  const [state, setState] = useState<HealthPersistedState>(loadHealthState);
  const onMilestoneRef = useRef(onMilestone);
  onMilestoneRef.current = onMilestone;

  const todayIST = getTodayIST();

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [state]);

  const activeItems = useMemo(
    () =>
      state.items
        .filter(
          (item) =>
            !item.deletedAt &&
            item.isActive &&
            item.section !== 'skincare_am' &&
            item.section !== 'hygiene_am',
        )
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [state.items],
  );

  const itemsBySection = useMemo(() => {
    const map: Record<RoutineSection, HealthRoutineItem[]> = {
      skincare_am: [],
      skincare_pm: [],
      hygiene_am: [],
      hygiene_pm: [],
    };
    activeItems.forEach((item) => {
      map[item.section].push(item);
    });
    return map;
  }, [activeItems]);

  const todayCompletions = useMemo(
    () => state.completions.filter((c) => c.completedDate === todayIST),
    [state.completions, todayIST],
  );

  const todayCompletionMap = useMemo(() => {
    const map = new Map<string, HealthRoutineCompletion>();
    todayCompletions.forEach((c) => map.set(c.itemId, c));
    return map;
  }, [todayCompletions]);

  const sectionProgress = useCallback(
    (section: RoutineSection) => {
      const list = itemsBySection[section];
      const total = list.length;
      const done = list.filter((i) => todayCompletionMap.has(i.id)).length;
      return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
    },
    [itemsBySection, todayCompletionMap],
  );

  const summary = useMemo(() => {
    const pmSkin = sectionProgress('skincare_pm');
    const pmHyg = sectionProgress('hygiene_pm');

    const skincareDone = pmSkin.done;
    const skincareTotal = pmSkin.total;
    const hygieneDone = pmHyg.done;
    const hygieneTotal = pmHyg.total;

    const total = activeItems.length;
    const done = activeItems.filter((i) => todayCompletionMap.has(i.id)).length;
    const remaining = Math.max(0, total - done);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const haircareToday = state.haircareLogs.filter((l) => l.date === todayIST).length;

    return {
      amSkin: { done: 0, total: 0, pct: 0 },
      pmSkin,
      amHyg: { done: 0, total: 0, pct: 0 },
      pmHyg,
      skincareDone,
      skincareTotal,
      skincarePct: skincareTotal > 0 ? Math.round((skincareDone / skincareTotal) * 100) : 0,
      hygieneDone,
      hygieneTotal,
      hygienePct: hygieneTotal > 0 ? Math.round((hygieneDone / hygieneTotal) * 100) : 0,
      haircareToday,
      done,
      total,
      remaining,
      pct,
    };
  }, [activeItems, sectionProgress, state.haircareLogs, todayCompletionMap, todayIST]);

  /**
   * Consistent real-data self-care streak:
   * A day qualifies when at least 3 routines (or half of active routines if fewer)
   * have a real completion record on that IST date.
   */
  const streakInfo = useMemo(() => {
    const countsByDate = new Map<string, number>();
    state.completions.forEach((c) => {
      countsByDate.set(c.completedDate, (countsByDate.get(c.completedDate) ?? 0) + 1);
    });
    const req = activeItems.length > 0 ? Math.min(3, Math.ceil(activeItems.length / 2)) : 3;

    const dayQualifies = (dateStr: string) => (countsByDate.get(dateStr) ?? 0) >= req;
    const todayQualifies = activeItems.length > 0 && dayQualifies(todayIST);

    let streak = todayQualifies ? 1 : 0;
    for (let i = 1; i <= 180; i++) {
      if (dayQualifies(addDays(todayIST, -i))) streak += 1;
      else break;
    }

    const weekStrip = Array.from({ length: 7 }, (_, idx) => {
      const dateStr = addDays(todayIST, idx - 6);
      const count = countsByDate.get(dateStr) ?? 0;
      return {
        dateStr,
        qualified: count >= req,
        count,
        isToday: dateStr === todayIST,
      };
    });

    const milestones = [3, 7, 14, 30, 100];
    const nextMilestone = milestones.find((m) => m > streak) ?? 100;
    const prevMilestone = [...milestones].reverse().find((m) => m <= streak) ?? 0;
    const daysLeft = Math.max(0, nextMilestone - streak);
    const milestonePct =
      nextMilestone === prevMilestone
        ? 100
        : Math.min(100, Math.round(((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100));

    return { streak, req, todayQualifies, weekStrip, nextMilestone, daysLeft, milestonePct };
  }, [activeItems.length, state.completions, todayIST]);

  // ===== Routine CRUD (soft-delete preserves history) =====
  const toggleCompletion = useCallback(
    (itemId: string, dateStr: string = todayIST) => {
      setState((prev) => {
        const item = prev.items.find((i) => i.id === itemId && !i.deletedAt);
        if (!item) return prev;

        const existsIdx = prev.completions.findIndex(
          (c) => c.itemId === itemId && c.completedDate === dateStr,
        );
        if (existsIdx >= 0) {
          return {
            ...prev,
            completions: prev.completions.filter((_, idx) => idx !== existsIdx),
          };
        }

        const record: HealthRoutineCompletion = {
          id: makeId('hc'),
          itemId: item.id,
          section: item.section,
          titleSnapshot: item.title,
          completedDate: dateStr,
          completedAt: new Date().toISOString(),
        };
        const nextCompletions = [...prev.completions, record];

        // Trigger meaningful milestone reactions only on today's completions (no checkbox spam!)
        if (dateStr === getTodayIST() && onMilestoneRef.current) {
          const allActive = prev.items.filter(
            (i) =>
              !i.deletedAt &&
              i.isActive &&
              i.section !== 'skincare_am' &&
              i.section !== 'hygiene_am',
          );
          const doneIds = new Set(
            nextCompletions
              .filter((c) => c.completedDate === dateStr)
              .map((c) => c.itemId),
          );
          const sectionItems = allActive.filter((i) => i.section === item.section);
          const sectionNowComplete =
            sectionItems.length > 0 && sectionItems.every((i) => doneIds.has(i.id));
          const allNowComplete =
            allActive.length > 0 && allActive.every((i) => doneIds.has(i.id));

          const hygItems = allActive.filter((i) => i.section === 'hygiene_pm');
          const hygNowComplete =
            item.section === 'hygiene_pm' &&
            hygItems.length > 0 &&
            hygItems.every((i) => doneIds.has(i.id));

          window.setTimeout(() => {
            if (allNowComplete) {
              onMilestoneRef.current?.({
                kind: 'all_done',
                message: 'Every self-care routine done today! Glowing!',
              });
            } else if (hygNowComplete) {
              onMilestoneRef.current?.({
                kind: 'hygiene_all',
                message: 'All daily hygiene complete! So fresh!',
              });
            } else if (sectionNowComplete && item.section === 'skincare_am') {
              onMilestoneRef.current?.({
                kind: 'skincare_am',
                message: 'Morning skincare done! Shine bright!',
              });
            } else if (sectionNowComplete && item.section === 'skincare_pm') {
              onMilestoneRef.current?.({
                kind: 'skincare_pm',
                message: 'Night skincare done! Sweet dreams soon!',
              });
            }
          }, 0);
        }

        return { ...prev, completions: nextCompletions };
      });
    },
    [todayIST],
  );

  const addRoutine = useCallback((draft: HealthRoutineDraft) => {
    setState((prev) => {
      const sameSection = prev.items.filter(
        (i) => i.section === draft.section && !i.deletedAt,
      );
      const nextOrder =
        sameSection.length > 0
          ? Math.max(...sameSection.map((i) => i.displayOrder)) + 1
          : 0;
      const item: HealthRoutineItem = {
        id: makeId('hi'),
        section: draft.section,
        title: draft.title.trim(),
        notes: draft.notes?.trim() || undefined,
        icon: draft.icon,
        isActive: true,
        displayOrder: nextOrder,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, items: [...prev.items, item] };
    });
  }, []);

  const updateRoutine = useCallback((id: string, draft: Omit<HealthRoutineDraft, 'section'>) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id
          ? {
              ...item,
              title: draft.title.trim(),
              notes: draft.notes?.trim() || undefined,
              icon: draft.icon,
            }
          : item,
      ),
    }));
  }, []);

  const deleteRoutine = useCallback((id: string) => {
    // Soft-delete preserves past completion records safely!
    const deletedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, deletedAt } : item)),
    }));
  }, []);

  const reorderRoutine = useCallback(
    (section: RoutineSection, fromId: string, toId: string) => {
      if (fromId === toId) return;
      setState((prev) => {
        const list = prev.items
          .filter((i) => i.section === section && !i.deletedAt)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        const fromIdx = list.findIndex((i) => i.id === fromId);
        const toIdx = list.findIndex((i) => i.id === toId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const nextList = [...list];
        const [moved] = nextList.splice(fromIdx, 1);
        nextList.splice(toIdx, 0, moved);
        const orderMap = new Map(nextList.map((item, idx) => [item.id, idx]));
        return {
          ...prev,
          items: prev.items.map((item) =>
            orderMap.has(item.id)
              ? { ...item, displayOrder: orderMap.get(item.id)! }
              : item,
          ),
        };
      });
    },
    [],
  );

  // ===== Haircare Schedule & Logs =====
  const toggleWashWeekday = useCallback((wd: Weekday) => {
    setState((prev) => {
      const exists = prev.haircareSchedule.washWeekdays.includes(wd);
      const next = exists
        ? prev.haircareSchedule.washWeekdays.filter((d) => d !== wd)
        : [...prev.haircareSchedule.washWeekdays, wd].sort((a, b) => a - b);
      return {
        ...prev,
        haircareSchedule: {
          ...prev.haircareSchedule,
          washWeekdays: next,
        },
      };
    });
  }, []);

  const setNextPlannedWashDate = useCallback((dateStr: string | undefined) => {
    setState((prev) => ({
      ...prev,
      haircareSchedule: {
        ...prev.haircareSchedule,
        nextPlannedWashDate: dateStr || undefined,
      },
    }));
  }, []);

  const addCustomHaircareRoutine = useCallback((title: string, notes?: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      haircareSchedule: {
        ...prev.haircareSchedule,
        customRoutines: [
          ...prev.haircareSchedule.customRoutines,
          { id: makeId('hcr'), title: trimmed, notes: notes?.trim() || undefined },
        ],
      },
    }));
  }, []);

  const removeCustomHaircareRoutine = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      haircareSchedule: {
        ...prev.haircareSchedule,
        customRoutines: prev.haircareSchedule.customRoutines.filter((r) => r.id !== id),
      },
    }));
  }, []);

  const addHaircareLog = useCallback((draft: HaircareLogDraft) => {
    const log: HaircareLog = {
      id: makeId('hl'),
      type: draft.type,
      title: draft.title.trim(),
      date: draft.date,
      notes: draft.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      haircareLogs: [log, ...prev.haircareLogs].sort((a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      ),
    }));
  }, []);

  const updateHaircareLog = useCallback((id: string, draft: HaircareLogDraft) => {
    setState((prev) => ({
      ...prev,
      haircareLogs: prev.haircareLogs
        .map((l) =>
          l.id === id
            ? {
                ...l,
                type: draft.type,
                title: draft.title.trim(),
                date: draft.date,
                notes: draft.notes?.trim() || undefined,
              }
            : l,
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    }));
  }, []);

  const deleteHaircareLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      haircareLogs: prev.haircareLogs.filter((l) => l.id !== id),
    }));
  }, []);

  const haircareInsights = useMemo(() => {
    const washLogs = state.haircareLogs.filter((l) => l.type === 'wash');
    const lastWashDate = washLogs.length > 0 ? washLogs[0].date : null;

    let nextWashDate: string | null = null;
    if (state.haircareSchedule.nextPlannedWashDate && state.haircareSchedule.nextPlannedWashDate >= todayIST) {
      nextWashDate = state.haircareSchedule.nextPlannedWashDate;
    } else if (state.haircareSchedule.washWeekdays.length > 0) {
      const doneToday = washLogs.some((l) => l.date === todayIST);
      for (let i = doneToday ? 1 : 0; i <= 7; i++) {
        const d = addDays(todayIST, i);
        if (state.haircareSchedule.washWeekdays.includes(getWeekdayForDate(d))) {
          nextWashDate = d;
          break;
        }
      }
    }

    return { lastWashDate, nextWashDate };
  }, [state.haircareLogs, state.haircareSchedule, todayIST]);

  // ===== Private Wellness Journal CRUD =====
  const addJournalEntry = useCallback((draft: WellnessJournalDraft) => {
    const now = new Date().toISOString();
    const entry: WellnessJournalEntry = {
      id: makeId('wj'),
      date: draft.date,
      createdAt: now,
      updatedAt: now,
      mood: draft.mood,
      energy: draft.energy,
      sleepQuality: draft.sleepQuality,
      notes: draft.notes.trim(),
      reflection: draft.reflection.trim(),
    };
    setState((prev) => ({
      ...prev,
      journalEntries: [entry, ...prev.journalEntries].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      ),
    }));
  }, []);

  const updateJournalEntry = useCallback((id: string, draft: WellnessJournalDraft) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries
        .map((e) =>
          e.id === id
            ? {
                ...e,
                date: draft.date,
                updatedAt: new Date().toISOString(),
                mood: draft.mood,
                energy: draft.energy,
                sleepQuality: draft.sleepQuality,
                notes: draft.notes.trim(),
                reflection: draft.reflection.trim(),
              }
            : e,
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    }));
  }, []);

  const deleteJournalEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== id),
    }));
  }, []);

  // ===== Optional Cycle Tracker (off by default) =====
  const setCycleEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      cycle: { ...prev.cycle, enabled, userToggled: true },
    }));
  }, []);

  const disableAndDeleteCycleData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cycle: { enabled: false, records: [], userToggled: true },
    }));
  }, []);

  const addCycleRecord = useCallback((draft: CycleRecordDraft) => {
    const record: CycleRecord = {
      id: makeId('cy'),
      startDate: draft.startDate,
      endDate: draft.endDate || undefined,
      notes: draft.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      cycle: {
        ...prev.cycle,
        records: [record, ...prev.cycle.records].sort((a, b) =>
          b.startDate.localeCompare(a.startDate),
        ),
      },
    }));
  }, []);

  const deleteCycleRecord = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      cycle: {
        ...prev.cycle,
        records: prev.cycle.records.filter((r) => r.id !== id),
      },
    }));
  }, []);

  // ===== Calendar / Date Query Helpers =====
  const getRecordsForDate = useCallback(
    (dateStr: string) => ({
      skincare: state.completions.filter(
        (c) =>
          c.completedDate === dateStr &&
          (c.section === 'skincare_am' || c.section === 'skincare_pm'),
      ),
      hygiene: state.completions.filter(
        (c) =>
          c.completedDate === dateStr &&
          (c.section === 'hygiene_am' || c.section === 'hygiene_pm'),
      ),
      haircare: state.haircareLogs.filter((l) => l.date === dateStr),
      journal: state.journalEntries.filter((e) => e.date === dateStr),
    }),
    [state.completions, state.haircareLogs, state.journalEntries],
  );

  const availableHistoryDates = useMemo(() => {
    const set = new Set<string>([todayIST]);
    state.completions.forEach((c) => set.add(c.completedDate));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [state.completions, todayIST]);

  return {
    todayIST,
    itemsBySection,
    completions: state.completions,
    todayCompletionMap,
    availableHistoryDates,
    summary,
    streakInfo,
    haircareSchedule: state.haircareSchedule,
    haircareLogs: state.haircareLogs,
    haircareInsights,
    journalEntries: state.journalEntries,
    cycle: state.cycle,
    toggleCompletion,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    reorderRoutine,
    toggleWashWeekday,
    setNextPlannedWashDate,
    addCustomHaircareRoutine,
    removeCustomHaircareRoutine,
    addHaircareLog,
    updateHaircareLog,
    deleteHaircareLog,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    setCycleEnabled,
    disableAndDeleteCycleData,
    addCycleRecord,
    deleteCycleRecord,
    getRecordsForDate,
  };
}
