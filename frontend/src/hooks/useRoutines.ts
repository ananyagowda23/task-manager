import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createSeedCompletions,
  createSeedEveningTasks,
  createSeedHabits,
} from '../data/routinesSeed';
import type {
  EveningTask,
  EveningTaskCompletion,
  Habit,
  HabitCategory,
  HabitCompletion,
  HabitIcon,
  StreakSummary,
  Weekday,
} from '../types/routines';
import { useAuth } from '../context/AuthContext';
import { isUuid, syncApi, type BackendHabit, type BackendHabitCompletion, type BackendReminder, type BackendReminderCompletion } from '../lib/syncService';
import {
  addDays,
  formatTime12h,
  getCurrentHHMMIST,
  getCurrentMinutesIST,
  getLastNDaysIST,
  getTodayIST,
  getWeekdayForDate,
  isScheduledOnDay,
  timeToMinutes,
} from '../utils/dateIST';

function mapBackendHabit(h: BackendHabit): Habit {
  return {
    id: h.id,
    title: h.title,
    description: h.description ?? undefined,
    icon: (h.icon || 'heart') as HabitIcon,
    category: (h.category || 'Other') as HabitCategory,
    isActive: h.is_active,
    repeatDays: (h.repeat_days?.length ? h.repeat_days : [0, 1, 2, 3, 4, 5, 6]) as Weekday[],
    createdAt: h.created_at,
    displayOrder: h.display_order,
    deletedAt: h.deleted_at ?? undefined,
  };
}

function mapBackendHabitCompletion(c: BackendHabitCompletion): HabitCompletion {
  return {
    id: c.id,
    habitId: c.habit_id,
    habitTitleSnapshot: c.habit_title_snapshot,
    habitCategorySnapshot: (c.habit_category_snapshot || 'Other') as HabitCategory,
    completedDate: c.log_date,
    completedAt: c.completed_at,
  };
}

function mapBackendReminder(r: BackendReminder): EveningTask {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? undefined,
    scheduledTime: (r.scheduled_time || '21:00').slice(0, 5),
    color: r.color || '#F5D867',
    isActive: r.enabled,
    reminderEnabled: r.enabled,
    repeatDays: (r.repeat_days?.length ? r.repeat_days : [0, 1, 2, 3, 4, 5, 6]) as Weekday[],
    createdAt: r.created_at,
    displayOrder: r.display_order,
    deletedAt: r.deleted_at ?? undefined,
  };
}

function mapBackendReminderCompletion(c: BackendReminderCompletion): EveningTaskCompletion {
  return {
    id: c.id,
    taskId: c.reminder_id,
    taskTitleSnapshot: c.reminder_title_snapshot,
    completedDate: c.log_date,
    completedAt: c.completed_at,
  };
}

const STORAGE_KEY = 'ananyas-room-routines-v1';

interface PersistedRoutines {
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  eveningTasks: EveningTask[];
  eveningCompletions: EveningTaskCompletion[];
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadInitialRoutines(): PersistedRoutines {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedRoutines>;
      if (Array.isArray(parsed.habits) && Array.isArray(parsed.eveningTasks)) {
        return {
          habits: parsed.habits,
          habitCompletions: Array.isArray(parsed.habitCompletions) ? parsed.habitCompletions : [],
          eveningTasks: parsed.eveningTasks,
          eveningCompletions: Array.isArray(parsed.eveningCompletions)
            ? parsed.eveningCompletions
            : [],
        };
      }
    }
  } catch {
    // Fallback cleanly to seed data
  }
  const habits = createSeedHabits();
  return {
    habits,
    habitCompletions: createSeedCompletions(habits),
    eveningTasks: createSeedEveningTasks(),
    eveningCompletions: [],
  };
}

export interface HabitDraft {
  title: string;
  description?: string;
  icon: HabitIcon;
  category: HabitCategory;
  repeatDays: Weekday[];
  isActive: boolean;
}

export interface EveningTaskDraft {
  title: string;
  description?: string;
  scheduledTime: string;
  color: string;
  reminderEnabled: boolean;
  repeatDays: Weekday[];
  isActive: boolean;
}

interface UseRoutinesOptions {
  onHabitComplete?: (label: string, completedCount: number, totalScheduled: number) => void;
  onEveningReminder?: (task: EveningTask) => void;
}

/**
 * Consistent streak rule (kept separate from individual completion rows):
 * A calendar day qualifies when completed active/scheduled habits >= min(4, activeScheduledCount),
 * provided activeScheduledCount > 0.
 */
function computeStreak(habits: Habit[], completions: HabitCompletion[], today: string): StreakSummary {
  const activeHabits = habits.filter((h) => !h.deletedAt && h.isActive);
  const byDate = new Map<string, number>();
  completions.forEach((c) => {
    byDate.set(c.completedDate, (byDate.get(c.completedDate) ?? 0) + 1);
  });

  const getScheduledCount = (dateStr: string) => {
    const wd = getWeekdayForDate(dateStr);
    return activeHabits.filter((h) => isScheduledOnDay(h.repeatDays, wd)).length;
  };

  const todayTotal = getScheduledCount(today);
  const thresholdForToday = todayTotal === 0 ? 0 : Math.min(4, todayTotal);

  const todayCompleted = completions.filter(
    (c) =>
      c.completedDate === today &&
      activeHabits.some(
        (h) => h.id === c.habitId && isScheduledOnDay(h.repeatDays, getWeekdayForDate(today)),
      ),
  ).length;

  const todayQualifies = todayTotal > 0 && todayCompleted >= thresholdForToday;

  let currentStreak = todayQualifies ? 1 : 0;
  for (let i = 1; i <= 60; i++) {
    const dateStr = addDays(today, -i);
    const completedOnDay = byDate.get(dateStr) ?? 0;
    const req = Math.min(4, Math.max(1, getScheduledCount(dateStr) || 4));
    if (completedOnDay >= req) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  const completionPct =
    todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

  return {
    currentStreak,
    todayQualifies,
    thresholdForToday,
    todayCompleted,
    todayTotal,
    completionPct,
  };
}

export function useRoutines(options: UseRoutinesOptions = {}) {
  const { onHabitComplete, onEveningReminder } = options;
  const { user, session } = useAuth();
  const [data, setData] = useState<PersistedRoutines>(loadInitialRoutines);
  const dataRef = useRef<PersistedRoutines>(data);
  dataRef.current = data;
  const hydratedUserRef = useRef<string | null>(null);
  const remindedTodayRef = useRef<Set<string>>(new Set());
  const onReminderRef = useRef(onEveningReminder);
  onReminderRef.current = onEveningReminder;

  const isSignedIn = Boolean(user && session?.access_token);

  const todayIST = getTodayIST();
  const todayWeekday = getWeekdayForDate(todayIST);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  // Cloud hydration + first-time seed upload when signed in
  useEffect(() => {
    if (!isSignedIn || !user) {
      hydratedUserRef.current = null;
      return;
    }
    if (hydratedUserRef.current === user.id) return;
    hydratedUserRef.current = user.id;

    let cancelled = false;
    const startDate = addDays(getTodayIST(), -60);

    void (async () => {
      try {
        const [cloudHabits, cloudHabitComps, cloudReminders, cloudRemComps] = await Promise.all([
          syncApi.listHabits(),
          syncApi.listHabitCompletions(startDate, getTodayIST()),
          syncApi.listReminders(),
          syncApi.listReminderCompletions(startDate, getTodayIST()),
        ]);
        if (cancelled) return;

        let nextHabits = cloudHabits.map(mapBackendHabit);
        let nextHabitComps = cloudHabitComps.map(mapBackendHabitCompletion);
        let nextReminders = cloudReminders.map(mapBackendReminder);
        let nextRemComps = cloudRemComps.map(mapBackendReminderCompletion);

        // Seed brand-new empty cloud account once from current local routines
        if (nextHabits.length === 0 && dataRef.current.habits.some((h) => !h.deletedAt)) {
          const seeded: Habit[] = [];
          const localToRemote = new Map<string, string>();
          for (const h of dataRef.current.habits.filter((x) => !x.deletedAt)) {
            const created = await syncApi.createHabit({
              title: h.title,
              description: h.description,
              icon: h.icon,
              category: h.category,
              repeat_days: h.repeatDays,
              is_active: h.isActive,
              display_order: h.displayOrder,
            });
            localToRemote.set(h.id, created.id);
            seeded.push(mapBackendHabit(created));
          }
          nextHabits = seeded;
          // Push today's completions for newly seeded habits
          for (const c of dataRef.current.habitCompletions) {
            const remoteId = localToRemote.get(c.habitId);
            if (!remoteId) continue;
            const res = await syncApi.toggleHabit(remoteId, c.completedDate);
            if (res.completed) {
              nextHabitComps.push({
                ...c,
                id: res.completion_id ?? c.id,
                habitId: remoteId,
              });
            }
          }
        }

        if (nextReminders.length === 0 && dataRef.current.eveningTasks.some((t) => !t.deletedAt)) {
          const seededRem: EveningTask[] = [];
          for (const t of dataRef.current.eveningTasks.filter((x) => !x.deletedAt)) {
            const created = await syncApi.createReminder({
              title: t.title,
              description: t.description,
              scheduled_time: t.scheduledTime,
              color: t.color,
              enabled: t.reminderEnabled && t.isActive,
              repeat_days: t.repeatDays,
              display_order: t.displayOrder,
            });
            seededRem.push(mapBackendReminder(created));
          }
          nextReminders = seededRem;
        }

        if (!cancelled) {
          setData({
            habits: nextHabits,
            habitCompletions: nextHabitComps,
            eveningTasks: nextReminders,
            eveningCompletions: nextRemComps,
          });
        }
      } catch {
        // Keep localStorage fallback seamlessly when backend is unreachable
        hydratedUserRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user]);

  // Asia/Kolkata evening reminder watcher (runs every 30s)
  useEffect(() => {
    const checkReminders = () => {
      const nowDate = getTodayIST();
      const nowWeekday = getWeekdayForDate(nowDate);
      const nowHHMM = getCurrentHHMMIST();

      data.eveningTasks.forEach((task) => {
        if (task.deletedAt || !task.isActive || !task.reminderEnabled) return;
        if (!isScheduledOnDay(task.repeatDays, nowWeekday)) return;
        const doneToday = data.eveningCompletions.some(
          (c) => c.taskId === task.id && c.completedDate === nowDate,
        );
        if (doneToday) return;
        const key = `${nowDate}:${task.id}:${task.scheduledTime}`;
        if (task.scheduledTime === nowHHMM && !remindedTodayRef.current.has(key)) {
          remindedTodayRef.current.add(key);
          onReminderRef.current?.(task);
        }
      });
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [data.eveningCompletions, data.eveningTasks]);

  // --- Habits ---
  const allNonDeletedHabits = useMemo(
    () =>
      data.habits
        .filter((h) => !h.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [data.habits],
  );

  const todayScheduledHabits = useMemo(
    () =>
      allNonDeletedHabits.filter(
        (h) => h.isActive && isScheduledOnDay(h.repeatDays, todayWeekday),
      ),
    [allNonDeletedHabits, todayWeekday],
  );

  const completedHabitIdsForDate = useCallback(
    (dateStr: string) =>
      new Set(
        data.habitCompletions
          .filter((c) => c.completedDate === dateStr)
          .map((c) => c.habitId),
      ),
    [data.habitCompletions],
  );

  const getHistoryForDate = useCallback(
    (dateStr: string) => data.habitCompletions.filter((c) => c.completedDate === dateStr),
    [data.habitCompletions],
  );

  const addHabit = useCallback(
    (draft: HabitDraft) => {
      const tempId = makeId('habit');
      const maxOrder = dataRef.current.habits.reduce((m, h) => Math.max(m, h.displayOrder), -1);
      const next: Habit = {
        id: tempId,
        title: draft.title.trim(),
        description: draft.description?.trim() || undefined,
        icon: draft.icon,
        category: draft.category,
        isActive: draft.isActive,
        repeatDays: draft.repeatDays.length ? draft.repeatDays : [0, 1, 2, 3, 4, 5, 6],
        createdAt: new Date().toISOString(),
        displayOrder: maxOrder + 1,
      };
      setData((prev) => ({ ...prev, habits: [...prev.habits, next] }));

      if (isSignedIn) {
        void syncApi
          .createHabit({
            title: next.title,
            description: next.description,
            icon: next.icon,
            category: next.category,
            repeat_days: next.repeatDays,
            is_active: next.isActive,
            display_order: next.displayOrder,
          })
          .then((created) => {
            setData((prev) => ({
              ...prev,
              habits: prev.habits.map((h) => (h.id === tempId ? mapBackendHabit(created) : h)),
              habitCompletions: prev.habitCompletions.map((c) =>
                c.habitId === tempId ? { ...c, habitId: created.id } : c,
              ),
            }));
          })
          .catch(() => {
            // Keep optimistic local habit if request fails
          });
      }
    },
    [isSignedIn],
  );

  const updateHabit = useCallback(
    (id: string, draft: HabitDraft) => {
      const cleanRepeat: Weekday[] = draft.repeatDays.length
        ? draft.repeatDays
        : [0, 1, 2, 3, 4, 5, 6];
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id
            ? {
                ...h,
                title: draft.title.trim(),
                description: draft.description?.trim() || undefined,
                icon: draft.icon,
                category: draft.category,
                repeatDays: cleanRepeat,
                isActive: draft.isActive,
              }
            : h,
        ),
      }));

      if (isSignedIn && isUuid(id)) {
        void syncApi
          .updateHabit(id, {
            title: draft.title.trim(),
            description: draft.description?.trim() || null,
            icon: draft.icon,
            category: draft.category,
            repeat_days: cleanRepeat,
            is_active: draft.isActive,
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const toggleHabitActive = useCallback(
    (id: string) => {
      const target = dataRef.current.habits.find((h) => h.id === id);
      const nextActive = target ? !target.isActive : true;
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, isActive: nextActive } : h)),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.updateHabit(id, { is_active: nextActive }).catch(() => {});
      }
    },
    [isSignedIn],
  );

  // Soft-delete keeps historical completion records intact!
  const deleteHabit = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id ? { ...h, deletedAt: new Date().toISOString(), isActive: false } : h,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deleteHabit(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const reorderHabits = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const activeList = dataRef.current.habits
        .filter((h) => !h.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const fromIdx = activeList.findIndex((h) => h.id === fromId);
      const toIdx = activeList.findIndex((h) => h.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const moved = [...activeList];
      const [item] = moved.splice(fromIdx, 1);
      moved.splice(toIdx, 0, item);
      const orderMap = new Map(moved.map((h, i) => [h.id, i]));
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          orderMap.has(h.id) ? { ...h, displayOrder: orderMap.get(h.id)! } : h,
        ),
      }));
      if (isSignedIn) {
        const uuids = moved.map((h) => h.id).filter(isUuid);
        if (uuids.length > 0) {
          void syncApi.reorderHabits(uuids).catch(() => {});
        }
      }
    },
    [isSignedIn],
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, dateStr: string = getTodayIST()) => {
      const habit = dataRef.current.habits.find((h) => h.id === habitId);
      if (!habit) return;
      const existing = dataRef.current.habitCompletions.find(
        (c) => c.habitId === habitId && c.completedDate === dateStr,
      );

      if (existing) {
        setData((prev) => ({
          ...prev,
          habitCompletions: prev.habitCompletions.filter((c) => c.id !== existing.id),
        }));
        if (isSignedIn && isUuid(habitId)) {
          void syncApi.toggleHabit(habitId, dateStr).catch(() => {});
        }
        return;
      }

      const record: HabitCompletion = {
        id: makeId('hc'),
        habitId,
        habitTitleSnapshot: habit.title,
        habitCategorySnapshot: habit.category,
        completedDate: dateStr,
        completedAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        habitCompletions: [...prev.habitCompletions, record],
      }));

      if (isSignedIn && isUuid(habitId)) {
        void syncApi
          .toggleHabit(habitId, dateStr)
          .then((res) => {
            if (res.completion_id) {
              setData((prev) => ({
                ...prev,
                habitCompletions: prev.habitCompletions.map((c) =>
                  c.id === record.id ? { ...c, id: res.completion_id! } : c,
                ),
              }));
            }
          })
          .catch(() => {});
      }

      if (dateStr === getTodayIST()) {
        const scheduledIds = new Set(todayScheduledHabits.map((h) => h.id));
        const nextCount =
          dataRef.current.habitCompletions.filter(
            (c) => c.completedDate === dateStr && scheduledIds.has(c.habitId),
          ).length + (scheduledIds.has(habitId) ? 1 : 0);
        onHabitComplete?.(habit.title, nextCount, todayScheduledHabits.length);
      }
    },
    [isSignedIn, onHabitComplete, todayScheduledHabits],
  );

  // --- Tonight / Evening Tasks ---
  const allEveningTasks = useMemo(
    () =>
      data.eveningTasks
        .filter((t) => !t.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [data.eveningTasks],
  );

  const todayEveningTasks = useMemo(
    () =>
      allEveningTasks.filter(
        (t) => t.isActive && isScheduledOnDay(t.repeatDays, todayWeekday),
      ),
    [allEveningTasks, todayWeekday],
  );

  const todayEveningCompletedIds = useMemo(
    () =>
      new Set(
        data.eveningCompletions
          .filter((c) => c.completedDate === todayIST)
          .map((c) => c.taskId),
      ),
    [data.eveningCompletions, todayIST],
  );

  const addEveningTask = useCallback(
    (draft: EveningTaskDraft) => {
      const tempId = makeId('tonight');
      const maxOrder = dataRef.current.eveningTasks.reduce(
        (m, t) => Math.max(m, t.displayOrder),
        -1,
      );
      const next: EveningTask = {
        id: tempId,
        title: draft.title.trim(),
        description: draft.description?.trim() || undefined,
        scheduledTime: draft.scheduledTime,
        color: draft.color,
        isActive: draft.isActive,
        reminderEnabled: draft.reminderEnabled,
        repeatDays: draft.repeatDays.length ? draft.repeatDays : [0, 1, 2, 3, 4, 5, 6],
        createdAt: new Date().toISOString(),
        displayOrder: maxOrder + 1,
      };
      setData((prev) => ({ ...prev, eveningTasks: [...prev.eveningTasks, next] }));

      if (isSignedIn) {
        void syncApi
          .createReminder({
            title: next.title,
            description: next.description,
            scheduled_time: next.scheduledTime,
            color: next.color,
            enabled: next.reminderEnabled && next.isActive,
            repeat_days: next.repeatDays,
            display_order: next.displayOrder,
          })
          .then((created) => {
            setData((prev) => ({
              ...prev,
              eveningTasks: prev.eveningTasks.map((t) =>
                t.id === tempId ? mapBackendReminder(created) : t,
              ),
              eveningCompletions: prev.eveningCompletions.map((c) =>
                c.taskId === tempId ? { ...c, taskId: created.id } : c,
              ),
            }));
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const updateEveningTask = useCallback(
    (id: string, draft: EveningTaskDraft) => {
      const cleanRepeat: Weekday[] = draft.repeatDays.length
        ? draft.repeatDays
        : [0, 1, 2, 3, 4, 5, 6];
      setData((prev) => ({
        ...prev,
        eveningTasks: prev.eveningTasks.map((t) =>
          t.id === id
            ? {
                ...t,
                title: draft.title.trim(),
                description: draft.description?.trim() || undefined,
                scheduledTime: draft.scheduledTime,
                color: draft.color,
                isActive: draft.isActive,
                reminderEnabled: draft.reminderEnabled,
                repeatDays: cleanRepeat,
              }
            : t,
        ),
      }));

      if (isSignedIn && isUuid(id)) {
        void syncApi
          .updateReminder(id, {
            title: draft.title.trim(),
            description: draft.description?.trim() || null,
            scheduled_time: draft.scheduledTime,
            color: draft.color,
            enabled: draft.reminderEnabled && draft.isActive,
            repeat_days: cleanRepeat,
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const deleteEveningTask = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        eveningTasks: prev.eveningTasks.map((t) =>
          t.id === id ? { ...t, deletedAt: new Date().toISOString(), isActive: false } : t,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deleteReminder(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const toggleEveningReminder = useCallback(
    (id: string) => {
      const target = dataRef.current.eveningTasks.find((t) => t.id === id);
      const nextEnabled = target ? !target.reminderEnabled : true;
      setData((prev) => ({
        ...prev,
        eveningTasks: prev.eveningTasks.map((t) =>
          t.id === id ? { ...t, reminderEnabled: nextEnabled } : t,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.updateReminder(id, { enabled: nextEnabled }).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const reorderEveningTasks = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      const list = dataRef.current.eveningTasks
        .filter((t) => !t.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const fromIdx = list.findIndex((t) => t.id === fromId);
      const toIdx = list.findIndex((t) => t.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const moved = [...list];
      const [item] = moved.splice(fromIdx, 1);
      moved.splice(toIdx, 0, item);
      const orderMap = new Map(moved.map((t, i) => [t.id, i]));
      setData((prev) => ({
        ...prev,
        eveningTasks: prev.eveningTasks.map((t) =>
          orderMap.has(t.id) ? { ...t, displayOrder: orderMap.get(t.id)! } : t,
        ),
      }));
      if (isSignedIn) {
        moved.forEach((t, idx) => {
          if (isUuid(t.id)) {
            void syncApi.updateReminder(t.id, { display_order: idx }).catch(() => {});
          }
        });
      }
    },
    [isSignedIn],
  );

  const toggleEveningCompletion = useCallback(
    (taskId: string, dateStr: string = getTodayIST()) => {
      const task = dataRef.current.eveningTasks.find((t) => t.id === taskId);
      if (!task) return;
      const existing = dataRef.current.eveningCompletions.find(
        (c) => c.taskId === taskId && c.completedDate === dateStr,
      );
      if (existing) {
        setData((prev) => ({
          ...prev,
          eveningCompletions: prev.eveningCompletions.filter((c) => c.id !== existing.id),
        }));
        if (isSignedIn && isUuid(taskId)) {
          void syncApi.toggleReminder(taskId, dateStr).catch(() => {});
        }
        return;
      }
      const record: EveningTaskCompletion = {
        id: makeId('ec'),
        taskId,
        taskTitleSnapshot: `${formatTime12h(task.scheduledTime)}: ${task.title}`,
        completedDate: dateStr,
        completedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        eveningCompletions: [...prev.eveningCompletions, record],
      }));
      if (isSignedIn && isUuid(taskId)) {
        void syncApi
          .toggleReminder(taskId, dateStr)
          .then((res) => {
            if (res.completion_id) {
              setData((prev) => ({
                ...prev,
                eveningCompletions: prev.eveningCompletions.map((c) =>
                  c.id === record.id ? { ...c, id: res.completion_id! } : c,
                ),
              }));
            }
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  // --- Computed Metrics ---
  const streakSummary = useMemo(
    () => computeStreak(data.habits, data.habitCompletions, todayIST),
    [data.habitCompletions, data.habits, todayIST],
  );

  const weeklySeries = useMemo(() => {
    const days = getLastNDaysIST(7);
    const stepX = 60; // 30, 90, 150, 210, 270, 330, 390
    const maxScale = Math.max(8, streakSummary.todayTotal);
    return days.map((d, idx) => {
      const count = data.habitCompletions.filter((c) => c.completedDate === d.dateStr).length;
      const ratio = maxScale > 0 ? Math.min(1, count / maxScale) : 0;
      const y = Math.round(120 - ratio * 104); // maps 0..maxScale cleanly to 120..16
      return { ...d, count, x: 30 + idx * stepX, y };
    });
  }, [data.habitCompletions, streakSummary.todayTotal]);

  const weeklyThingsTotal = useMemo(
    () => weeklySeries.reduce((sum, d) => sum + d.count, 0),
    [weeklySeries],
  );

  const eveningStats = useMemo(() => {
    const total = todayEveningTasks.length;
    const completed = todayEveningTasks.filter((t) => todayEveningCompletedIds.has(t.id)).length;
    const nowMin = getCurrentMinutesIST();
    const upcoming = todayEveningTasks.filter(
      (t) => !todayEveningCompletedIds.has(t.id) && timeToMinutes(t.scheduledTime) >= nowMin,
    ).length;
    return { total, completed, pending: total - completed, upcoming };
  }, [todayEveningCompletedIds, todayEveningTasks]);

  const availableHistoryDates = useMemo(() => {
    const days = getLastNDaysIST(7).map((d) => d.dateStr).reverse();
    const extra = Array.from(new Set(data.habitCompletions.map((c) => c.completedDate)));
    return Array.from(new Set([...days, ...extra])).sort((a, b) => b.localeCompare(a));
  }, [data.habitCompletions]);

  const getScheduledHabitsForDate = useCallback(
    (dateStr: string) => {
      const wd = getWeekdayForDate(dateStr);
      return allNonDeletedHabits.filter(
        (h) => h.isActive && isScheduledOnDay(h.repeatDays, wd),
      );
    },
    [allNonDeletedHabits],
  );

  const getHabitStatsForDate = useCallback(
    (dateStr: string) => {
      const scheduled = getScheduledHabitsForDate(dateStr);
      const completedIds = new Set(
        data.habitCompletions
          .filter((c) => c.completedDate === dateStr)
          .map((c) => c.habitId),
      );
      const total = scheduled.length;
      const completed = scheduled.filter((h) => completedIds.has(h.id)).length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { total, completed, pct, completedIds };
    },
    [data.habitCompletions, getScheduledHabitsForDate],
  );

  const getEveningTasksForDate = useCallback(
    (dateStr: string) => {
      const wd = getWeekdayForDate(dateStr);
      return allEveningTasks.filter(
        (t) => t.isActive && isScheduledOnDay(t.repeatDays, wd),
      );
    },
    [allEveningTasks],
  );

  const getEveningCompletedIdsForDate = useCallback(
    (dateStr: string) =>
      new Set(
        data.eveningCompletions
          .filter((c) => c.completedDate === dateStr)
          .map((c) => c.taskId),
      ),
    [data.eveningCompletions],
  );

  const getEveningStatsForDate = useCallback(
    (dateStr: string) => {
      const tasks = getEveningTasksForDate(dateStr);
      const completedIds = getEveningCompletedIdsForDate(dateStr);
      const total = tasks.length;
      const completed = tasks.filter((t) => completedIds.has(t.id)).length;
      const nowMin = getCurrentMinutesIST();
      const upcoming =
        dateStr === todayIST
          ? tasks.filter(
              (t) => !completedIds.has(t.id) && timeToMinutes(t.scheduledTime) >= nowMin,
            ).length
          : 0;
      return { total, completed, pending: total - completed, upcoming };
    },
    [getEveningCompletedIdsForDate, getEveningTasksForDate, todayIST],
  );

  return {
    todayIST,
    allHabits: allNonDeletedHabits,
    todayScheduledHabits,
    habitCompletions: data.habitCompletions,
    completedHabitIdsForDate,
    getScheduledHabitsForDate,
    getHabitStatsForDate,
    getHistoryForDate,
    availableHistoryDates,
    addHabit,
    updateHabit,
    toggleHabitActive,
    deleteHabit,
    reorderHabits,
    toggleHabitCompletion,
    allEveningTasks,
    todayEveningTasks,
    todayEveningCompletedIds,
    eveningStats,
    getEveningTasksForDate,
    getEveningCompletedIdsForDate,
    getEveningStatsForDate,
    addEveningTask,
    updateEveningTask,
    deleteEveningTask,
    toggleEveningReminder,
    reorderEveningTasks,
    toggleEveningCompletion,
    streakSummary,
    weeklySeries,
    weeklyThingsTotal,
  };
}
