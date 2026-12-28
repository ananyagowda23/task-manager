import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isUuid, syncApi, type BackendStudySession } from '../lib/syncService';
import { getTodayIST } from '../utils/dateIST';

function mapBackendSession(s: BackendStudySession): StudySessionRecord {
  return {
    id: s.id,
    mode: s.mode,
    durationSec: s.duration_seconds,
    completedAt: s.ended_at ?? s.updated_at,
    dateIST: s.log_date,
  };
}
import {
  playCompletionChime,
  playSoftTick,
  startAmbientRain,
  stopAmbientRain,
  type StudySoundMode,
} from '../utils/studyAudio';

export type FocusModeId = 'deep' | 'quick' | 'reading' | 'revision';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface FocusModeDef {
  id: FocusModeId;
  label: string;
  shortLabel: string;
  defaultMinutes: number;
  tagline: string;
  ringFrom: string;
  ringTo: string;
  accent: string;
  badgeBg: string;
}

export const FOCUS_MODES: readonly FocusModeDef[] = [
  {
    id: 'deep',
    label: 'Deep focus',
    shortLabel: 'Deep',
    defaultMinutes: 45,
    tagline: 'Quiet, steady concentration',
    ringFrom: '#8CB4EB',
    ringTo: '#9E8DE6',
    accent: '#4F65B0',
    badgeBg: '#EAE7FC',
  },
  {
    id: 'quick',
    label: 'Quick study',
    shortLabel: 'Quick',
    defaultMinutes: 25,
    tagline: 'Classic calm sprint',
    ringFrom: '#90D2F2',
    ringTo: '#5A9BD8',
    accent: '#285E8A',
    badgeBg: '#E1F2FC',
  },
  {
    id: 'reading',
    label: 'Reading',
    shortLabel: 'Read',
    defaultMinutes: 30,
    tagline: 'Cozy pages, gentle pace',
    ringFrom: '#9FD3C8',
    ringTo: '#62A8AE',
    accent: '#26696F',
    badgeBg: '#E3F5F2',
  },
  {
    id: 'revision',
    label: 'Revision',
    shortLabel: 'Revise',
    defaultMinutes: 15,
    tagline: 'Light review & recall',
    ringFrom: '#F5B8DA',
    ringTo: '#8EB5EA',
    accent: '#8A2B63',
    badgeBg: '#FCE8F2',
  },
] as const;

export const DURATION_PRESETS = [15, 25, 45, 60] as const;
export const DEFAULT_DAILY_GOAL_MINUTES = 120;

export interface StudySessionRecord {
  id: string;
  mode: FocusModeId;
  durationSec: number;
  completedAt: string; // ISO
  dateIST: string; // YYYY-MM-DD in Asia/Kolkata
}

interface PersistedStudyState {
  mode: FocusModeId;
  targetSec: number;
  status: TimerStatus;
  startedAtMs: number | null;
  accumulatedSec: number;
  soundMode: StudySoundMode;
  dailyGoalMin: number;
  lastCompleted: StudySessionRecord | null;
  sessions: StudySessionRecord[];
}

const STORAGE_KEY = 'ananyas-room-study-v1';

const DEFAULT_STATE: PersistedStudyState = {
  mode: 'quick',
  targetSec: 25 * 60,
  status: 'idle',
  startedAtMs: null,
  accumulatedSec: 0,
  soundMode: 'off',
  dailyGoalMin: DEFAULT_DAILY_GOAL_MINUTES,
  lastCompleted: null,
  sessions: [],
};

function loadStudyState(): PersistedStudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedStudyState>;
    const mode = FOCUS_MODES.some((m) => m.id === parsed.mode) ? parsed.mode! : 'quick';
    const targetSec =
      typeof parsed.targetSec === 'number' && parsed.targetSec >= 60 && parsed.targetSec <= 180 * 60
        ? Math.round(parsed.targetSec)
        : DEFAULT_STATE.targetSec;
    const status: TimerStatus =
      parsed.status === 'running' ||
      parsed.status === 'paused' ||
      parsed.status === 'completed' ||
      parsed.status === 'idle'
        ? parsed.status
        : 'idle';
    const soundMode: StudySoundMode =
      parsed.soundMode === 'tick' || parsed.soundMode === 'rain' ? parsed.soundMode : 'off';

    return {
      mode,
      targetSec,
      status,
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
      accumulatedSec: typeof parsed.accumulatedSec === 'number' ? Math.max(0, parsed.accumulatedSec) : 0,
      soundMode,
      dailyGoalMin:
        typeof parsed.dailyGoalMin === 'number' && parsed.dailyGoalMin >= 15
          ? parsed.dailyGoalMin
          : DEFAULT_DAILY_GOAL_MINUTES,
      lastCompleted: parsed.lastCompleted ?? null,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function computeElapsed(state: PersistedStudyState, nowMs: number): number {
  if (state.status === 'idle') return 0;
  if (state.status === 'completed') return state.targetSec;
  if (state.status === 'paused') return Math.min(state.targetSec, state.accumulatedSec);
  if (state.startedAtMs === null) return Math.min(state.targetSec, state.accumulatedSec);
  const delta = Math.max(0, (nowMs - state.startedAtMs) / 1000);
  return Math.min(state.targetSec, state.accumulatedSec + delta);
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `study-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface UseStudyTimerOptions {
  onSessionComplete?: (record: StudySessionRecord) => void;
}

export function useStudyTimer({ onSessionComplete }: UseStudyTimerOptions = {}) {
  const { user, session } = useAuth();
  const [state, setState] = useState<PersistedStudyState>(() => loadStudyState());
  const stateRef = useRef<PersistedStudyState>(state);
  stateRef.current = state;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [focusOverlayOpen, setFocusOverlayOpen] = useState(false);

  const isSignedIn = Boolean(user && session?.access_token);
  const activeSessionIdRef = useRef<string | null>(null);
  const hydratedUserRef = useRef<string | null>(null);

  const onCompleteRef = useRef(onSessionComplete);
  onCompleteRef.current = onSessionComplete;
  const lastTickSecRef = useRef<number>(-1);
  const completingRef = useRef(false);

  // Hydrate completed history & active/paused session from backend when signed in
  useEffect(() => {
    if (!isSignedIn || !user) {
      hydratedUserRef.current = null;
      activeSessionIdRef.current = null;
      return;
    }
    if (hydratedUserRef.current === user.id) return;
    hydratedUserRef.current = user.id;

    let cancelled = false;
    void (async () => {
      try {
        const [active, recent] = await Promise.all([
          syncApi.getActiveStudySession(),
          syncApi.listStudySessions(60),
        ]);
        if (cancelled) return;

        const completedRecords = recent
          .filter((s) => s.status === 'completed')
          .map(mapBackendSession);

        if (active) {
          activeSessionIdRef.current = active.id;
          const now = Date.now();
          setNowMs(now);
          setState((prev) => ({
            ...prev,
            mode: active.mode,
            targetSec: active.target_seconds,
            status: active.status === 'active' ? 'running' : 'paused',
            startedAtMs: active.status === 'active' ? now : null,
            accumulatedSec: active.elapsed_seconds,
            sessions: completedRecords.length > 0 ? completedRecords : prev.sessions,
          }));
        } else if (completedRecords.length > 0) {
          setState((prev) => ({ ...prev, sessions: completedRecords }));
        }
      } catch {
        hydratedUserRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user]);

  // Persist every state change cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or private mode
    }
  }, [state]);

  // Complete helper (called cleanly when elapsed hits targetSec, even after tab restore/refresh)
  const finalizeCompletion = useCallback((snapshot: PersistedStudyState) => {
    if (completingRef.current) return;
    completingRef.current = true;

    const record: StudySessionRecord = {
      id: makeId(),
      mode: snapshot.mode,
      durationSec: snapshot.targetSec,
      completedAt: new Date().toISOString(),
      dateIST: getTodayIST(),
    };

    if (snapshot.soundMode !== 'off') {
      playCompletionChime();
    }
    stopAmbientRain();

    setState((prev) => {
      if (prev.status !== 'running') return prev;
      return {
        ...prev,
        status: 'completed',
        startedAtMs: null,
        accumulatedSec: prev.targetSec,
        lastCompleted: record,
        sessions: [record, ...prev.sessions],
      };
    });

    const activeId = activeSessionIdRef.current;
    activeSessionIdRef.current = null;
    if (isSignedIn && isUuid(activeId)) {
      void syncApi
        .completeStudySession(activeId, true)
        .then((done) => {
          setState((prev) => ({
            ...prev,
            lastCompleted: mapBackendSession(done),
            sessions: prev.sessions.map((s) =>
              s.id === record.id ? mapBackendSession(done) : s,
            ),
          }));
        })
        .catch(() => {});
    }

    onCompleteRef.current?.(record);

    window.setTimeout(() => {
      completingRef.current = false;
    }, 0);
  }, [isSignedIn]);

  // Single timestamp-based ticker while running (guards against duplicate intervals)
  useEffect(() => {
    if (state.status !== 'running') {
      stopAmbientRain();
      lastTickSecRef.current = -1;
      return;
    }

    if (state.soundMode === 'rain') {
      startAmbientRain();
    } else {
      stopAmbientRain();
    }

    const sync = () => {
      const current = Date.now();
      setNowMs(current);
      const elapsed = computeElapsed(state, current);
      const wholeSec = Math.floor(elapsed);

      if (elapsed >= state.targetSec) {
        finalizeCompletion(state);
        return;
      }

      if (state.soundMode === 'tick' && wholeSec !== lastTickSecRef.current) {
        if (lastTickSecRef.current !== -1) {
          playSoftTick();
        }
        lastTickSecRef.current = wholeSec;
      }
    };

    sync();
    const id = window.setInterval(sync, 250);
    const onVisibility = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [finalizeCompletion, state]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAmbientRain();
    };
  }, []);

  const elapsedSec = computeElapsed(state, nowMs);
  const remainingSec = Math.max(0, state.targetSec - elapsedSec);
  const progress = state.targetSec > 0 ? Math.min(1, elapsedSec / state.targetSec) : 0;

  const start = useCallback(() => {
    const now = Date.now();
    const cur = stateRef.current;
    const resuming = cur.status === 'paused';
    setNowMs(now);
    setState((prev) => ({
      ...prev,
      status: 'running',
      startedAtMs: now,
      accumulatedSec: prev.status === 'paused' ? prev.accumulatedSec : 0,
      lastCompleted: null,
    }));

    if (isSignedIn) {
      if (resuming && isUuid(activeSessionIdRef.current)) {
        void syncApi.resumeStudySession(activeSessionIdRef.current).catch(() => {});
      } else {
        void syncApi
          .startStudySession(cur.mode, cur.targetSec)
          .then((created) => {
            activeSessionIdRef.current = created.id;
          })
          .catch(() => {});
      }
    }
  }, [isSignedIn]);

  const pause = useCallback(() => {
    const current = Date.now();
    setNowMs(current);
    setState((prev) => {
      if (prev.status !== 'running') return prev;
      return {
        ...prev,
        status: 'paused',
        startedAtMs: null,
        accumulatedSec: computeElapsed(prev, current),
      };
    });
    if (isSignedIn && isUuid(activeSessionIdRef.current)) {
      void syncApi.pauseStudySession(activeSessionIdRef.current).catch(() => {});
    }
  }, [isSignedIn]);

  const resume = useCallback(() => {
    const current = Date.now();
    setNowMs(current);
    setState((prev) => {
      if (prev.status !== 'paused') return prev;
      return {
        ...prev,
        status: 'running',
        startedAtMs: current,
      };
    });
    if (isSignedIn && isUuid(activeSessionIdRef.current)) {
      void syncApi.resumeStudySession(activeSessionIdRef.current).catch(() => {});
    }
  }, [isSignedIn]);

  const reset = useCallback(() => {
    stopAmbientRain();
    setNowMs(Date.now());
    const activeId = activeSessionIdRef.current;
    activeSessionIdRef.current = null;
    setState((prev) => ({
      ...prev,
      status: 'idle',
      startedAtMs: null,
      accumulatedSec: 0,
      lastCompleted: null,
    }));
    if (isSignedIn && isUuid(activeId)) {
      void syncApi.cancelStudySession(activeId).catch(() => {});
    }
  }, [isSignedIn]);

  const setDurationMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(180, Math.round(minutes)));
      stopAmbientRain();
      setNowMs(Date.now());
      const activeId = activeSessionIdRef.current;
      activeSessionIdRef.current = null;
      setState((prev) => ({
        ...prev,
        targetSec: clamped * 60,
        status: 'idle',
        startedAtMs: null,
        accumulatedSec: 0,
        lastCompleted: null,
      }));
      if (isSignedIn && isUuid(activeId)) {
        void syncApi.cancelStudySession(activeId).catch(() => {});
      }
    },
    [isSignedIn],
  );

  const setMode = useCallback((mode: FocusModeId) => {
    const def = FOCUS_MODES.find((m) => m.id === mode);
    if (!def) return;
    setState((prev) => {
      if (prev.status === 'running' || prev.status === 'paused') {
        // Keep active session running/paused while switching visual identity cleanly
        return { ...prev, mode };
      }
      return {
        ...prev,
        mode,
        targetSec: def.defaultMinutes * 60,
        status: 'idle',
        startedAtMs: null,
        accumulatedSec: 0,
        lastCompleted: null,
      };
    });
  }, []);

  const cycleSoundMode = useCallback(() => {
    setState((prev) => {
      const order: StudySoundMode[] = ['off', 'tick', 'rain'];
      const next = order[(order.indexOf(prev.soundMode) + 1) % order.length];
      return { ...prev, soundMode: next };
    });
  }, []);

  const setSoundMode = useCallback((soundMode: StudySoundMode) => {
    setState((prev) => ({ ...prev, soundMode }));
  }, []);

  const todayIST = getTodayIST();
  const todayStats = useMemo(() => {
    const todaysSessions = state.sessions.filter((s) => s.dateIST === todayIST);
    const completedSec = todaysSessions.reduce((sum, s) => sum + s.durationSec, 0);
    const activeSec =
      state.status === 'running' || state.status === 'paused' ? elapsedSec : 0;
    const totalTodaySec = completedSec + activeSec;
    const goalSec = state.dailyGoalMin * 60;
    const goalPct = goalSec > 0 ? Math.min(100, Math.round((totalTodaySec / goalSec) * 100)) : 0;
    return {
      completedCount: todaysSessions.length,
      completedSec,
      totalTodaySec,
      goalSec,
      goalMin: state.dailyGoalMin,
      goalPct,
    };
  }, [elapsedSec, state.dailyGoalMin, state.sessions, state.status, todayIST]);

  const activeMode = useMemo(
    () => FOCUS_MODES.find((m) => m.id === state.mode) ?? FOCUS_MODES[1],
    [state.mode],
  );

  return {
    mode: state.mode,
    activeMode,
    status: state.status,
    running: state.status === 'running',
    paused: state.status === 'paused',
    completed: state.status === 'completed',
    targetSec: state.targetSec,
    targetMin: Math.round(state.targetSec / 60),
    elapsedSec,
    remainingSec,
    progress,
    soundMode: state.soundMode,
    lastCompleted: state.lastCompleted,
    sessions: state.sessions,
    todayStats,
    focusOverlayOpen,
    setFocusOverlayOpen,
    start,
    pause,
    resume,
    reset,
    setMode,
    setDurationMinutes,
    cycleSoundMode,
    setSoundMode,
  };
}
