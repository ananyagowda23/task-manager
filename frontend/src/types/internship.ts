export type ApplicationStatus =
  | 'interested'
  | 'preparing'
  | 'applied'
  | 'oa'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export interface InternshipApplication {
  id: string;
  company: string;
  role: string;
  jobUrl: string;
  description: string;
  location: string;
  workMode: WorkMode;
  duration: string;
  stipend: string;
  deadline: string; // YYYY-MM-DD or ''
  dateApplied: string; // YYYY-MM-DD or ''
  status: ApplicationStatus;
  requiredSkills: string[];
  notes: string;
  nextFollowUpDate: string; // YYYY-MM-DD or ''
  interviewDate: string; // YYYY-MM-DD or ''
  interviewNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type RoleId = 'sde' | 'cloud' | 'data-analyst' | 'ai-ml' | 'backend';

export interface CareerRoleDef {
  id: RoleId;
  title: string;
  shortTitle: string;
  description: string;
  skills: string[];
  roadmapTopicIds: string[]; // Real topic IDs in studyRoadmapSeed.ts
  accent: string;
  surface: string;
  border: string;
  textColor: string;
}

export type PrepCategoryId = 'resume' | 'coding' | 'technical' | 'professional';

export interface PrepChecklistItem {
  id: string;
  category: PrepCategoryId;
  label: string;
  done: boolean;
  isCustom?: boolean;
}

export type CareerEventType = 'deadline' | 'interview' | 'oa' | 'follow-up' | 'prep';

export interface CareerEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: CareerEventType;
  note: string;
  createdAt: string;
}

export interface WeeklyCareerGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  createdAt: string;
}

export interface InternshipState {
  version: 1;
  applications: InternshipApplication[];
  preferredRoleIds: RoleId[];
  prepItems: PrepChecklistItem[];
  events: CareerEvent[];
  weeklyGoals: WeeklyCareerGoal[];
}

export const APPLICATION_STATUS_ORDER: readonly ApplicationStatus[] = [
  'interested',
  'preparing',
  'applied',
  'oa',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
] as const;

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; bg: string; border: string; color: string; dot: string }
> = {
  interested: {
    label: 'Interested',
    bg: '#FAF6F0',
    border: '#E5DAC9',
    color: '#6B5740',
    dot: '#C4A57B',
  },
  preparing: {
    label: 'Preparing to apply',
    bg: '#FFF7E4',
    border: '#EAD09C',
    color: '#7A5418',
    dot: '#E0A83F',
  },
  applied: {
    label: 'Applied',
    bg: '#EEF5FD',
    border: '#BBD3EE',
    color: '#224C7A',
    dot: '#5A8FD1',
  },
  oa: {
    label: 'Online assessment',
    bg: '#F4F1FD',
    border: '#CFC3EE',
    color: '#463580',
    dot: '#7E6BC4',
  },
  interview: {
    label: 'Interview',
    bg: '#FCEBF4',
    border: '#EABFD7',
    color: '#842A5B',
    dot: '#E07AB5',
  },
  offer: {
    label: 'Offer received',
    bg: '#EDF6E2',
    border: '#AFCB85',
    color: '#345318',
    dot: '#7C9A51',
  },
  rejected: {
    label: 'Rejected',
    bg: '#F9F0F2',
    border: '#E3CFD4',
    color: '#785760',
    dot: '#B88996',
  },
  withdrawn: {
    label: 'Withdrawn',
    bg: '#F4F2F0',
    border: '#DDD7D2',
    color: '#6D655E',
    dot: '#A39990',
  },
};

export const EVENT_TYPE_META: Record<
  CareerEventType,
  { label: string; bg: string; border: string; color: string }
> = {
  deadline: { label: 'Deadline', bg: '#FCEBF4', border: '#EBBAD3', color: '#842A5B' },
  interview: { label: 'Interview', bg: '#EDF6E2', border: '#B6D08E', color: '#38571B' },
  oa: { label: 'Online assessment', bg: '#F4F1FD', border: '#CFC3EE', color: '#463580' },
  'follow-up': { label: 'Follow-up', bg: '#FFF7E4', border: '#EAD09C', color: '#7A5418' },
  prep: { label: 'Prep target', bg: '#EEF5FD', border: '#BBD3EE', color: '#224C7A' },
};

export const PREP_CATEGORY_META: Record<
  PrepCategoryId,
  { title: string; accent: string; surface: string; border: string; textColor: string }
> = {
  resume: {
    title: 'Resume',
    accent: '#E07AB5',
    surface: 'linear-gradient(155deg, #FEF2F8 0%, #F9E3EE 100%)',
    border: '#EBC2D8',
    textColor: '#5B1F3F',
  },
  coding: {
    title: 'Coding preparation',
    accent: '#5A8FD1',
    surface: 'linear-gradient(155deg, #F0F6FD 0%, #E1ECF9 100%)',
    border: '#C0D5EE',
    textColor: '#1E3C60',
  },
  technical: {
    title: 'Technical knowledge',
    accent: '#7C9A51',
    surface: 'linear-gradient(155deg, #F2F7EB 0%, #E3ECD4 100%)',
    border: '#C5D5AA',
    textColor: '#2B3E17',
  },
  professional: {
    title: 'Professional preparation',
    accent: '#D49A3A',
    surface: 'linear-gradient(155deg, #FFF9EB 0%, #FBEED0 100%)',
    border: '#E9D3A0',
    textColor: '#563C12',
  },
};
