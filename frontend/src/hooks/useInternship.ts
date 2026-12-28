import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_PREP_ITEMS } from '../data/internshipSeed';
import {
  isUuid,
  syncApi,
  type BackendInternshipApplication,
  type BackendPrepItem,
  type BackendWeeklyGoal,
} from '../lib/syncService';
import type {
  ApplicationStatus,
  CareerEvent,
  CareerEventType,
  InternshipApplication,
  InternshipState,
  PrepChecklistItem,
  RoleId,
  WeeklyCareerGoal,
  WorkMode,
  PrepCategoryId,
} from '../types/internship';
import { getTodayIST } from '../utils/dateIST';

function mapBackendApplication(a: BackendInternshipApplication): InternshipApplication {
  return {
    id: a.id,
    company: a.company_name,
    role: a.role,
    jobUrl: a.application_url ?? '',
    description: a.description ?? '',
    location: a.location ?? '',
    workMode: a.work_mode,
    duration: a.duration ?? '',
    stipend: a.stipend ?? '',
    deadline: a.deadline ?? '',
    dateApplied: a.application_date ?? '',
    status: a.status,
    requiredSkills: Array.isArray(a.required_skills) ? a.required_skills : [],
    notes: a.notes ?? '',
    nextFollowUpDate: a.follow_up_date ?? '',
    interviewDate: '',
    interviewNotes: '',
    createdAt: a.created_at,
    updatedAt: a.updated_at,
  };
}

function mapBackendPrepItem(p: BackendPrepItem): PrepChecklistItem {
  return {
    id: p.id,
    category: p.category as PrepCategoryId,
    label: p.label,
    done: p.done,
    isCustom: p.is_custom,
  };
}

function mapBackendWeeklyGoal(g: BackendWeeklyGoal): WeeklyCareerGoal {
  return {
    id: g.id,
    title: g.title,
    current: g.current_value,
    target: g.target_value,
    unit: g.unit ?? '',
    createdAt: g.created_at,
  };
}

const STORAGE_KEY = 'ananyas-room-internship-v1';
const STUDY_HUB_KEY = 'ananyas-room-study-hub-v1';
const PROJECTS_KEY = 'ananyas-room-projects-v1';

export interface ApplicationDraft {
  company: string;
  role: string;
  jobUrl: string;
  description: string;
  location: string;
  workMode: WorkMode;
  duration: string;
  stipend: string;
  deadline: string;
  dateApplied: string;
  status: ApplicationStatus;
  requiredSkills: string[];
  notes: string;
  nextFollowUpDate: string;
  interviewDate: string;
  interviewNotes: string;
}

export interface CareerEventDraft {
  title: string;
  date: string;
  type: CareerEventType;
  note: string;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadInternshipState(): InternshipState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InternshipState>;
      return {
        version: 1,
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        preferredRoleIds: Array.isArray(parsed.preferredRoleIds) ? parsed.preferredRoleIds : [],
        prepItems:
          Array.isArray(parsed.prepItems) && parsed.prepItems.length > 0
            ? parsed.prepItems
            : DEFAULT_PREP_ITEMS,
        events: Array.isArray(parsed.events) ? parsed.events : [],
        weeklyGoals: Array.isArray(parsed.weeklyGoals) ? parsed.weeklyGoals : [],
      };
    }
  } catch {
    // Fall through to clean empty state (zero fabricated applications/goals)
  }
  return {
    version: 1,
    applications: [],
    preferredRoleIds: [],
    prepItems: DEFAULT_PREP_ITEMS,
    events: [],
    weeklyGoals: [],
  };
}

/** Read-only snapshot of completed Study roadmap topics so role prep reflects real progress. */
function readCompletedStudyTopicIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STUDY_HUB_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as {
      topicProgress?: Record<string, { status?: string }>;
    };
    const done = new Set<string>();
    if (parsed.topicProgress && typeof parsed.topicProgress === 'object') {
      for (const [id, rec] of Object.entries(parsed.topicProgress)) {
        if (rec?.status === 'completed') done.add(id);
      }
    }
    return done;
  } catch {
    return new Set();
  }
}

/** Read-only snapshot of personal projects added on the Study page. */
function readStudyProjects(): { id: string; title: string; status: string }[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { id?: string; title?: string; status?: string }[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.title === 'string')
      .map((p) => ({ id: p.id!, title: p.title!, status: p.status ?? 'planned' }));
  } catch {
    return [];
  }
}

interface UseInternshipOptions {
  onFirstApplication?: () => void;
  onStatusMilestone?: (company: string, status: ApplicationStatus) => void;
  onPrepGoalCompleted?: (label: string) => void;
}

export function useInternship({
  onFirstApplication,
  onStatusMilestone,
  onPrepGoalCompleted,
}: UseInternshipOptions = {}) {
  const { user, session } = useAuth();
  const [state, setState] = useState<InternshipState>(() => loadInternshipState());
  const stateRef = useRef<InternshipState>(state);
  stateRef.current = state;
  const isSignedIn = Boolean(user && session?.access_token);
  const hydratedUserRef = useRef<string | null>(null);
  const [completedStudyTopicIds, setCompletedStudyTopicIds] = useState<Set<string>>(() =>
    readCompletedStudyTopicIds(),
  );
  const [studyProjects, setStudyProjects] = useState(() => readStudyProjects());

  // Hydrate internship applications, prep checklist & weekly goals from backend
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
        const [cloudApps, cloudPrep, cloudGoals] = await Promise.all([
          syncApi.listApplications(),
          syncApi.listPrepItems(),
          syncApi.listWeeklyGoals(),
        ]);
        if (cancelled) return;

        let nextPrep = cloudPrep.map(mapBackendPrepItem);
        if (nextPrep.length === 0) {
          const seededPrep: PrepChecklistItem[] = [];
          const source =
            stateRef.current.prepItems.length > 0
              ? stateRef.current.prepItems
              : DEFAULT_PREP_ITEMS;
          for (let i = 0; i < source.length; i++) {
            const p = source[i];
            const created = await syncApi.createPrepItem({
              category: p.category,
              label: p.label,
              done: p.done,
              is_custom: Boolean(p.isCustom),
              display_order: i,
            });
            seededPrep.push(mapBackendPrepItem(created));
          }
          nextPrep = seededPrep;
        }

        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            applications:
              cloudApps.length > 0 ? cloudApps.map(mapBackendApplication) : prev.applications,
            prepItems: nextPrep,
            weeklyGoals:
              cloudGoals.length > 0 ? cloudGoals.map(mapBackendWeeklyGoal) : prev.weeklyGoals,
          }));
        }
      } catch {
        hydratedUserRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user]);

  // Sync read-only snapshots from Study when tab regains focus or component mounts
  useEffect(() => {
    const refresh = () => {
      setCompletedStudyTopicIds(readCompletedStudyTopicIds());
      setStudyProjects(readStudyProjects());
    };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / private mode
    }
  }, [state]);

  const todayIST = getTodayIST();

  // ===== Applications CRUD =====
  const addApplication = useCallback(
    (draft: ApplicationDraft) => {
      const now = new Date().toISOString();
      const rawUrl = draft.jobUrl.trim();
      const safeUrl = rawUrl
        ? /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : `https://${rawUrl}`
        : '';
      const tempId = makeId('app');
      const nextApp: InternshipApplication = {
        ...draft,
        id: tempId,
        company: draft.company.trim(),
        role: draft.role.trim(),
        jobUrl: safeUrl,
        description: draft.description.trim(),
        location: draft.location.trim(),
        duration: draft.duration.trim(),
        stipend: draft.stipend.trim(),
        notes: draft.notes.trim(),
        interviewNotes: draft.interviewNotes.trim(),
        requiredSkills: draft.requiredSkills.map((s) => s.trim()).filter(Boolean),
        createdAt: now,
        updatedAt: now,
      };
      const isFirst = stateRef.current.applications.length === 0;
      setState((prev) => ({
        ...prev,
        applications: [nextApp, ...prev.applications],
      }));

      if (isSignedIn) {
        void syncApi
          .createApplication({
            company_name: nextApp.company,
            role: nextApp.role,
            status: nextApp.status,
            application_date: nextApp.dateApplied || null,
            deadline: nextApp.deadline || null,
            location: nextApp.location || null,
            work_mode: nextApp.workMode,
            duration: nextApp.duration || null,
            stipend: nextApp.stipend || null,
            application_url: nextApp.jobUrl || null,
            description: nextApp.description || null,
            required_skills: nextApp.requiredSkills,
            notes: nextApp.notes || null,
            follow_up_date: nextApp.nextFollowUpDate || null,
          })
          .then((created) => {
            setState((prev) => ({
              ...prev,
              applications: prev.applications.map((a) =>
                a.id === tempId
                  ? {
                      ...mapBackendApplication(created),
                      interviewDate: nextApp.interviewDate,
                      interviewNotes: nextApp.interviewNotes,
                    }
                  : a,
              ),
            }));
          })
          .catch(() => {});
      }

      if (isFirst) {
        onFirstApplication?.();
      } else if (
        nextApp.status === 'applied' ||
        nextApp.status === 'interview' ||
        nextApp.status === 'offer'
      ) {
        onStatusMilestone?.(nextApp.company, nextApp.status);
      }
    },
    [isSignedIn, onFirstApplication, onStatusMilestone],
  );

  const updateApplication = useCallback(
    (id: string, draft: ApplicationDraft) => {
      const prevApp = stateRef.current.applications.find((a) => a.id === id);
      const rawUrl = draft.jobUrl.trim();
      const safeUrl = rawUrl
        ? /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : `https://${rawUrl}`
        : '';
      const cleanSkills = draft.requiredSkills.map((s) => s.trim()).filter(Boolean);
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === id
            ? {
                ...a,
                ...draft,
                company: draft.company.trim(),
                role: draft.role.trim(),
                jobUrl: safeUrl,
                description: draft.description.trim(),
                location: draft.location.trim(),
                duration: draft.duration.trim(),
                stipend: draft.stipend.trim(),
                notes: draft.notes.trim(),
                interviewNotes: draft.interviewNotes.trim(),
                requiredSkills: cleanSkills,
                updatedAt: new Date().toISOString(),
              }
            : a,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi
          .updateApplication(id, {
            company_name: draft.company.trim(),
            role: draft.role.trim(),
            status: draft.status,
            application_date: draft.dateApplied || null,
            deadline: draft.deadline || null,
            location: draft.location.trim() || null,
            work_mode: draft.workMode,
            duration: draft.duration.trim() || null,
            stipend: draft.stipend.trim() || null,
            application_url: safeUrl || null,
            description: draft.description.trim() || null,
            required_skills: cleanSkills,
            notes: draft.notes.trim() || null,
            follow_up_date: draft.nextFollowUpDate || null,
          })
          .catch(() => {});
      }
      if (prevApp && prevApp.status !== draft.status) {
        if (draft.status === 'applied' || draft.status === 'interview' || draft.status === 'offer') {
          onStatusMilestone?.(draft.company.trim() || prevApp.company, draft.status);
        }
      }
    },
    [isSignedIn, onStatusMilestone],
  );

  const changeApplicationStatus = useCallback(
    (id: string, status: ApplicationStatus) => {
      const prevApp = stateRef.current.applications.find((a) => a.id === id);
      if (!prevApp || prevApp.status === status) return;
      const nextDateApplied =
        status === 'applied' && !prevApp.dateApplied ? todayIST : prevApp.dateApplied;
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === id
            ? {
                ...a,
                status,
                dateApplied: nextDateApplied,
                updatedAt: new Date().toISOString(),
              }
            : a,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi
          .updateApplication(id, {
            status,
            application_date: nextDateApplied || null,
          })
          .catch(() => {});
      }
      if (status === 'applied' || status === 'interview' || status === 'offer') {
        onStatusMilestone?.(prevApp.company, status);
      }
    },
    [isSignedIn, onStatusMilestone, todayIST],
  );

  const deleteApplication = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        applications: prev.applications.filter((a) => a.id !== id),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deleteApplication(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  // ===== Preferred Roles =====
  const togglePreferredRole = useCallback((roleId: RoleId) => {
    setState((prev) => {
      const exists = prev.preferredRoleIds.includes(roleId);
      return {
        ...prev,
        preferredRoleIds: exists
          ? prev.preferredRoleIds.filter((r) => r !== roleId)
          : [...prev.preferredRoleIds, roleId],
      };
    });
  }, []);

  // ===== Prep Checklists =====
  const togglePrepItem = useCallback(
    (id: string) => {
      const target = stateRef.current.prepItems.find((i) => i.id === id);
      if (!target) return;
      const nextDone = !target.done;
      setState((prev) => ({
        ...prev,
        prepItems: prev.prepItems.map((item) =>
          item.id === id ? { ...item, done: nextDone } : item,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.updatePrepItem(id, { done: nextDone }).catch(() => {});
      }
      if (nextDone) onPrepGoalCompleted?.(target.label);
    },
    [isSignedIn, onPrepGoalCompleted],
  );

  const addPrepItem = useCallback(
    (category: PrepCategoryId, label: string) => {
      const clean = label.trim();
      if (!clean) return;
      const tempId = makeId('prep');
      const displayOrder = stateRef.current.prepItems.length;
      setState((prev) => ({
        ...prev,
        prepItems: [
          ...prev.prepItems,
          { id: tempId, category, label: clean, done: false, isCustom: true },
        ],
      }));
      if (isSignedIn) {
        void syncApi
          .createPrepItem({
            category,
            label: clean,
            done: false,
            is_custom: true,
            display_order: displayOrder,
          })
          .then((created) => {
            setState((prev) => ({
              ...prev,
              prepItems: prev.prepItems.map((i) =>
                i.id === tempId ? mapBackendPrepItem(created) : i,
              ),
            }));
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const removePrepItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        prepItems: prev.prepItems.filter((item) => item.id !== id),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deletePrepItem(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  // ===== Calendar & Deadlines Events =====
  const addEvent = useCallback((draft: CareerEventDraft) => {
    if (!draft.title.trim() || !draft.date) return;
    const ev: CareerEvent = {
      id: makeId('ev'),
      title: draft.title.trim(),
      date: draft.date,
      type: draft.type,
      note: draft.note.trim(),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      events: [...prev.events, ev],
    }));
  }, []);

  const updateEvent = useCallback((id: string, draft: CareerEventDraft) => {
    if (!draft.title.trim() || !draft.date) return;
    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === id
          ? {
              ...ev,
              title: draft.title.trim(),
              date: draft.date,
              type: draft.type,
              note: draft.note.trim(),
            }
          : ev,
      ),
    }));
  }, []);

  const removeEvent = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((ev) => ev.id !== id),
    }));
  }, []);

  // ===== Weekly Career Goals =====
  const addWeeklyGoal = useCallback(
    (input: { title: string; target: number; unit?: string }) => {
      const clean = input.title.trim();
      if (!clean) return;
      const target = Math.max(1, Math.min(500, Math.round(input.target || 1)));
      const unit = input.unit?.trim() || '';
      const tempId = makeId('wgoal');
      setState((prev) => ({
        ...prev,
        weeklyGoals: [
          ...prev.weeklyGoals,
          {
            id: tempId,
            title: clean,
            current: 0,
            target,
            unit,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      if (isSignedIn) {
        void syncApi
          .createWeeklyGoal({
            title: clean,
            current_value: 0,
            target_value: target,
            unit: unit || 'items',
          })
          .then((created) => {
            setState((prev) => ({
              ...prev,
              weeklyGoals: prev.weeklyGoals.map((g) =>
                g.id === tempId ? mapBackendWeeklyGoal(created) : g,
              ),
            }));
          })
          .catch(() => {});
      }
    },
    [isSignedIn],
  );

  const adjustWeeklyGoal = useCallback(
    (id: string, delta: number) => {
      const target = stateRef.current.weeklyGoals.find((g) => g.id === id);
      if (!target) return;
      const nextCurrent = Math.max(0, Math.min(target.target, target.current + delta));
      const justFinished = target.current < target.target && nextCurrent === target.target;
      setState((prev) => ({
        ...prev,
        weeklyGoals: prev.weeklyGoals.map((g) =>
          g.id === id ? { ...g, current: nextCurrent } : g,
        ),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.updateWeeklyGoal(id, { current_value: nextCurrent }).catch(() => {});
      }
      if (justFinished) onPrepGoalCompleted?.(target.title);
    },
    [isSignedIn, onPrepGoalCompleted],
  );

  const removeWeeklyGoal = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        weeklyGoals: prev.weeklyGoals.filter((g) => g.id !== id),
      }));
      if (isSignedIn && isUuid(id)) {
        void syncApi.deleteWeeklyGoal(id).catch(() => {});
      }
    },
    [isSignedIn],
  );

  // ===== Dynamic KPI Summary (calculated strictly from real records) =====
  const summary = useMemo(() => {
    const apps = state.applications;
    const total = apps.length;
    const inProgress = apps.filter(
      (a) => a.status === 'preparing' || a.status === 'applied' || a.status === 'oa' || a.status === 'interview',
    ).length;
    const interviews = apps.filter((a) => a.status === 'interview').length;
    const offers = apps.filter((a) => a.status === 'offer').length;
    const followUps = apps.filter(
      (a) =>
        a.nextFollowUpDate &&
        a.status !== 'rejected' &&
        a.status !== 'withdrawn' &&
        a.status !== 'offer',
    ).length;
    return { total, inProgress, interviews, offers, followUps };
  }, [state.applications]);

  return {
    todayIST,
    applications: state.applications,
    preferredRoleIds: state.preferredRoleIds,
    prepItems: state.prepItems,
    events: state.events,
    weeklyGoals: state.weeklyGoals,
    completedStudyTopicIds,
    studyProjects,
    summary,
    addApplication,
    updateApplication,
    changeApplicationStatus,
    deleteApplication,
    togglePreferredRole,
    togglePrepItem,
    addPrepItem,
    removePrepItem,
    addEvent,
    updateEvent,
    removeEvent,
    addWeeklyGoal,
    adjustWeeklyGoal,
    removeWeeklyGoal,
  };
}
