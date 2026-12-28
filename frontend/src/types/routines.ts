export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export type HabitCategory =
  | 'Health'
  | 'Skincare'
  | 'Study'
  | 'Mindfulness'
  | 'Self-care'
  | 'Other';

export const HABIT_CATEGORIES: readonly HabitCategory[] = [
  'Health',
  'Skincare',
  'Study',
  'Mindfulness',
  'Self-care',
  'Other',
] as const;

export type HabitIcon =
  | 'heart'
  | 'pill'
  | 'sparkles'
  | 'droplet'
  | 'book'
  | 'pencil'
  | 'moon'
  | 'sun'
  | 'star'
  | 'leaf';

export const HABIT_ICON_OPTIONS: readonly { id: HabitIcon; label: string; glyph: string }[] = [
  { id: 'heart', label: 'Heart', glyph: '♥' },
  { id: 'pill', label: 'Wellness', glyph: '✿' },
  { id: 'sparkles', label: 'Glow', glyph: '✦' },
  { id: 'droplet', label: 'Hydrate', glyph: '◌' },
  { id: 'book', label: 'Read', glyph: '▤' },
  { id: 'pencil', label: 'Write', glyph: '✎' },
  { id: 'moon', label: 'Rest', glyph: '☾' },
  { id: 'sun', label: 'Morning', glyph: '☼' },
  { id: 'star', label: 'Star', glyph: '★' },
  { id: 'leaf', label: 'Calm', glyph: '❀' },
] as const;

export const WEEKDAY_LABELS: readonly { day: Weekday; short: string }[] = [
  { day: 0, short: 'Sun' },
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
] as const;

export const TONIGHT_PILL_COLORS = ['#F5D867', '#B6CBEA', '#F5B8DA'] as const;

/** Maps 1:1 to future Supabase table `habits`. */
export interface Habit {
  id: string;
  title: string;
  description?: string;
  icon: HabitIcon;
  category: HabitCategory;
  isActive: boolean;
  repeatDays: Weekday[]; // 7 entries = daily; subset = selected weekdays
  createdAt: string; // ISO string
  displayOrder: number;
  deletedAt?: string; // Soft-delete preserves historical completions
}

/** Maps 1:1 to future Supabase table `habit_completions`. */
export interface HabitCompletion {
  id: string;
  habitId: string;
  habitTitleSnapshot: string;
  habitCategorySnapshot: HabitCategory;
  completedDate: string; // YYYY-MM-DD in Asia/Kolkata
  completedAt: string; // ISO string
}

/** Maps 1:1 to future Supabase table `evening_tasks`. */
export interface EveningTask {
  id: string;
  title: string;
  description?: string;
  scheduledTime: string; // HH:MM (24-hour, Asia/Kolkata)
  color: string;
  isActive: boolean;
  reminderEnabled: boolean;
  repeatDays: Weekday[];
  createdAt: string; // ISO string
  displayOrder: number;
  deletedAt?: string;
}

/** Maps 1:1 to future Supabase table `evening_task_completions`. */
export interface EveningTaskCompletion {
  id: string;
  taskId: string;
  taskTitleSnapshot: string;
  completedDate: string; // YYYY-MM-DD in Asia/Kolkata
  completedAt: string; // ISO string
}

/** Separate streak summary computed from historical completion records. */
export interface StreakSummary {
  currentStreak: number;
  todayQualifies: boolean;
  thresholdForToday: number;
  todayCompleted: number;
  todayTotal: number;
  completionPct: number;
}
