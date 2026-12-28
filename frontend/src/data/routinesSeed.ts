import type {
  EveningTask,
  Habit,
  HabitCompletion,
  Weekday,
} from '../types/routines';

const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export function createSeedHabits(): Habit[] {
  const createdAt = new Date().toISOString();
  return [
    {
      id: 'habit-supplements',
      title: 'Supplements',
      description: 'Daily vitamins after breakfast',
      icon: 'pill',
      category: 'Health',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 0,
    },
    {
      id: 'habit-serum',
      title: 'Morning serum',
      description: 'Gentle morning skincare step',
      icon: 'sparkles',
      category: 'Skincare',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 1,
    },
    {
      id: 'habit-lipbalm',
      title: 'Lip balm',
      icon: 'droplet',
      category: 'Self-care',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 2,
    },
    {
      id: 'habit-night-skin',
      title: 'Night skincare',
      description: 'Cleanse & moisturize before sleep',
      icon: 'moon',
      category: 'Skincare',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 3,
    },
    {
      id: 'habit-read',
      title: 'Read 30 minutes',
      icon: 'book',
      category: 'Mindfulness',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 4,
    },
    {
      id: 'habit-study',
      title: 'Study session',
      icon: 'star',
      category: 'Study',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 5,
    },
    {
      id: 'habit-journal',
      title: 'Write journal',
      icon: 'pencil',
      category: 'Mindfulness',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 6,
    },
    {
      id: 'habit-noscreens',
      title: 'No screens before bed',
      icon: 'leaf',
      category: 'Health',
      isActive: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 7,
    },
  ];
}

/** Start fresh at zero historical completions on Day 1. */
export function createSeedCompletions(_habits: Habit[]): HabitCompletion[] {
  return [];
}

export function createSeedEveningTasks(): EveningTask[] {
  const createdAt = new Date().toISOString();
  return [
    {
      id: 'tonight-mochi',
      title: 'check in with Mochi',
      description: 'Say hello and review today gently',
      scheduledTime: '21:30',
      color: '#F5D867',
      isActive: true,
      reminderEnabled: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 0,
    },
    {
      id: 'tonight-screens',
      title: 'screens off',
      description: 'Dim lights and put phone away',
      scheduledTime: '22:00',
      color: '#B6CBEA',
      isActive: true,
      reminderEnabled: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 1,
    },
    {
      id: 'tonight-sleep',
      title: 'sleep',
      description: 'Rest well for tomorrow',
      scheduledTime: '23:00',
      color: '#F5B8DA',
      isActive: true,
      reminderEnabled: true,
      repeatDays: ALL_DAYS,
      createdAt,
      displayOrder: 2,
    },
  ];
}
