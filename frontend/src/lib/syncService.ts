import { apiRequest } from './apiClient';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function slugify(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `item-${Date.now()}`;
}

export interface BackendProfile {
  id: string;
  display_name: string;
  avatar_storage_path: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface BackendHabit {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  icon: string;
  category: string;
  repeat_days: number[];
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface BackendHabitCompletion {
  id: string;
  habit_id: string;
  user_id: string;
  habit_title_snapshot: string;
  habit_category_snapshot: string;
  log_date: string;
  completed_at: string;
}

export interface BackendReminder {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  scheduled_time: string;
  color: string;
  enabled: boolean;
  repeat_days: number[];
  recurrence_rule: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface BackendReminderCompletion {
  id: string;
  reminder_id: string;
  user_id: string;
  reminder_title_snapshot: string;
  log_date: string;
  completed_at: string;
}

export interface BackendWaterEntry {
  id: string;
  user_id: string;
  amount_ml: number;
  log_date: string;
  client_entry_key: string | null;
  entry_time: string;
  created_at: string;
  undone_at: string | null;
}

export interface BackendWaterToday {
  log_date: string;
  total_ml: number;
  daily_goal_ml: number;
  glass_size_ml: number;
  glasses_filled: number;
  progress_pct: number;
  entries: BackendWaterEntry[];
}

export interface BackendStudySession {
  id: string;
  user_id: string;
  linked_topic_id: string | null;
  mode: 'deep' | 'quick' | 'reading' | 'revision';
  target_seconds: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  started_at: string;
  paused_at: string | null;
  ended_at: string | null;
  paused_duration_seconds: number;
  duration_seconds: number;
  elapsed_seconds: number;
  is_overdue: boolean;
  log_date: string;
  created_at: string;
  updated_at: string;
}

export interface BackendRoadmapTrack {
  id: string;
  user_id: string | null;
  slug: string;
  number_label: string;
  title: string;
  short_title: string;
  theme_id: string;
  display_order: number;
  is_custom: boolean;
  created_at: string;
}

export interface BackendRoadmapTopic {
  id: string;
  track_id: string;
  user_id: string | null;
  slug: string;
  title: string;
  description: string | null;
  tier: 'core' | 'job-ready' | 'advanced';
  level: 'beginner' | 'intermediate' | 'advanced';
  estimated_hours: string | number;
  default_subtopics: string[];
  display_order: number;
  is_custom: boolean;
  created_at: string;
}

export interface BackendTopicProgress {
  user_id: string;
  topic_id: string;
  status: 'not-started' | 'learning' | 'practising' | 'completed';
  completed_subtopics: string[];
  custom_subtopics: string[] | null;
  notes: string | null;
  user_links: string[];
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendInternshipApplication {
  id: string;
  user_id: string;
  company_name: string;
  role: string;
  status:
    | 'interested'
    | 'preparing'
    | 'applied'
    | 'oa'
    | 'interview'
    | 'offer'
    | 'rejected'
    | 'withdrawn';
  application_date: string | null;
  deadline: string | null;
  location: string | null;
  work_mode: 'Remote' | 'Hybrid' | 'On-site';
  duration: string | null;
  stipend: string | null;
  application_url: string | null;
  description: string | null;
  required_skills: string[];
  notes: string | null;
  follow_up_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendPrepItem {
  id: string;
  user_id: string;
  category:
    | 'resume'
    | 'coding'
    | 'technical'
    | 'professional'
    | 'apply_network'
    | 'interview_offer';
  label: string;
  subtitle: string | null;
  done: boolean;
  is_custom: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BackendWeeklyGoal {
  id: string;
  user_id: string;
  title: string;
  current_value: number;
  target_value: number;
  unit: string;
  week_start_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface BackendVisionCategory {
  id: string;
  user_id: string;
  slug: string;
  label: string;
  color: string;
  is_custom: boolean;
  display_order: number;
  created_at: string;
}

export interface BackendVisionItem {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  storage_path: string | null;
  target_date: string | null;
  notes: string | null;
  favorite: boolean;
  layout: 'standard' | 'tall' | 'wide' | 'quote';
  tint: 'cream' | 'pink' | 'sage' | 'butter' | 'sky' | 'lavender';
  sticker: 'none' | 'star' | 'flower' | 'heart' | 'sparkle' | 'moon';
  track_progress: boolean;
  progress_pct: number;
  x_pos: number;
  y_pos: number;
  width: number;
  height: number;
  z_index: number;
  rotation: string | number;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface BackendMochiCatalogueItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: 'accessory' | 'outfit' | 'decor';
  coin_cost: number;
  icon_path: string | null;
  created_at: string;
}

export interface BackendMochiStats {
  user_id: string;
  happiness: number;
  affection: number;
  pet_count: number;
  bonus_coins: number;
  spent_coins: number;
  room_positions: Record<string, unknown>;
  updated_at: string;
}

export interface BackendMochiInventoryItem {
  id: string;
  user_id: string;
  item_id: string;
  quantity: number;
  is_equipped: boolean;
  acquired_at: string;
}

export interface BackendTechNewsItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  published_at: string;
  category: 'Models' | 'Tools' | 'Research' | 'Industry' | 'Developer Skills';
}

export interface BackendTechNewsResponse {
  items: BackendTechNewsItem[];
  sources: string[];
  updated_at: string;
}

export const syncApi = {
  // Public live AI & tech news feed (cached RSS/JSON on backend)
  getLiveTechNews: (limit = 18, refresh = false) =>
    apiRequest<BackendTechNewsResponse>(
      `/api/v1/news/tech?limit=${limit}${refresh ? '&refresh=true' : ''}`,
      {},
      { requireAuth: false },
    ),

  // Health (public)
  health: () => apiRequest<{ status: string }>('/api/health', {}, { requireAuth: false }),
  healthDb: () =>
    apiRequest<{ status: string; database: string }>('/api/health/db', {}, { requireAuth: false }),

  // Profile
  getProfile: () => apiRequest<BackendProfile>('/api/v1/profile'),
  updateProfile: (
    payload: Partial<Pick<BackendProfile, 'display_name' | 'timezone' | 'avatar_storage_path'>>,
  ) =>
    apiRequest<BackendProfile>('/api/v1/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Habits
  listHabits: () => apiRequest<BackendHabit[]>('/api/v1/habits'),
  listHabitCompletions: (startDate?: string, endDate?: string) => {
    const qs = new URLSearchParams();
    if (startDate) qs.set('start_date', startDate);
    if (endDate) qs.set('end_date', endDate);
    const q = qs.toString();
    return apiRequest<BackendHabitCompletion[]>(`/api/v1/habits/completions${q ? `?${q}` : ''}`);
  },
  createHabit: (payload: {
    title: string;
    description?: string;
    icon: string;
    category: string;
    repeat_days: number[];
    is_active: boolean;
    display_order?: number;
  }) =>
    apiRequest<BackendHabit>('/api/v1/habits', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateHabit: (
    id: string,
    payload: Partial<{
      title: string;
      description: string | null;
      icon: string;
      category: string;
      repeat_days: number[];
      is_active: boolean;
      display_order: number;
    }>,
  ) =>
    apiRequest<BackendHabit>(`/api/v1/habits/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteHabit: (id: string) =>
    apiRequest<void>(`/api/v1/habits/${id}`, { method: 'DELETE' }),
  toggleHabit: (id: string, logDate?: string) =>
    apiRequest<{ completed: boolean; log_date: string; completion_id?: string }>(
      `/api/v1/habits/${id}/toggle`,
      { method: 'POST', body: JSON.stringify(logDate ? { log_date: logDate } : {}) },
    ),
  reorderHabits: (orderedIds: string[]) =>
    apiRequest<BackendHabit[]>('/api/v1/habits/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ ordered_ids: orderedIds }),
    }),

  // Tonight Reminders
  listReminders: () => apiRequest<BackendReminder[]>('/api/v1/reminders'),
  listReminderCompletions: (startDate?: string, endDate?: string) => {
    const qs = new URLSearchParams();
    if (startDate) qs.set('start_date', startDate);
    if (endDate) qs.set('end_date', endDate);
    const q = qs.toString();
    return apiRequest<BackendReminderCompletion[]>(
      `/api/v1/reminders/completions${q ? `?${q}` : ''}`,
    );
  },
  createReminder: (payload: {
    title: string;
    description?: string;
    scheduled_time: string;
    color: string;
    enabled: boolean;
    repeat_days: number[];
    display_order?: number;
  }) =>
    apiRequest<BackendReminder>('/api/v1/reminders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateReminder: (
    id: string,
    payload: Partial<{
      title: string;
      description: string | null;
      scheduled_time: string;
      color: string;
      enabled: boolean;
      repeat_days: number[];
      display_order: number;
    }>,
  ) =>
    apiRequest<BackendReminder>(`/api/v1/reminders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteReminder: (id: string) =>
    apiRequest<void>(`/api/v1/reminders/${id}`, { method: 'DELETE' }),
  toggleReminder: (id: string, logDate?: string) =>
    apiRequest<{ completed: boolean; log_date: string; completion_id?: string }>(
      `/api/v1/reminders/${id}/toggle`,
      { method: 'POST', body: JSON.stringify(logDate ? { log_date: logDate } : {}) },
    ),

  // Water
  getWaterToday: (logDate?: string) =>
    apiRequest<BackendWaterToday>(`/api/v1/water/today${logDate ? `?log_date=${logDate}` : ''}`),
  addWaterEntry: (amountMl: number, logDate?: string, clientEntryKey?: string) =>
    apiRequest<BackendWaterEntry>('/api/v1/water/entries', {
      method: 'POST',
      body: JSON.stringify({
        amount_ml: amountMl,
        log_date: logDate,
        client_entry_key: clientEntryKey,
      }),
    }),
  undoWaterEntry: (entryId: string) =>
    apiRequest<BackendWaterEntry>(`/api/v1/water/entries/${entryId}/undo`, {
      method: 'POST',
    }),

  // Study sessions
  getActiveStudySession: () =>
    apiRequest<BackendStudySession | null>('/api/v1/study/sessions/active'),
  listStudySessions: (limit = 60) =>
    apiRequest<BackendStudySession[]>(`/api/v1/study/sessions?limit=${limit}`),
  startStudySession: (
    mode: BackendStudySession['mode'],
    targetSeconds: number,
    linkedTopicId?: string,
  ) =>
    apiRequest<BackendStudySession>('/api/v1/study/sessions/start', {
      method: 'POST',
      body: JSON.stringify({
        mode,
        target_seconds: targetSeconds,
        linked_topic_id: linkedTopicId ?? null,
      }),
    }),
  pauseStudySession: (id: string) =>
    apiRequest<BackendStudySession>(`/api/v1/study/sessions/${id}/pause`, { method: 'POST' }),
  resumeStudySession: (id: string) =>
    apiRequest<BackendStudySession>(`/api/v1/study/sessions/${id}/resume`, { method: 'POST' }),
  completeStudySession: (id: string, capToTarget = false) =>
    apiRequest<BackendStudySession>(`/api/v1/study/sessions/${id}/complete`, {
      method: 'POST',
      body: JSON.stringify({ cap_to_target: capToTarget }),
    }),
  cancelStudySession: (id: string) =>
    apiRequest<BackendStudySession>(`/api/v1/study/sessions/${id}/cancel`, { method: 'POST' }),

  // Learning Roadmap
  listRoadmapTracks: () => apiRequest<BackendRoadmapTrack[]>('/api/v1/roadmap/tracks'),
  createRoadmapTrack: (payload: {
    slug: string;
    number_label: string;
    title: string;
    short_title: string;
    theme_id?: string;
    display_order?: number;
  }) =>
    apiRequest<BackendRoadmapTrack>('/api/v1/roadmap/tracks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteRoadmapTrack: (id: string) =>
    apiRequest<void>(`/api/v1/roadmap/tracks/${id}`, { method: 'DELETE' }),
  listRoadmapTopics: (trackId?: string) =>
    apiRequest<BackendRoadmapTopic[]>(
      `/api/v1/roadmap/topics${trackId ? `?track_id=${trackId}` : ''}`,
    ),
  createRoadmapTopic: (payload: {
    track_id: string;
    slug: string;
    title: string;
    description?: string | null;
    tier?: 'core' | 'job-ready' | 'advanced';
    level?: 'beginner' | 'intermediate' | 'advanced';
    estimated_hours?: number;
    default_subtopics?: string[];
    display_order?: number;
  }) =>
    apiRequest<BackendRoadmapTopic>('/api/v1/roadmap/topics', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteRoadmapTopic: (id: string) =>
    apiRequest<void>(`/api/v1/roadmap/topics/${id}`, { method: 'DELETE' }),
  listRoadmapProgress: () => apiRequest<BackendTopicProgress[]>('/api/v1/roadmap/progress'),
  upsertTopicProgress: (
    topicId: string,
    payload: {
      status: 'not-started' | 'learning' | 'practising' | 'completed';
      completed_subtopics: string[];
      custom_subtopics?: string[] | null;
      notes?: string | null;
      user_links?: string[];
    },
  ) =>
    apiRequest<BackendTopicProgress>(`/api/v1/roadmap/progress/${topicId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Internship tracker
  listApplications: () =>
    apiRequest<BackendInternshipApplication[]>('/api/v1/internship/applications'),
  createApplication: (payload: {
    company_name: string;
    role: string;
    status: BackendInternshipApplication['status'];
    application_date?: string | null;
    deadline?: string | null;
    location?: string | null;
    work_mode?: BackendInternshipApplication['work_mode'];
    duration?: string | null;
    stipend?: string | null;
    application_url?: string | null;
    description?: string | null;
    required_skills?: string[];
    notes?: string | null;
    follow_up_date?: string | null;
  }) =>
    apiRequest<BackendInternshipApplication>('/api/v1/internship/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateApplication: (
    id: string,
    payload: Partial<{
      company_name: string;
      role: string;
      status: BackendInternshipApplication['status'];
      application_date: string | null;
      deadline: string | null;
      location: string | null;
      work_mode: BackendInternshipApplication['work_mode'];
      duration: string | null;
      stipend: string | null;
      application_url: string | null;
      description: string | null;
      required_skills: string[];
      notes: string | null;
      follow_up_date: string | null;
    }>,
  ) =>
    apiRequest<BackendInternshipApplication>(`/api/v1/internship/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteApplication: (id: string) =>
    apiRequest<void>(`/api/v1/internship/applications/${id}`, { method: 'DELETE' }),

  listPrepItems: () => apiRequest<BackendPrepItem[]>('/api/v1/internship/prep'),
  createPrepItem: (payload: {
    category: BackendPrepItem['category'];
    label: string;
    subtitle?: string | null;
    done?: boolean;
    is_custom?: boolean;
    display_order?: number;
  }) =>
    apiRequest<BackendPrepItem>('/api/v1/internship/prep', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePrepItem: (
    id: string,
    payload: Partial<{
      label: string;
      subtitle: string | null;
      done: boolean;
      display_order: number;
    }>,
  ) =>
    apiRequest<BackendPrepItem>(`/api/v1/internship/prep/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deletePrepItem: (id: string) =>
    apiRequest<void>(`/api/v1/internship/prep/${id}`, { method: 'DELETE' }),

  listWeeklyGoals: () => apiRequest<BackendWeeklyGoal[]>('/api/v1/internship/goals'),
  createWeeklyGoal: (payload: {
    title: string;
    current_value?: number;
    target_value: number;
    unit?: string;
    week_start_date?: string | null;
  }) =>
    apiRequest<BackendWeeklyGoal>('/api/v1/internship/goals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateWeeklyGoal: (
    id: string,
    payload: Partial<{
      title: string;
      current_value: number;
      target_value: number;
      unit: string;
    }>,
  ) =>
    apiRequest<BackendWeeklyGoal>(`/api/v1/internship/goals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteWeeklyGoal: (id: string) =>
    apiRequest<void>(`/api/v1/internship/goals/${id}`, { method: 'DELETE' }),

  // Vision Board
  listVisionCategories: () => apiRequest<BackendVisionCategory[]>('/api/v1/vision/categories'),
  createVisionCategory: (payload: {
    slug: string;
    label: string;
    color?: string;
    is_custom?: boolean;
    display_order?: number;
  }) =>
    apiRequest<BackendVisionCategory>('/api/v1/vision/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteVisionCategory: (id: string) =>
    apiRequest<void>(`/api/v1/vision/categories/${id}`, { method: 'DELETE' }),

  listVisionItems: () => apiRequest<BackendVisionItem[]>('/api/v1/vision/items'),
  createVisionItem: (payload: {
    category_id?: string | null;
    title: string;
    description?: string | null;
    storage_path?: string | null;
    target_date?: string | null;
    notes?: string | null;
    favorite?: boolean;
    layout?: BackendVisionItem['layout'];
    tint?: BackendVisionItem['tint'];
    sticker?: BackendVisionItem['sticker'];
    track_progress?: boolean;
    progress_pct?: number;
    rotation?: number;
    order_index?: number;
  }) =>
    apiRequest<BackendVisionItem>('/api/v1/vision/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateVisionItem: (
    id: string,
    payload: Partial<{
      category_id: string | null;
      title: string;
      description: string | null;
      storage_path: string | null;
      target_date: string | null;
      notes: string | null;
      favorite: boolean;
      layout: BackendVisionItem['layout'];
      tint: BackendVisionItem['tint'];
      sticker: BackendVisionItem['sticker'];
      track_progress: boolean;
      progress_pct: number;
      rotation: number;
      order_index: number;
    }>,
  ) =>
    apiRequest<BackendVisionItem>(`/api/v1/vision/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteVisionItem: (id: string) =>
    apiRequest<void>(`/api/v1/vision/items/${id}`, { method: 'DELETE' }),
  reorderVisionItems: (orderedIds: string[]) =>
    apiRequest<BackendVisionItem[]>('/api/v1/vision/items/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ ordered_ids: orderedIds }),
    }),
  requestVisionUploadUrl: (contentType: string, fileSizeBytes?: number) =>
    apiRequest<{
      bucket: string;
      storage_path: string;
      signed_url: string;
      token?: string | null;
      max_bytes: number;
    }>('/api/v1/vision/upload-url', {
      method: 'POST',
      body: JSON.stringify({ content_type: contentType, file_size_bytes: fileSizeBytes }),
    }),
  getVisionImageUrl: (itemId: string) =>
    apiRequest<{ bucket: string; storage_path: string; signed_url: string; expires_in: number }>(
      `/api/v1/vision/items/${itemId}/image-url`,
    ),
  deleteVisionItemImage: (itemId: string) =>
    apiRequest<BackendVisionItem>(`/api/v1/vision/items/${itemId}/image`, { method: 'DELETE' }),

  // Mochi virtual pet
  getMochiCatalogue: () => apiRequest<BackendMochiCatalogueItem[]>('/api/v1/mochi/catalogue'),
  getMochiStats: () => apiRequest<BackendMochiStats>('/api/v1/mochi/stats'),
  updateMochiStats: (
    payload: Partial<{ happiness: number; room_positions: Record<string, unknown> }>,
  ) =>
    apiRequest<BackendMochiStats>('/api/v1/mochi/stats', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  petMochi: () => apiRequest<BackendMochiStats>('/api/v1/mochi/pet', { method: 'POST' }),
  listMochiInventory: () => apiRequest<BackendMochiInventoryItem[]>('/api/v1/mochi/inventory'),
  buyMochiItem: (itemId: string) =>
    apiRequest<BackendMochiInventoryItem>('/api/v1/mochi/inventory/buy', {
      method: 'POST',
      body: JSON.stringify({ item_id: itemId }),
    }),
  equipMochiItem: (itemId: string, isEquipped: boolean) =>
    apiRequest<BackendMochiInventoryItem>(`/api/v1/mochi/inventory/${itemId}/equip`, {
      method: 'PATCH',
      body: JSON.stringify({ is_equipped: isEquipped }),
    }),
};
