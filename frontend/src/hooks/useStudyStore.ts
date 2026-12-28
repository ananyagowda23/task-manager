import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isUuid, slugify, syncApi } from '../lib/syncService';
import {
  LEGACY_MILESTONE_TOPIC_MAP,
  STUDY_ROADMAP_TRACKS,
  TOPIC_BY_ID,
} from '../data/studyRoadmapSeed';
import { getTopicRichDetail } from '../data/studyTopicDetails';
import {
  TRACK_THEMES,
  type AiRadarCategory,
  type AiRadarItem,
  type DailyStudyGoal,
  type LegacyMigrationSummary,
  type RoadmapTopicSeed,
  type RoadmapTrackSeed,
  type StudyHubState,
  type TopicProgressRecord,
  type TopicStatus,
  type TrackId,
} from '../types/study';
import type { StudySessionRecord } from './useStudyTimer';
import { addDays, getLastNDaysIST, getTodayIST } from '../utils/dateIST';

const STORAGE_KEY = 'ananyas-room-study-hub-v1';
const LEGACY_ROADMAP_KEY = 'ananyas-room-roadmap-v1';

interface LegacyTopicRaw {
  name?: string;
  progress?: number;
  notes?: string;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readLegacyMigration(): {
  summary: LegacyMigrationSummary | null;
  seededProgress: Record<string, TopicProgressRecord>;
} {
  try {
    const raw = window.localStorage.getItem(LEGACY_ROADMAP_KEY);
    if (!raw) return { summary: null, seededProgress: {} };
    const parsed = JSON.parse(raw) as LegacyTopicRaw[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { summary: null, seededProgress: {} };
    }

    const now = new Date().toISOString();
    const seededProgress: Record<string, TopicProgressRecord> = {};
    const topics: { name: string; progress: number; notes: string }[] = [];

    for (const item of parsed) {
      if (!item || typeof item.name !== 'string') continue;
      const progress =
        typeof item.progress === 'number'
          ? Math.max(0, Math.min(100, Math.round(item.progress)))
          : 0;
      const notes = typeof item.notes === 'string' ? item.notes : '';
      topics.push({ name: item.name, progress, notes });

      const mappedId = LEGACY_MILESTONE_TOPIC_MAP[item.name];
      if (!mappedId) continue;

      const status: TopicStatus =
        progress >= 100 ? 'completed' : progress > 0 ? 'learning' : 'not-started';

      seededProgress[mappedId] = {
        status,
        notes: notes
          ? notes
          : progress > 0
            ? `Migrated from previous Roadmap (${progress}%).`
            : '',
        userLinks: [],
        completedAt: progress >= 100 ? now : null,
        updatedAt: now,
      };
    }

    if (topics.length === 0) return { summary: null, seededProgress: {} };
    return {
      summary: { migratedAt: now, topics },
      seededProgress,
    };
  } catch {
    return { summary: null, seededProgress: {} };
  }
}

function createEmptyProgress(): TopicProgressRecord {
  return {
    status: 'not-started',
    notes: '',
    userLinks: [],
    completedSubtopics: [],
    completedAt: null,
    updatedAt: null,
  };
}

function normalizeLoadedProgress(raw: Record<string, TopicProgressRecord>): Record<string, TopicProgressRecord> {
  const out: Record<string, TopicProgressRecord> = {};
  for (const [id, rec] of Object.entries(raw)) {
    if (!rec || typeof rec !== 'object') continue;
    const rawStatus = rec.status as string;
    const status: TopicStatus =
      rawStatus === 'revisit'
        ? 'practising'
        : rawStatus === 'learning' || rawStatus === 'practising' || rawStatus === 'completed'
          ? rawStatus
          : 'not-started';
    out[id] = {
      ...rec,
      status,
      completedSubtopics: Array.isArray(rec.completedSubtopics) ? rec.completedSubtopics : [],
      customSubtopics: Array.isArray(rec.customSubtopics) ? rec.customSubtopics : undefined,
      userLinks: Array.isArray(rec.userLinks) ? rec.userLinks : [],
      notes: typeof rec.notes === 'string' ? rec.notes : '',
    };
  }
  return out;
}

function loadStudyHubState(): StudyHubState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudyHubState>;
      return {
        version: 1,
        topicProgress:
          parsed.topicProgress && typeof parsed.topicProgress === 'object'
            ? normalizeLoadedProgress(parsed.topicProgress)
            : {},
        customTracks: Array.isArray(parsed.customTracks) ? parsed.customTracks : [],
        trackOverrides:
          parsed.trackOverrides && typeof parsed.trackOverrides === 'object'
            ? parsed.trackOverrides
            : {},
        hiddenTrackIds: Array.isArray(parsed.hiddenTrackIds) ? parsed.hiddenTrackIds : [],
        customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
        topicOverrides:
          parsed.topicOverrides && typeof parsed.topicOverrides === 'object'
            ? parsed.topicOverrides
            : {},
        hiddenTopicIds: Array.isArray(parsed.hiddenTopicIds) ? parsed.hiddenTopicIds : [],
        topicOrderByTrack:
          parsed.topicOrderByTrack && typeof parsed.topicOrderByTrack === 'object'
            ? parsed.topicOrderByTrack
            : {},
        dailyGoals: Array.isArray(parsed.dailyGoals) ? parsed.dailyGoals : [],
        dailyTargetMinutes:
          typeof parsed.dailyTargetMinutes === 'number' && parsed.dailyTargetMinutes >= 15
            ? Math.min(600, Math.round(parsed.dailyTargetMinutes))
            : 120,
        radarItems: Array.isArray(parsed.radarItems) ? parsed.radarItems : [],
        radarLastUpdatedAt:
          typeof parsed.radarLastUpdatedAt === 'string' ? parsed.radarLastUpdatedAt : null,
        legacyMigration: parsed.legacyMigration ?? null,
      };
    }
  } catch {
    // Fall through to fresh initialization + legacy migration
  }

  const { summary, seededProgress } = readLegacyMigration();
  return {
    version: 1,
    topicProgress: seededProgress,
    customTracks: [],
    trackOverrides: {},
    hiddenTrackIds: [],
    customTopics: [],
    topicOverrides: {},
    hiddenTopicIds: [],
    topicOrderByTrack: {},
    dailyGoals: [],
    dailyTargetMinutes: 120,
    radarItems: [], // Zero fabricated news items
    radarLastUpdatedAt: null,
    legacyMigration: summary,
  };
}

export interface TrackStats {
  trackId: TrackId;
  total: number;
  completed: number;
  learning: number;
  practising: number;
  notStarted: number;
  subtopicsCompleted: number;
  subtopicsTotal: number;
  pct: number; // Calculated from actual completed subtopics
  totalHours: number;
  remainingHours: number;
  prereqsMet: boolean;
  nextTopic: RoadmapTopicSeed | null;
  capstoneUnlocked: boolean;
}

interface UseStudyStoreOptions {
  sessions: StudySessionRecord[];
  activeElapsedSec: number;
  onTopicStatusChange?: (
    topic: RoadmapTopicSeed,
    nextStatus: TopicStatus,
    trackCompleted: boolean,
  ) => void;
  onDailyGoalComplete?: (goal: DailyStudyGoal, allDone: boolean) => void;
}

export function useStudyStore({
  sessions,
  activeElapsedSec,
  onTopicStatusChange,
  onDailyGoalComplete,
}: UseStudyStoreOptions) {
  const { user, session } = useAuth();
  const [state, setState] = useState<StudyHubState>(() => loadStudyHubState());
  const stateRef = useRef<StudyHubState>(state);
  stateRef.current = state;
  const isSignedIn = Boolean(user && session?.access_token);
  const hydratedUserRef = useRef<string | null>(null);
  const trackSlugToUuidRef = useRef<Map<string, string>>(new Map());
  const trackUuidToSlugRef = useRef<Map<string, string>>(new Map());
  const topicSlugToUuidRef = useRef<Map<string, string>>(new Map());
  const topicUuidToSlugRef = useRef<Map<string, string>>(new Map());
  const todayIST = getTodayIST();

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private mode
    }
  }, [state]);

  // Hydrate shared + custom tracks, topics, and user progress from backend when signed in
  useEffect(() => {
    if (!isSignedIn || !user) {
      hydratedUserRef.current = null;
      return;
    }
    if (hydratedUserRef.current === user.id) return;
    hydratedUserRef.current = user.id;

    let cancelled = false;
    void (async () => {
      try {
        const [cloudTracks, cloudTopics, cloudProgress] = await Promise.all([
          syncApi.listRoadmapTracks(),
          syncApi.listRoadmapTopics(),
          syncApi.listRoadmapProgress(),
        ]);
        if (cancelled) return;

        const trSlugToId = new Map<string, string>();
        const trIdToSlug = new Map<string, string>();
        const extraCustomTracks: RoadmapTrackSeed[] = [];

        for (const tr of cloudTracks) {
          trSlugToId.set(tr.slug, tr.id);
          trIdToSlug.set(tr.id, tr.slug);
          if (tr.is_custom) {
            const theme = TRACK_THEMES.find((t) => t.id === tr.theme_id) ?? TRACK_THEMES[1];
            extraCustomTracks.push({
              id: tr.slug,
              number: tr.number_label,
              title: tr.title,
              shortTitle: tr.short_title,
              tagline: '',
              accent: theme.accent,
              surface: theme.surface,
              border: theme.border,
              textColor: theme.textColor,
              prerequisites: [],
              capstoneProject: {
                title: `${tr.title} mini project`,
                description: '',
                unlockRatio: 0.7,
              },
              topics: [],
            });
          }
        }

        const tpSlugToId = new Map<string, string>();
        const tpIdToSlug = new Map<string, string>();
        const extraCustomTopics: RoadmapTopicSeed[] = [];

        for (const tp of cloudTopics) {
          tpSlugToId.set(tp.slug, tp.id);
          tpIdToSlug.set(tp.id, tp.slug);
          if (tp.is_custom) {
            const trackSlug = trIdToSlug.get(tp.track_id) ?? tp.track_id;
            extraCustomTopics.push({
              id: tp.slug,
              trackId: trackSlug,
              order: tp.display_order,
              title: tp.title,
              description:
                tp.description ||
                'Your custom topic — edit details or add checklist concepts anytime.',
              tier: tp.tier,
              level: tp.level,
              estimatedHours: Number(tp.estimated_hours) || 4,
              subtopics: Array.isArray(tp.default_subtopics) ? tp.default_subtopics : [],
              resources: [],
            });
          }
        }

        trackSlugToUuidRef.current = trSlugToId;
        trackUuidToSlugRef.current = trIdToSlug;
        topicSlugToUuidRef.current = tpSlugToId;
        topicUuidToSlugRef.current = tpIdToSlug;

        const mergedProgress: Record<string, TopicProgressRecord> = {
          ...stateRef.current.topicProgress,
        };
        for (const p of cloudProgress) {
          const slug = tpIdToSlug.get(p.topic_id) ?? p.topic_id;
          mergedProgress[slug] = {
            status: p.status,
            notes: p.notes ?? '',
            userLinks: Array.isArray(p.user_links) ? p.user_links : [],
            completedSubtopics: Array.isArray(p.completed_subtopics) ? p.completed_subtopics : [],
            customSubtopics: Array.isArray(p.custom_subtopics) ? p.custom_subtopics : undefined,
            completedAt: p.completed_at,
            updatedAt: p.updated_at,
          };
        }

        if (!cancelled) {
          setState((prev) => {
            const curTracks = prev.customTracks ?? [];
            const curTopics = prev.customTopics ?? [];
            const seenTrackIds = new Set(curTracks.map((t) => t.id));
            const seenTopicIds = new Set(curTopics.map((t) => t.id));
            return {
              ...prev,
              topicProgress: mergedProgress,
              customTracks: [
                ...curTracks,
                ...extraCustomTracks.filter((t) => !seenTrackIds.has(t.id)),
              ],
              customTopics: [
                ...curTopics,
                ...extraCustomTopics.filter((t) => !seenTopicIds.has(t.id)),
              ],
            };
          });
        }
      } catch {
        hydratedUserRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user]);

  const pushTopicProgress = useCallback(
    (topicId: string, rec: TopicProgressRecord) => {
      if (!isSignedIn) return;
      const uuid =
        topicSlugToUuidRef.current.get(topicId) ?? (isUuid(topicId) ? topicId : undefined);
      if (!uuid) return;
      void syncApi
        .upsertTopicProgress(uuid, {
          status: rec.status,
          completed_subtopics: rec.completedSubtopics ?? [],
          custom_subtopics: rec.customSubtopics ?? null,
          notes: rec.notes || null,
          user_links: rec.userLinks ?? [],
        })
        .catch(() => {});
    },
    [isSignedIn],
  );

  const customTracks = useMemo(() => state.customTracks ?? [], [state.customTracks]);
  const hiddenTrackSet = useMemo(() => new Set(state.hiddenTrackIds ?? []), [state.hiddenTrackIds]);

  const allActiveTracks = useMemo<RoadmapTrackSeed[]>(() => {
    const overrides = state.trackOverrides ?? {};
    return [...STUDY_ROADMAP_TRACKS, ...customTracks]
      .filter((tr) => !hiddenTrackSet.has(tr.id))
      .map((tr, i) => {
        const ov = overrides[tr.id];
        const theme = ov?.themeId ? TRACK_THEMES.find((t) => t.id === ov.themeId) : null;
        return {
          ...tr,
          number: String(i + 1).padStart(2, '0'),
          title: ov?.title ?? tr.title,
          shortTitle: ov?.shortTitle ?? ov?.title ?? tr.shortTitle,
          accent: theme?.accent ?? tr.accent,
          surface: theme?.surface ?? tr.surface,
          border: theme?.border ?? tr.border,
          textColor: theme?.textColor ?? tr.textColor,
        };
      });
  }, [customTracks, hiddenTrackSet, state.trackOverrides]);

  const activeTrackById = useMemo(
    () => Object.fromEntries(allActiveTracks.map((tr) => [tr.id, tr])) as Record<string, RoadmapTrackSeed>,
    [allActiveTracks],
  );

  const customTopics = useMemo(() => state.customTopics ?? [], [state.customTopics]);
  const hiddenSet = useMemo(() => new Set(state.hiddenTopicIds ?? []), [state.hiddenTopicIds]);

  const getTopicsForTrack = useCallback(
    (trackId: TrackId): RoadmapTopicSeed[] => {
      const track = STUDY_ROADMAP_TRACKS.find((t) => t.id === trackId);
      const overrides = state.topicOverrides ?? {};
      const merged = [
        ...(track?.topics ?? []),
        ...customTopics.filter((t) => t.trackId === trackId),
      ]
        .filter((t) => !hiddenSet.has(t.id))
        .map((t) => {
          const ov = overrides[t.id];
          if (!ov) return t;
          return {
            ...t,
            title: ov.title ?? t.title,
            description: ov.description ?? t.description,
            estimatedHours:
              typeof ov.estimatedHours === 'number' ? ov.estimatedHours : t.estimatedHours,
          };
        });

      const savedOrder = state.topicOrderByTrack?.[trackId];
      if (!savedOrder || savedOrder.length === 0) return merged;
      const rank = new Map(savedOrder.map((id, i) => [id, i]));
      return [...merged].sort(
        (a, b) => (rank.get(a.id) ?? 9999 + a.order) - (rank.get(b.id) ?? 9999 + b.order),
      );
    },
    [customTopics, hiddenSet, state.topicOrderByTrack, state.topicOverrides],
  );

  const topicsByTrack = useMemo(() => {
    const out = {} as Record<TrackId, RoadmapTopicSeed[]>;
    for (const tr of allActiveTracks) {
      out[tr.id] = getTopicsForTrack(tr.id);
    }
    return out;
  }, [allActiveTracks, getTopicsForTrack]);

  const allActiveTopics = useMemo(
    () => allActiveTracks.flatMap((tr) => topicsByTrack[tr.id] ?? []),
    [allActiveTracks, topicsByTrack],
  );

  const activeTopicById = useMemo(
    () => Object.fromEntries(allActiveTopics.map((t) => [t.id, t])) as Record<string, RoadmapTopicSeed>,
    [allActiveTopics],
  );

  const findTopic = useCallback(
    (topicId: string): RoadmapTopicSeed | undefined => activeTopicById[topicId] ?? TOPIC_BY_ID[topicId],
    [activeTopicById],
  );

  const getTopicRecord = useCallback(
    (topicId: string): TopicProgressRecord => state.topicProgress[topicId] ?? createEmptyProgress(),
    [state.topicProgress],
  );

  const addCustomTrack = useCallback(
    (input: { title: string; themeId?: string }): RoadmapTrackSeed | null => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return null;
      const theme = TRACK_THEMES.find((t) => t.id === input.themeId) ?? TRACK_THEMES[1];
      const newTrack: RoadmapTrackSeed = {
        id: makeId('track'),
        number: String(allActiveTracks.length + 1).padStart(2, '0'),
        title: cleanTitle,
        shortTitle: cleanTitle,
        tagline: '',
        accent: theme.accent,
        surface: theme.surface,
        border: theme.border,
        textColor: theme.textColor,
        prerequisites: [],
        capstoneProject: {
          title: `${cleanTitle} mini project`,
          description: '',
          unlockRatio: 0.7,
        },
        topics: [],
      };
      setState((prev) => ({
        ...prev,
        customTracks: [...(prev.customTracks ?? []), newTrack],
      }));
      if (isSignedIn) {
        void syncApi
          .createRoadmapTrack({
            slug: newTrack.id,
            number_label: newTrack.number,
            title: newTrack.title,
            short_title: newTrack.shortTitle,
            theme_id: input.themeId ?? 'sky',
            display_order: allActiveTracks.length + 1,
          })
          .then((created) => {
            trackSlugToUuidRef.current.set(created.slug, created.id);
            trackUuidToSlugRef.current.set(created.id, created.slug);
          })
          .catch(() => {});
      }
      return newTrack;
    },
    [allActiveTracks.length, isSignedIn],
  );

  const updateTrackMeta = useCallback(
    (trackId: TrackId, patch: { title?: string; themeId?: string }) => {
      const cleanTitle = patch.title !== undefined ? patch.title.trim() : undefined;
      if (patch.title !== undefined && !cleanTitle) return;
      const theme = patch.themeId ? TRACK_THEMES.find((t) => t.id === patch.themeId) : null;

      setState((prev) => {
        const isCustom = (prev.customTracks ?? []).some((tr) => tr.id === trackId);
        if (isCustom) {
          return {
            ...prev,
            customTracks: (prev.customTracks ?? []).map((tr) =>
              tr.id === trackId
                ? {
                    ...tr,
                    title: cleanTitle ?? tr.title,
                    shortTitle: cleanTitle ?? tr.shortTitle,
                    accent: theme?.accent ?? tr.accent,
                    surface: theme?.surface ?? tr.surface,
                    border: theme?.border ?? tr.border,
                    textColor: theme?.textColor ?? tr.textColor,
                  }
                : tr,
            ),
          };
        }
        const curOv = prev.trackOverrides?.[trackId] ?? {};
        return {
          ...prev,
          trackOverrides: {
            ...(prev.trackOverrides ?? {}),
            [trackId]: {
              ...curOv,
              ...(cleanTitle !== undefined ? { title: cleanTitle, shortTitle: cleanTitle } : {}),
              ...(patch.themeId ? { themeId: patch.themeId } : {}),
            },
          },
        };
      });
    },
    [],
  );

  const deleteTrack = useCallback(
    (trackId: TrackId) => {
      const isCustom = (stateRef.current.customTracks ?? []).some((tr) => tr.id === trackId);
      setState((prev) => {
        const customMatch = (prev.customTracks ?? []).some((tr) => tr.id === trackId);
        if (customMatch) {
          return {
            ...prev,
            customTracks: (prev.customTracks ?? []).filter((tr) => tr.id !== trackId),
            customTopics: (prev.customTopics ?? []).filter((t) => t.trackId !== trackId),
          };
        }
        const hidden = prev.hiddenTrackIds ?? [];
        if (hidden.includes(trackId)) return prev;
        return {
          ...prev,
          hiddenTrackIds: [...hidden, trackId],
        };
      });
      if (isSignedIn && isCustom) {
        const uuid =
          trackSlugToUuidRef.current.get(trackId) ?? (isUuid(trackId) ? trackId : undefined);
        if (uuid) {
          void syncApi.deleteRoadmapTrack(uuid).catch(() => {});
        }
      }
    },
    [isSignedIn],
  );

  const resetTracks = useCallback(() => {
    setState((prev) => ({
      ...prev,
      trackOverrides: {},
      hiddenTrackIds: [],
    }));
  }, []);

  const isTracksCustomized = useMemo(() => {
    return (
      (state.hiddenTrackIds?.length ?? 0) > 0 ||
      Object.keys(state.trackOverrides ?? {}).length > 0
    );
  }, [state.hiddenTrackIds, state.trackOverrides]);

  const addCustomTopic = useCallback(
    (input: {
      trackId: TrackId;
      title: string;
      estimatedHours?: number;
      description?: string;
      initialSubtopics?: string[];
    }): RoadmapTopicSeed | null => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return null;
      const existing = topicsByTrack[input.trackId] ?? [];
      const newTopic: RoadmapTopicSeed = {
        id: makeId('topic'),
        trackId: input.trackId,
        order: existing.length + 1,
        title: cleanTitle,
        description: input.description?.trim() || 'Your custom topic — edit details or add checklist concepts anytime.',
        tier: 'job-ready',
        level: 'intermediate',
        estimatedHours:
          typeof input.estimatedHours === 'number' && input.estimatedHours > 0
            ? Math.min(200, Math.round(input.estimatedHours))
            : 4,
        subtopics: (input.initialSubtopics ?? []).map((s) => s.trim()).filter(Boolean),
        resources: [],
      };
      setState((prev) => ({
        ...prev,
        customTopics: [...(prev.customTopics ?? []), newTopic],
      }));
      if (isSignedIn) {
        const trackUuid =
          trackSlugToUuidRef.current.get(input.trackId) ??
          (isUuid(input.trackId) ? input.trackId : undefined);
        if (trackUuid) {
          void syncApi
            .createRoadmapTopic({
              track_id: trackUuid,
              slug: `${slugify(newTopic.title)}-${Date.now().toString(36).slice(-4)}`,
              title: newTopic.title,
              description: newTopic.description,
              tier: newTopic.tier,
              level: newTopic.level,
              estimated_hours: newTopic.estimatedHours,
              default_subtopics: newTopic.subtopics,
              display_order: newTopic.order,
            })
            .then((created) => {
              topicSlugToUuidRef.current.set(newTopic.id, created.id);
              topicSlugToUuidRef.current.set(created.slug, created.id);
              topicUuidToSlugRef.current.set(created.id, newTopic.id);
            })
            .catch(() => {});
        }
      }
      return newTopic;
    },
    [isSignedIn, topicsByTrack],
  );

  const updateTopicMeta = useCallback(
    (
      topicId: string,
      patch: { title?: string; description?: string; estimatedHours?: number },
    ) => {
      const cleanTitle = patch.title !== undefined ? patch.title.trim() : undefined;
      if (patch.title !== undefined && !cleanTitle) return;
      setState((prev) => {
        const isCustom = (prev.customTopics ?? []).some((t) => t.id === topicId);
        if (isCustom) {
          return {
            ...prev,
            customTopics: (prev.customTopics ?? []).map((t) =>
              t.id === topicId
                ? {
                    ...t,
                    title: cleanTitle ?? t.title,
                    description: patch.description ?? t.description,
                    estimatedHours:
                      typeof patch.estimatedHours === 'number' && patch.estimatedHours > 0
                        ? Math.min(200, Math.round(patch.estimatedHours))
                        : t.estimatedHours,
                  }
                : t,
            ),
          };
        }
        const curOv = prev.topicOverrides?.[topicId] ?? {};
        return {
          ...prev,
          topicOverrides: {
            ...(prev.topicOverrides ?? {}),
            [topicId]: {
              ...curOv,
              ...(cleanTitle !== undefined ? { title: cleanTitle } : {}),
              ...(patch.description !== undefined ? { description: patch.description } : {}),
              ...(typeof patch.estimatedHours === 'number' && patch.estimatedHours > 0
                ? { estimatedHours: Math.min(200, Math.round(patch.estimatedHours)) }
                : {}),
            },
          },
        };
      });
    },
    [findTopic],
  );

  const deleteTopic = useCallback(
    (topicId: string) => {
      const isCustom = (stateRef.current.customTopics ?? []).some((t) => t.id === topicId);
      setState((prev) => {
        const customMatch = (prev.customTopics ?? []).some((t) => t.id === topicId);
        if (customMatch) {
          return {
            ...prev,
            customTopics: (prev.customTopics ?? []).filter((t) => t.id !== topicId),
          };
        }
        const hidden = prev.hiddenTopicIds ?? [];
        if (hidden.includes(topicId)) return prev;
        return {
          ...prev,
          hiddenTopicIds: [...hidden, topicId],
        };
      });
      if (isSignedIn && isCustom) {
        const uuid =
          topicSlugToUuidRef.current.get(topicId) ?? (isUuid(topicId) ? topicId : undefined);
        if (uuid) {
          void syncApi.deleteRoadmapTopic(uuid).catch(() => {});
        }
      }
    },
    [isSignedIn],
  );

  const moveTopicInTrack = useCallback(
    (trackId: TrackId, topicId: string, direction: -1 | 1) => {
      const current = topicsByTrack[trackId] ?? [];
      const idx = current.findIndex((t) => t.id === topicId);
      const swapIdx = idx + direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= current.length) return;
      const ids = current.map((t) => t.id);
      const tmp = ids[idx];
      ids[idx] = ids[swapIdx];
      ids[swapIdx] = tmp;
      setState((prev) => ({
        ...prev,
        topicOrderByTrack: { ...(prev.topicOrderByTrack ?? {}), [trackId]: ids },
      }));
    },
    [topicsByTrack],
  );

  const resetTrackTopics = useCallback((trackId: TrackId) => {
    const track = STUDY_ROADMAP_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    const seedIds = new Set(track.topics.map((t) => t.id));
    setState((prev) => {
      const nextOverrides = { ...(prev.topicOverrides ?? {}) };
      for (const id of seedIds) delete nextOverrides[id];
      const nextOrder = { ...(prev.topicOrderByTrack ?? {}) };
      delete nextOrder[trackId];
      return {
        ...prev,
        topicOverrides: nextOverrides,
        topicOrderByTrack: nextOrder,
        hiddenTopicIds: (prev.hiddenTopicIds ?? []).filter((id) => !seedIds.has(id)),
      };
    });
  }, []);

  const isTrackTopicsCustomized = useCallback(
    (trackId: TrackId): boolean => {
      const track = STUDY_ROADMAP_TRACKS.find((t) => t.id === trackId);
      if (!track) return false;
      const seedIds = new Set(track.topics.map((t) => t.id));
      const hasHidden = (state.hiddenTopicIds ?? []).some((id) => seedIds.has(id));
      const hasOverride = Object.keys(state.topicOverrides ?? {}).some((id) => seedIds.has(id));
      const hasOrder = Boolean(state.topicOrderByTrack?.[trackId]?.length);
      return hasHidden || hasOverride || hasOrder;
    },
    [state.hiddenTopicIds, state.topicOrderByTrack, state.topicOverrides],
  );

  const setTopicStatus = useCallback(
    (topicId: string, nextStatus: TopicStatus) => {
      const topic = findTopic(topicId);
      if (!topic) return;
      const cur = state.topicProgress[topicId] ?? createEmptyProgress();
      if (cur.status === nextStatus) return;

      const now = new Date().toISOString();
      const nextRecord: TopicProgressRecord = {
        ...cur,
        status: nextStatus,
        completedAt: nextStatus === 'completed' ? cur.completedAt ?? now : null,
        updatedAt: now,
      };
      const nextProgress = { ...state.topicProgress, [topicId]: nextRecord };

      let trackCompleted = false;
      if (nextStatus === 'completed') {
        const trackTopics = topicsByTrack[topic.trackId] ?? [];
        trackCompleted =
          trackTopics.length > 0 &&
          trackTopics.every((t) => (nextProgress[t.id]?.status ?? 'not-started') === 'completed');
      }

      setState((prev) => ({
        ...prev,
        topicProgress: { ...prev.topicProgress, [topicId]: nextRecord },
      }));
      pushTopicProgress(topicId, nextRecord);

      onTopicStatusChange?.(topic, nextStatus, trackCompleted);
    },
    [findTopic, onTopicStatusChange, pushTopicProgress, state.topicProgress, topicsByTrack],
  );

  const updateTopicNotes = useCallback(
    (topicId: string, notes: string) => {
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const nextRec: TopicProgressRecord = { ...cur, notes, updatedAt: now };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [pushTopicProgress],
  );

  const addTopicLink = useCallback(
    (topicId: string, rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (!trimmed) return;
      const safeUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      if (cur.userLinks.includes(safeUrl)) return;
      const nextRec: TopicProgressRecord = {
        ...cur,
        userLinks: [...cur.userLinks, safeUrl],
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [pushTopicProgress],
  );

  const getTopicSubtopics = useCallback(
    (topicId: string): string[] => {
      const topic = findTopic(topicId);
      if (!topic) return [];
      const rec = state.topicProgress[topicId];
      return Array.isArray(rec?.customSubtopics) ? rec.customSubtopics : topic.subtopics;
    },
    [findTopic, state.topicProgress],
  );

  const toggleTopicSubtopic = useCallback(
    (topicId: string, subtopic: string) => {
      const topic = findTopic(topicId);
      if (!topic) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const activeList = Array.isArray(cur.customSubtopics) ? cur.customSubtopics : topic.subtopics;
      const existing = Array.isArray(cur.completedSubtopics) ? cur.completedSubtopics : [];
      const has = existing.includes(subtopic);
      const nextSubtopics = has
        ? existing.filter((s) => s !== subtopic)
        : [...existing, subtopic].filter((s) => activeList.includes(s));

      // Rule: a topic only counts as 'completed' when explicitly marked completed.
      // Checking a subtopic gently promotes 'not-started' -> 'learning'.
      const nextStatus: TopicStatus =
        cur.status === 'not-started' && nextSubtopics.length > 0 ? 'learning' : cur.status;

      const nextRecord: TopicProgressRecord = {
        ...cur,
        status: nextStatus,
        completedSubtopics: nextSubtopics,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        topicProgress: { ...prev.topicProgress, [topicId]: nextRecord },
      }));
      pushTopicProgress(topicId, nextRecord);
    },
    [findTopic, pushTopicProgress],
  );

  const addTopicSubtopic = useCallback(
    (topicId: string, label: string) => {
      const topic = findTopic(topicId);
      const clean = label.trim();
      if (!topic || !clean) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const activeList = Array.isArray(cur.customSubtopics) ? cur.customSubtopics : topic.subtopics;
      if (activeList.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
      const nextRec: TopicProgressRecord = {
        ...cur,
        customSubtopics: [...activeList, clean],
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [findTopic, pushTopicProgress],
  );

  const renameTopicSubtopic = useCallback(
    (topicId: string, oldLabel: string, newLabel: string) => {
      const topic = findTopic(topicId);
      const clean = newLabel.trim();
      if (!topic || !clean || clean === oldLabel) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const activeList = Array.isArray(cur.customSubtopics) ? cur.customSubtopics : topic.subtopics;
      if (activeList.some((s) => s !== oldLabel && s.toLowerCase() === clean.toLowerCase())) {
        return;
      }
      const nextRec: TopicProgressRecord = {
        ...cur,
        customSubtopics: activeList.map((s) => (s === oldLabel ? clean : s)),
        completedSubtopics: (cur.completedSubtopics ?? []).map((s) =>
          s === oldLabel ? clean : s,
        ),
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [findTopic, pushTopicProgress],
  );

  const removeTopicSubtopic = useCallback(
    (topicId: string, label: string) => {
      const topic = findTopic(topicId);
      if (!topic) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const activeList = Array.isArray(cur.customSubtopics) ? cur.customSubtopics : topic.subtopics;
      const nextRec: TopicProgressRecord = {
        ...cur,
        customSubtopics: activeList.filter((s) => s !== label),
        completedSubtopics: (cur.completedSubtopics ?? []).filter((s) => s !== label),
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [findTopic, pushTopicProgress],
  );

  const moveTopicSubtopic = useCallback(
    (topicId: string, label: string, direction: -1 | 1) => {
      const topic = findTopic(topicId);
      if (!topic) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const activeList = [
        ...(Array.isArray(cur.customSubtopics) ? cur.customSubtopics : topic.subtopics),
      ];
      const idx = activeList.indexOf(label);
      const swapIdx = idx + direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= activeList.length) return;
      const tmp = activeList[idx];
      activeList[idx] = activeList[swapIdx];
      activeList[swapIdx] = tmp;
      const nextRec: TopicProgressRecord = {
        ...cur,
        customSubtopics: activeList,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [findTopic, pushTopicProgress],
  );

  const resetTopicSubtopics = useCallback(
    (topicId: string) => {
      const topic = findTopic(topicId);
      if (!topic) return;
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const nextRec: TopicProgressRecord = {
        ...cur,
        customSubtopics: undefined,
        completedSubtopics: (cur.completedSubtopics ?? []).filter((s) =>
          topic.subtopics.includes(s),
        ),
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [findTopic, pushTopicProgress],
  );

  const removeTopicLink = useCallback(
    (topicId: string, url: string) => {
      const now = new Date().toISOString();
      const cur = stateRef.current.topicProgress[topicId] ?? createEmptyProgress();
      const nextRec: TopicProgressRecord = {
        ...cur,
        userLinks: cur.userLinks.filter((u) => u !== url),
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: nextRec,
        },
      }));
      pushTopicProgress(topicId, nextRec);
    },
    [pushTopicProgress],
  );

  // ===== Today's Study Plan =====
  const addDailyGoal = useCallback(
    (input: {
      title: string;
      linkedTopicId?: string | null;
      syncToRoadmap?: boolean;
    }) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return;
      const linkedTopic = input.linkedTopicId ? findTopic(input.linkedTopicId) : null;
      const dateStr = getTodayIST();
      setState((prev) => {
        const todaysCount = prev.dailyGoals.filter((g) => g.dateIST === dateStr).length;
        const nextGoal: DailyStudyGoal = {
          id: makeId('goal'),
          dateIST: dateStr,
          title: cleanTitle,
          linkedTopicId: linkedTopic ? linkedTopic.id : null,
          linkedTrackId: linkedTopic ? linkedTopic.trackId : null,
          syncToRoadmap: Boolean(linkedTopic && input.syncToRoadmap),
          completed: false,
          subtasks: [],
          order: todaysCount,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, dailyGoals: [...prev.dailyGoals, nextGoal] };
      });
    },
    [findTopic],
  );

  const toggleDailyGoal = useCallback(
    (goalId: string) => {
      const target = state.dailyGoals.find((g) => g.id === goalId);
      if (!target) return;

      const nextCompleted = !target.completed;
      const nextGoals = state.dailyGoals.map((g) =>
        g.id === goalId ? { ...g, completed: nextCompleted } : g,
      );

      let completedGoal: DailyStudyGoal | null = null;
      let allDoneAfter = false;
      let topicToComplete: RoadmapTopicSeed | null = null;
      let trackCompleted = false;
      let nextTopicProgress = state.topicProgress;

      if (nextCompleted && target.syncToRoadmap && target.linkedTopicId) {
        const topic = findTopic(target.linkedTopicId);
        if (topic) {
          const curRec = state.topicProgress[topic.id] ?? createEmptyProgress();
          if (curRec.status !== 'completed') {
            const now = new Date().toISOString();
            nextTopicProgress = {
              ...state.topicProgress,
              [topic.id]: {
                ...curRec,
                status: 'completed',
                completedAt: now,
                updatedAt: now,
              },
            };
            topicToComplete = topic;
            const trackTopics = topicsByTrack[topic.trackId] ?? [];
            trackCompleted =
              trackTopics.length > 0 &&
              trackTopics.every((t) => (nextTopicProgress[t.id]?.status ?? 'not-started') === 'completed');
          }
        }
      }

      if (nextCompleted) {
        completedGoal = { ...target, completed: true };
        const todays = nextGoals.filter((g) => g.dateIST === target.dateIST);
        allDoneAfter = todays.length > 0 && todays.every((g) => g.completed);
      }

      setState((prev) => ({
        ...prev,
        dailyGoals: prev.dailyGoals.map((g) =>
          g.id === goalId ? { ...g, completed: nextCompleted } : g,
        ),
        topicProgress: topicToComplete
          ? { ...prev.topicProgress, [topicToComplete.id]: nextTopicProgress[topicToComplete.id] }
          : prev.topicProgress,
      }));

      if (completedGoal) onDailyGoalComplete?.(completedGoal, allDoneAfter);
      if (topicToComplete) {
        pushTopicProgress(topicToComplete.id, nextTopicProgress[topicToComplete.id]);
        onTopicStatusChange?.(topicToComplete, 'completed', trackCompleted);
      }
    },
    [
      findTopic,
      onDailyGoalComplete,
      onTopicStatusChange,
      pushTopicProgress,
      state.dailyGoals,
      state.topicProgress,
      topicsByTrack,
    ],
  );

  const toggleGoalSync = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === goalId && g.linkedTopicId ? { ...g, syncToRoadmap: !g.syncToRoadmap } : g,
      ),
    }));
  }, []);

  const removeDailyGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.filter((g) => g.id !== goalId),
    }));
  }, []);

  const reorderDailyGoals = useCallback((sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const dateStr = getTodayIST();
    setState((prev) => {
      const todays = prev.dailyGoals
        .filter((g) => g.dateIST === dateStr)
        .sort((a, b) => a.order - b.order);
      const from = todays.findIndex((g) => g.id === sourceId);
      const to = todays.findIndex((g) => g.id === targetId);
      if (from < 0 || to < 0) return prev;
      const reordered = [...todays];
      const [moved] = reordered.splice(from, 1);
      reordered.splice(to, 0, moved);
      const orderMap = new Map(reordered.map((g, i) => [g.id, i]));
      return {
        ...prev,
        dailyGoals: prev.dailyGoals.map((g) =>
          orderMap.has(g.id) ? { ...g, order: orderMap.get(g.id)! } : g,
        ),
      };
    });
  }, []);

  const moveDailyGoal = useCallback((goalId: string, direction: -1 | 1) => {
    const dateStr = getTodayIST();
    setState((prev) => {
      const todays = prev.dailyGoals
        .filter((g) => g.dateIST === dateStr)
        .sort((a, b) => a.order - b.order);
      const idx = todays.findIndex((g) => g.id === goalId);
      const swapIdx = idx + direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= todays.length) return prev;
      const reordered = [...todays];
      const temp = reordered[idx];
      reordered[idx] = reordered[swapIdx];
      reordered[swapIdx] = temp;
      const orderMap = new Map(reordered.map((g, i) => [g.id, i]));
      return {
        ...prev,
        dailyGoals: prev.dailyGoals.map((g) =>
          orderMap.has(g.id) ? { ...g, order: orderMap.get(g.id)! } : g,
        ),
      };
    });
  }, []);

  const addSubtask = useCallback((goalId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              subtasks: [...g.subtasks, { id: makeId('sub'), title: clean, completed: false }],
            }
          : g,
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((goalId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              subtasks: g.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s,
              ),
            }
          : g,
      ),
    }));
  }, []);

  const removeSubtask = useCallback((goalId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: prev.dailyGoals.map((g) =>
        g.id === goalId
          ? { ...g, subtasks: g.subtasks.filter((s) => s.id !== subtaskId) }
          : g,
      ),
    }));
  }, []);

  const setDailyTargetMinutes = useCallback((minutes: number) => {
    const clamped = Math.max(15, Math.min(600, Math.round(minutes)));
    setState((prev) => ({ ...prev, dailyTargetMinutes: clamped }));
  }, []);

  // ===== AI Radar (User-saved real links only; feed stays gracefully empty until backend sync) =====
  const addUserRadarItem = useCallback(
    (input: {
      headline: string;
      summary: string;
      source: string;
      url: string;
      category: AiRadarCategory;
      publishedAt?: string;
    }) => {
      const headline = input.headline.trim();
      const rawUrl = input.url.trim();
      if (!headline || !rawUrl) return;
      const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const now = new Date().toISOString();
      const item: AiRadarItem = {
        id: makeId('radar'),
        headline,
        summary: input.summary.trim(),
        source: input.source.trim() || 'Saved link',
        publishedAt: input.publishedAt?.trim() || now,
        url: safeUrl,
        category: input.category,
        isUserSaved: true,
      };
      setState((prev) => ({
        ...prev,
        radarItems: [item, ...prev.radarItems],
        radarLastUpdatedAt: now,
      }));
    },
    [findTopic],
  );

  const removeRadarItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      radarItems: prev.radarItems.filter((item) => item.id !== id),
    }));
  }, []);

  // ===== Computed Track & Overall Stats (progress derived from actual completed subtopics) =====
  const trackStatsById = useMemo(() => {
    const map = {} as Record<TrackId, TrackStats>;

    for (const track of allActiveTracks) {
      const trackTopics = topicsByTrack[track.id] ?? [];
      let completed = 0;
      let learning = 0;
      let practising = 0;
      let subtopicsCompleted = 0;
      let subtopicsTotal = 0;
      let totalHours = 0;
      let remainingHours = 0;
      let firstLearning: RoadmapTopicSeed | null = null;
      let firstPractising: RoadmapTopicSeed | null = null;
      let firstNotStarted: RoadmapTopicSeed | null = null;

      for (const topic of trackTopics) {
        totalHours += topic.estimatedHours;
        const rec = state.topicProgress[topic.id];
        const st = rec?.status ?? 'not-started';
        const activeSubs = Array.isArray(rec?.customSubtopics) ? rec.customSubtopics : topic.subtopics;
        const doneSubs = (Array.isArray(rec?.completedSubtopics) ? rec.completedSubtopics : []).filter(
          (s) => activeSubs.includes(s),
        );
        subtopicsTotal += activeSubs.length;
        subtopicsCompleted += doneSubs.length;

        if (st === 'completed') {
          completed += 1;
        } else {
          remainingHours += topic.estimatedHours;
          if (st === 'learning') {
            learning += 1;
            if (!firstLearning) firstLearning = topic;
          } else if (st === 'practising') {
            practising += 1;
            if (!firstPractising) firstPractising = topic;
          } else if (!firstNotStarted) {
            firstNotStarted = topic;
          }
        }
      }

      const total = trackTopics.length;
      const pct =
        subtopicsTotal > 0 ? Math.round((subtopicsCompleted / subtopicsTotal) * 100) : 0;
      map[track.id] = {
        trackId: track.id,
        total,
        completed,
        learning,
        practising,
        notStarted: Math.max(0, total - completed - learning - practising),
        subtopicsCompleted,
        subtopicsTotal,
        pct,
        totalHours,
        remainingHours,
        prereqsMet: true,
        nextTopic: firstLearning ?? firstPractising ?? firstNotStarted,
        capstoneUnlocked: total > 0 && completed / total >= track.capstoneProject.unlockRatio,
      };
    }

    for (const track of allActiveTracks) {
      map[track.id].prereqsMet = track.prerequisites.every((pid) => (map[pid]?.pct ?? 0) >= 50);
    }

    return map;
  }, [allActiveTracks, state.topicProgress, topicsByTrack]);

  const continueLearningTopics = useMemo(() => {
    return allActiveTopics.filter((t) => {
      const st = state.topicProgress[t.id]?.status;
      return st === 'learning' || st === 'practising';
    });
  }, [allActiveTopics, state.topicProgress]);

  const nextRecommendedTopic = useMemo(() => {
    for (const track of allActiveTracks) {
      const trackTopics = topicsByTrack[track.id] ?? [];
      for (const topic of trackTopics) {
        const st = state.topicProgress[topic.id]?.status ?? 'not-started';
        if (st === 'completed' || st === 'learning' || st === 'practising') continue;
        const detail = getTopicRichDetail(topic, trackTopics);
        const reqsMet = detail.requiredPrereqs.every(
          (pid) => state.topicProgress[pid]?.status === 'completed',
        );
        if (reqsMet) return topic;
      }
    }
    return (
      allActiveTopics.find((t) => (state.topicProgress[t.id]?.status ?? 'not-started') !== 'completed') ??
      null
    );
  }, [allActiveTopics, allActiveTracks, state.topicProgress, topicsByTrack]);

  const overallStats = useMemo(() => {
    const totalTopics = allActiveTopics.length;
    let completedTopics = 0;
    let learningTopics = 0;
    let practisingTopics = 0;
    let subtopicsCompleted = 0;
    let subtopicsTotal = 0;
    let estimatedTotalHours = 0;

    for (const topic of allActiveTopics) {
      estimatedTotalHours += topic.estimatedHours;
      const rec = state.topicProgress[topic.id];
      const st = rec?.status ?? 'not-started';
      const activeSubs = Array.isArray(rec?.customSubtopics) ? rec.customSubtopics : topic.subtopics;
      const doneSubs = (Array.isArray(rec?.completedSubtopics) ? rec.completedSubtopics : []).filter(
        (s) => activeSubs.includes(s),
      );
      subtopicsTotal += activeSubs.length;
      subtopicsCompleted += doneSubs.length;

      if (st === 'completed') completedTopics += 1;
      else if (st === 'learning') learningTopics += 1;
      else if (st === 'practising') practisingTopics += 1;
    }

    const overallPct =
      subtopicsTotal > 0 ? Math.round((subtopicsCompleted / subtopicsTotal) * 100) : 0;

    // Total real logged hours from useStudyTimer sessions + live active timer
    const completedTimerSec = sessions.reduce((sum, s) => sum + s.durationSec, 0);
    const totalStudyHours = (completedTimerSec + activeElapsedSec) / 3600;

    // Current learning streak (IST days with a logged study session, completed topic, or completed daily goal)
    const activeDates = new Set<string>();
    for (const s of sessions) activeDates.add(s.dateIST);
    if (activeElapsedSec >= 60) activeDates.add(todayIST);
    for (const rec of Object.values(state.topicProgress)) {
      if (rec.completedAt) {
        activeDates.add(rec.completedAt.slice(0, 10));
      }
    }
    for (const g of state.dailyGoals) {
      if (g.completed) activeDates.add(g.dateIST);
    }

    let streakDays = 0;
    let cursor = activeDates.has(todayIST) ? todayIST : addDays(todayIST, -1);
    while (activeDates.has(cursor)) {
      streakDays += 1;
      cursor = addDays(cursor, -1);
    }

    const currentFocusTopic = continueLearningTopics[0] ?? nextRecommendedTopic;
    const nextIncompleteTrack = allActiveTracks.find(
      (tr) => trackStatsById[tr.id].completed < trackStatsById[tr.id].total,
    );

    const nextMilestone = nextIncompleteTrack
      ? {
          track: nextIncompleteTrack,
          stats: trackStatsById[nextIncompleteTrack.id],
          targetLabel: trackStatsById[nextIncompleteTrack.id].capstoneUnlocked
            ? `Finish ${nextIncompleteTrack.shortTitle}`
            : `Unlock "${nextIncompleteTrack.capstoneProject.title}"`,
        }
      : null;

    return {
      totalTopics,
      completedTopics,
      learningTopics,
      practisingTopics,
      subtopicsCompleted,
      subtopicsTotal,
      overallPct,
      estimatedTotalHours,
      totalStudyHours,
      completedSessionsCount: sessions.length,
      streakDays,
      currentFocusTopic,
      nextMilestone,
    };
  }, [activeElapsedSec, continueLearningTopics, nextRecommendedTopic, sessions, state.dailyGoals, state.topicProgress, todayIST, trackStatsById]);

  const weeklyActivity = useMemo(() => {
    const days = getLastNDaysIST(7);
    return days.map((d) => {
      const daySec =
        sessions
          .filter((s) => s.dateIST === d.dateStr)
          .reduce((sum, s) => sum + s.durationSec, 0) +
        (d.isToday ? activeElapsedSec : 0);
      return {
        ...d,
        minutes: Math.round(daySec / 60),
        hours: Number((daySec / 3600).toFixed(2)),
      };
    });
  }, [activeElapsedSec, sessions]);

  const topicsCompletedLast14Days = useMemo(() => {
    const days = getLastNDaysIST(14);
    const counts = new Map<string, number>();
    for (const rec of Object.values(state.topicProgress)) {
      if (rec.status === 'completed' && rec.completedAt) {
        const key = rec.completedAt.slice(0, 10);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return days.map((d) => ({ ...d, count: counts.get(d.dateStr) ?? 0 }));
  }, [state.topicProgress]);

  const todaysGoals = useMemo(
    () =>
      state.dailyGoals
        .filter((g) => g.dateIST === todayIST)
        .sort((a, b) => a.order - b.order),
    [state.dailyGoals, todayIST],
  );

  const todaysGoalsStats = useMemo(() => {
    const total = todaysGoals.length;
    const completed = todaysGoals.filter((g) => g.completed).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pct };
  }, [todaysGoals]);

  return {
    todayIST,
    topicProgress: state.topicProgress,
    dailyTargetMinutes: state.dailyTargetMinutes,
    radarItems: state.radarItems,
    radarLastUpdatedAt: state.radarLastUpdatedAt,
    legacyMigration: state.legacyMigration,
    trackStatsById,
    continueLearningTopics,
    nextRecommendedTopic,
    overallStats,
    allActiveTracks,
    activeTrackById,
    isTracksCustomized,
    addCustomTrack,
    updateTrackMeta,
    deleteTrack,
    resetTracks,
    allActiveTopics,
    topicsByTrack,
    getTopicsForTrack,
    isTrackTopicsCustomized,
    addCustomTopic,
    updateTopicMeta,
    deleteTopic,
    moveTopicInTrack,
    resetTrackTopics,
    weeklyActivity,
    topicsCompletedLast14Days,
    todaysGoals,
    todaysGoalsStats,
    getTopicRecord,
    getTopicSubtopics,
    setTopicStatus,
    toggleTopicSubtopic,
    addTopicSubtopic,
    renameTopicSubtopic,
    removeTopicSubtopic,
    moveTopicSubtopic,
    resetTopicSubtopics,
    updateTopicNotes,
    addTopicLink,
    removeTopicLink,
    addDailyGoal,
    toggleDailyGoal,
    toggleGoalSync,
    removeDailyGoal,
    reorderDailyGoals,
    moveDailyGoal,
    addSubtask,
    toggleSubtask,
    removeSubtask,
    setDailyTargetMinutes,
    addUserRadarItem,
    removeRadarItem,
  };
}
