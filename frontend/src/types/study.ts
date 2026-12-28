export type TopicTier = 'core' | 'job-ready' | 'advanced';
export type TopicLevel = 'beginner' | 'intermediate' | 'advanced';
export type TopicStatus = 'not-started' | 'learning' | 'practising' | 'completed';

export type DefaultTrackId =
  | 'foundations'
  | 'dsa'
  | 'databases'
  | 'core-cs'
  | 'system-design'
  | 'cloud-devops'
  | 'ai-engineering';

export type TrackId = DefaultTrackId | (string & {});

export interface TrackThemePreset {
  id: string;
  label: string;
  accent: string;
  surface: string;
  border: string;
  textColor: string;
}

export const TRACK_THEMES: readonly TrackThemePreset[] = [
  {
    id: 'sky',
    label: 'Sky',
    accent: '#5A8FD1',
    surface: 'linear-gradient(155deg, #F0F6FD 0%, #E1ECF9 100%)',
    border: '#C0D5EE',
    textColor: '#1E3C60',
  },
  {
    id: 'pink',
    label: 'Blush',
    accent: '#E07AB5',
    surface: 'linear-gradient(155deg, #FEF2F8 0%, #F9E0EE 100%)',
    border: '#EBBFD8',
    textColor: '#5B1F3F',
  },
  {
    id: 'sage',
    label: 'Sage',
    accent: '#7C9A51',
    surface: 'linear-gradient(155deg, #F2F7EB 0%, #E3ECD4 100%)',
    border: '#C5D5AA',
    textColor: '#2B3E17',
  },
  {
    id: 'butter',
    label: 'Butter',
    accent: '#D49A3A',
    surface: 'linear-gradient(155deg, #FFF9EB 0%, #FBEED0 100%)',
    border: '#E9D3A0',
    textColor: '#563C12',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    accent: '#7E6BC4',
    surface: 'linear-gradient(155deg, #F5F2FD 0%, #E7E1F9 100%)',
    border: '#CBC0EB',
    textColor: '#362865',
  },
  {
    id: 'teal',
    label: 'Mist',
    accent: '#4F9A9D',
    surface: 'linear-gradient(155deg, #EEF8F7 0%, #D9EEEC 100%)',
    border: '#B3D8D6',
    textColor: '#1E4C4E',
  },
] as const;

export interface ResourcePlaceholder {
  label: string;
  kind: 'docs' | 'practice' | 'course' | 'project' | 'paper' | 'guide';
}

export interface RoadmapTopicSeed {
  id: string;
  trackId: TrackId;
  order: number;
  title: string;
  description: string;
  tier: TopicTier;
  level: TopicLevel;
  estimatedHours: number;
  subtopics: string[];
  prerequisites?: string[]; // topic IDs
  resources: ResourcePlaceholder[];
  projectIdea?: string;
}

export interface RoadmapTrackSeed {
  id: TrackId;
  number: string;
  title: string;
  shortTitle: string;
  tagline: string;
  accent: string;
  surface: string;
  border: string;
  textColor: string;
  prerequisites: TrackId[];
  capstoneProject: {
    title: string;
    description: string;
    unlockRatio: number; // 0..1 of track topics completed
  };
  topics: RoadmapTopicSeed[];
}

export interface TopicProgressRecord {
  status: TopicStatus;
  notes: string;
  userLinks: string[];
  completedSubtopics?: string[];
  /** When set, replaces the seed subtopics list with the user's customized ordered checklist. */
  customSubtopics?: string[];
  completedAt: string | null; // ISO timestamp
  updatedAt: string | null; // ISO timestamp
}

export interface StudySubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface DailyStudyGoal {
  id: string;
  dateIST: string; // YYYY-MM-DD in Asia/Kolkata
  title: string;
  linkedTopicId: string | null;
  linkedTrackId: TrackId | null;
  syncToRoadmap: boolean;
  completed: boolean;
  subtasks: StudySubtask[];
  order: number;
  createdAt: string;
}

export type AiRadarCategory =
  | 'Models'
  | 'Tools'
  | 'Research'
  | 'Industry'
  | 'Developer Skills';

/** Clean data-driven schema ready for future RSS/API ingestion via Supabase/FastAPI. */
export interface AiRadarItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  publishedAt: string; // ISO date
  url: string;
  category: AiRadarCategory;
  isUserSaved?: boolean;
}

export interface LegacyMigrationSummary {
  migratedAt: string;
  topics: { name: string; progress: number; notes: string }[];
}

export interface StudyHubState {
  version: 1;
  topicProgress: Record<string, TopicProgressRecord>;
  customTracks?: RoadmapTrackSeed[];
  trackOverrides?: Record<string, { title?: string; shortTitle?: string; themeId?: string }>;
  hiddenTrackIds?: string[];
  customTopics?: RoadmapTopicSeed[];
  topicOverrides?: Record<string, { title?: string; description?: string; estimatedHours?: number }>;
  hiddenTopicIds?: string[];
  topicOrderByTrack?: Partial<Record<TrackId, string[]>>;
  dailyGoals: DailyStudyGoal[];
  dailyTargetMinutes: number;
  radarItems: AiRadarItem[]; // Empty until live feed connected or user saves real items
  radarLastUpdatedAt: string | null;
  legacyMigration: LegacyMigrationSummary | null;
}

export const TIER_META: Record<
  TopicTier,
  { label: string; shortLabel: string; bg: string; border: string; color: string; dot: string }
> = {
  core: {
    label: 'Core foundations',
    shortLabel: 'Core',
    bg: '#FFF4E2',
    border: '#E9CFA8',
    color: '#6C4A19',
    dot: '#E4A84E',
  },
  'job-ready': {
    label: 'Important job-ready skills',
    shortLabel: 'Job-ready',
    bg: '#FCEBF4',
    border: '#EBC2D9',
    color: '#842A5B',
    dot: '#E07AB5',
  },
  advanced: {
    label: 'Advanced & specialization',
    shortLabel: 'Advanced',
    bg: '#ECF2FE',
    border: '#C5D6F2',
    color: '#2B4D78',
    dot: '#5A8FD1',
  },
};

export const LEVEL_META: Record<TopicLevel, { label: string; color: string; bg: string }> = {
  beginner: { label: 'Beginner', color: '#3E5E24', bg: '#EDF5E2' },
  intermediate: { label: 'Intermediate', color: '#6E4C1B', bg: '#FDF3E0' },
  advanced: { label: 'Advanced', color: '#7D2856', bg: '#FCEAF4' },
};

export const STATUS_META: Record<
  TopicStatus,
  { label: string; bg: string; border: string; color: string }
> = {
  'not-started': {
    label: 'Not started',
    bg: '#FAF7F2',
    border: '#E5DDD0',
    color: '#6B6056',
  },
  learning: {
    label: 'Learning',
    bg: '#E8F2FC',
    border: '#9FBFE6',
    color: '#224C7B',
  },
  completed: {
    label: 'Completed',
    bg: '#EAF3DC',
    border: '#9DB872',
    color: '#3A581B',
  },
  practising: {
    label: 'Practising',
    bg: '#FFF2DC',
    border: '#E8C47B',
    color: '#7A5114',
  },
};

export const AI_RADAR_CATEGORIES: readonly AiRadarCategory[] = [
  'Models',
  'Tools',
  'Research',
  'Industry',
  'Developer Skills',
] as const;
