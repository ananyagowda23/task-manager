export const NAV_TABS = [
  'Home',
  'Health & hygiene',
  'Study',
  'Internship',
  'Vision board',
] as const;

export type NavTab = (typeof NAV_TABS)[number];

export const DAILY_HABITS = [
  'Supplements',
  'Morning serum',
  'Lip balm',
  'Night skincare',
  'Read 30 minutes',
  'Study session',
  'Write journal',
  'No screens before bed',
] as const;

export const WEEKLY_HISTORY = [
  { label: 'Sat', count: 5, x: 30, y: 55 },
  { label: 'Sun', count: 4, x: 90, y: 68 },
  { label: 'Mon', count: 7, x: 150, y: 29 },
  { label: 'Tue', count: 6, x: 210, y: 42 },
  { label: 'Wed', count: 8, x: 270, y: 16 },
  { label: 'Thu', count: 5, x: 330, y: 55 },
] as const;

export const WEEKLY_BASE_THINGS = 35;
export const WEEKLY_BASE_HOURS = 14;
export const STREAK_THRESHOLD = 4;
export const STREAK_MILESTONES = [7, 14, 30] as const;
export const WATER_GOAL_GLASSES = 10;
export const LITRES_PER_GLASS = 0.25;
export const INITIAL_WATER_GLASSES = 3;
export const ALL_HABITS_BONUS_COINS = 20;
export const HABIT_COIN_VALUE = 5;
export const STUDY_GOAL_SECONDS = 25 * 60;
export const STUDY_GOAL_BONUS_COINS = 10;

export const ROADMAP_TOPICS = [
  { name: 'SQL', pct: '60%' },
  { name: 'Python', pct: '75%' },
  { name: 'Statistics', pct: '40%' },
  { name: 'System design', pct: '15%' },
] as const;

export const TONIGHT_REMINDERS = [
  { text: '9:30 pm: check in with Mochi', bg: '#F5D867' },
  { text: '10:00 pm: screens off', bg: '#B6CBEA' },
  { text: '11:00 pm: sleep', bg: '#F5B8DA' },
] as const;

export type AccessoryId = 'bow' | 'glasses' | 'scarf' | 'crown';

export interface MochiAccessory {
  id: AccessoryId;
  name: string;
  cost: number;
  note: string;
}

export const MOCHI_ACCESSORIES: readonly MochiAccessory[] = [
  { id: 'bow', name: 'Pink Bow', cost: 15, note: 'A sweet ear ribbon' },
  { id: 'glasses', name: 'Tiny Glasses', cost: 25, note: 'Study buddy mode' },
  { id: 'scarf', name: 'Butter Scarf', cost: 30, note: 'Extra cozy warmth' },
  { id: 'crown', name: 'Golden Crown', cost: 50, note: 'For milestone days' },
] as const;

export type OutfitId = 'sweater' | 'hoodie' | 'cape';

export interface MochiOutfit {
  id: OutfitId;
  name: string;
  cost: number;
  color: string;
  note: string;
}

export const MOCHI_OUTFITS: readonly MochiOutfit[] = [
  { id: 'sweater', name: 'Blush Sweater', cost: 20, color: '#F5B8DA', note: 'Soft knit comfort' },
  { id: 'hoodie', name: 'Sky Hoodie', cost: 35, color: '#B6CBEA', note: 'Cozy study vibes' },
  { id: 'cape', name: 'Sage Cape', cost: 45, color: '#9BAE64', note: 'Little explorer' },
] as const;

export type RoomDecorId = 'rug' | 'plant' | 'stars';

export interface RoomDecor {
  id: RoomDecorId;
  name: string;
  cost: number;
  note: string;
}

export const ROOM_DECORATIONS: readonly RoomDecor[] = [
  { id: 'rug', name: 'Woven Mat', cost: 15, note: 'Soft spot under Mochi' },
  { id: 'plant', name: 'Sprout Pot', cost: 25, note: 'Tiny leafy friend' },
  { id: 'stars', name: 'Paper Stars', cost: 35, note: 'Gentle room sparkle' },
] as const;

export type StickerId = 'star' | 'flower' | 'moon' | 'heart';

export interface CollectibleSticker {
  id: StickerId;
  name: string;
  unlockHint: string;
  color: string;
}

export const COLLECTIBLE_STICKERS: readonly CollectibleSticker[] = [
  { id: 'heart', name: 'Cozy Heart', unlockHint: 'Complete 1 habit', color: '#F5B8DA' },
  { id: 'star', name: 'Butter Star', unlockHint: 'Reach a 7-day streak', color: '#F5D867' },
  { id: 'moon', name: 'Sleepy Moon', unlockHint: 'Pet Mochi 3 times', color: '#B6CBEA' },
  { id: 'flower', name: 'Garden Blossom', unlockHint: 'Complete all 8 habits', color: '#9BAE64' },
] as const;

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  badgeColor: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first-habit',
    title: 'First Little Thing',
    description: 'You started gently today.',
    badgeColor: '#F5B8DA',
  },
  {
    id: 'streak-7',
    title: '7-Day Glow',
    description: 'A lovely week of small steps!',
    badgeColor: '#F5D867',
  },
  {
    id: 'water-goal',
    title: 'Hydration Star',
    description: 'All 10 glasses (2.5 L) filled!',
    badgeColor: '#B6CBEA',
  },
  {
    id: 'perfect-day',
    title: 'Perfect Day',
    description: 'All 8 habits done — +20 bonus coins!',
    badgeColor: '#9BAE64',
  },
  {
    id: 'mochi-friend',
    title: "Mochi's Best Friend",
    description: 'Mochi loves all the gentle pets.',
    badgeColor: '#F5B8DA',
  },
  {
    id: 'study-goal',
    title: 'Focus Spark',
    description: '25 minutes of calm study complete!',
    badgeColor: '#B6CBEA',
  },
] as const;

export const MOCHI_RANDOM_MESSAGES = [
  "Good morning! Let's make today count!",
  'Small steps are still wonderful progress.',
  "I'm proud of you!",
  "Let's drink some water!",
  'Stretch your shoulders for a moment~',
  'Mochi loves hanging out in your room.',
  "You're doing way better than you think!",
] as const;

export const MOCHI_TAB_MESSAGES: Record<NavTab, string> = {
  Home: 'Home sweet cozy room!',
  'Health & hygiene': "Let's drink some water!",
  Study: 'Learning gently beside you~',
  Internship: "You've got this, I'm cheering!",
  'Vision board': 'Dreaming big with you!',
};
