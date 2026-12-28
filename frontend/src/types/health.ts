import type { Weekday } from './routines';

export type RoutineSection =
  | 'skincare_am'
  | 'skincare_pm'
  | 'hygiene_am'
  | 'hygiene_pm';

export type HealthIconId =
  | 'cleanser'
  | 'toner'
  | 'serum'
  | 'cream'
  | 'sun'
  | 'lip'
  | 'makeup'
  | 'sparkle'
  | 'brush'
  | 'shower'
  | 'clothes'
  | 'drop'
  | 'home'
  | 'heart'
  | 'leaf'
  | 'moon';

export const HEALTH_ICON_OPTIONS: readonly { id: HealthIconId; label: string }[] = [
  { id: 'cleanser', label: 'Cleanser' },
  { id: 'toner', label: 'Toner' },
  { id: 'serum', label: 'Serum' },
  { id: 'cream', label: 'Cream' },
  { id: 'sun', label: 'Sun / AM' },
  { id: 'lip', label: 'Lip care' },
  { id: 'makeup', label: 'Removal' },
  { id: 'sparkle', label: 'Treatment' },
  { id: 'brush', label: 'Oral care' },
  { id: 'shower', label: 'Shower' },
  { id: 'clothes', label: 'Fresh clothes' },
  { id: 'drop', label: 'Water' },
  { id: 'home', label: 'Clean space' },
  { id: 'heart', label: 'Self-care' },
  { id: 'leaf', label: 'Calm' },
  { id: 'moon', label: 'Night / PM' },
] as const;

/** Maps 1:1 to future Supabase table `health_routine_items`. */
export interface HealthRoutineItem {
  id: string;
  section: RoutineSection;
  title: string;
  notes?: string;
  icon: HealthIconId;
  isActive: boolean;
  displayOrder: number;
  createdAt: string; // ISO
  deletedAt?: string; // Soft-delete preserves historical completions
}

/** Maps 1:1 to future Supabase table `health_routine_completions`. */
export interface HealthRoutineCompletion {
  id: string;
  itemId: string;
  section: RoutineSection;
  titleSnapshot: string;
  completedDate: string; // YYYY-MM-DD (Asia/Kolkata)
  completedAt: string; // ISO timestamp
}

export type HaircareLogType = 'wash' | 'oiling' | 'mask' | 'nutrition' | 'custom';

/** Maps 1:1 to future Supabase table `haircare_logs`. */
export interface HaircareLog {
  id: string;
  type: HaircareLogType;
  title: string;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  notes?: string;
  createdAt: string; // ISO
}

export interface CustomHaircareRoutine {
  id: string;
  title: string;
  notes?: string;
}

/** Maps 1:1 to future Supabase table `haircare_preferences`. */
export interface HaircareSchedule {
  washWeekdays: Weekday[]; // User-configured, empty by default unless chosen
  nextPlannedWashDate?: string; // Optional explicit YYYY-MM-DD override
  customRoutines: CustomHaircareRoutine[];
}

export type WellnessMood =
  | 'Calm'
  | 'Happy'
  | 'Energized'
  | 'Tired'
  | 'Sensitive'
  | 'Stressed'
  | 'Grateful';

export const WELLNESS_MOODS: readonly WellnessMood[] = [
  'Calm',
  'Happy',
  'Energized',
  'Grateful',
  'Tired',
  'Sensitive',
  'Stressed',
] as const;

/** Maps 1:1 to future Supabase table `wellness_journal_entries`. */
export interface WellnessJournalEntry {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  createdAt: string; // ISO
  updatedAt: string; // ISO
  mood: WellnessMood;
  energy: 1 | 2 | 3 | 4 | 5;
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  notes: string;
  reflection: string;
}

/** Maps 1:1 to future Supabase table `cycle_records`. */
export interface CycleRecord {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string; // ISO
}

export interface CycleTrackerState {
  enabled: boolean;
  records: CycleRecord[];
  userToggled?: boolean;
}

export interface HealthPersistedState {
  version: 1;
  items: HealthRoutineItem[];
  completions: HealthRoutineCompletion[];
  haircareSchedule: HaircareSchedule;
  haircareLogs: HaircareLog[];
  journalEntries: WellnessJournalEntry[];
  cycle: CycleTrackerState;
}

export interface HealthRoutineDraft {
  title: string;
  notes?: string;
  icon: HealthIconId;
  section: RoutineSection;
}

export interface HaircareLogDraft {
  type: HaircareLogType;
  title: string;
  date: string;
  notes?: string;
}

export interface WellnessJournalDraft {
  date: string;
  mood: WellnessMood;
  energy: 1 | 2 | 3 | 4 | 5;
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  notes: string;
  reflection: string;
}

export interface CycleRecordDraft {
  startDate: string;
  endDate?: string;
  notes?: string;
}
