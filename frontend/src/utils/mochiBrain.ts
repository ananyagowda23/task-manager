import type { MochiMode, PlayActivity } from '../context/MochiContext';
import type { NavTab } from '../data/homeData';
import { getCurrentMinutesIST } from './dateIST';

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';
export type MochiMood = 'energetic' | 'sleepy' | 'curious' | 'affectionate' | 'mischievous';

export type AutoAction =
  | 'idle'
  | 'curious'
  | 'sitting'
  | 'stretching'
  | 'yawning'
  | 'jumping'
  | 'wander'
  | 'playing'
  | 'happy'
  | 'sleeping'
  | 'waking';

export interface BrainStep {
  action: AutoAction;
  mode: MochiMode;
  playActivity?: PlayActivity;
  durationMs: number;
  pauseAfterMs: number;
  wanderDx?: number; // px relative to safe anchor (negative = left, positive = right)
  wanderDy?: number;
  bubble?: string;
}

export interface BrainMemory {
  lastActions: AutoAction[];
  cooldownUntil: Partial<Record<AutoAction, number>>;
  currentMood: MochiMood;
}

export function getDayPeriodIST(): DayPeriod {
  const mins = getCurrentMinutesIST();
  const hour = Math.floor(mins / 60);
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

const MOOD_WEIGHTS_BY_PERIOD: Record<DayPeriod, Record<MochiMood, number>> = {
  morning: { energetic: 3.0, curious: 2.4, affectionate: 1.5, mischievous: 1.2, sleepy: 0.7 },
  afternoon: { energetic: 2.0, curious: 2.8, affectionate: 1.5, mischievous: 2.0, sleepy: 1.2 },
  evening: { energetic: 0.9, curious: 1.8, affectionate: 3.0, mischievous: 1.0, sleepy: 2.3 },
  night: { energetic: 0.4, curious: 0.9, affectionate: 1.8, mischievous: 0.5, sleepy: 4.0 },
};

const ACTION_WEIGHTS: Record<DayPeriod, Record<AutoAction, number>> = {
  morning: {
    idle: 2.2,
    curious: 2.5,
    sitting: 1.4,
    stretching: 2.8,
    yawning: 1.2,
    jumping: 0.9,
    wander: 2.4,
    playing: 2.2,
    happy: 2.0,
    sleeping: 0.5,
    waking: 0,
  },
  afternoon: {
    idle: 2.2,
    curious: 2.8,
    sitting: 2.1,
    stretching: 1.4,
    yawning: 0.9,
    jumping: 0.85,
    wander: 2.8,
    playing: 2.6,
    happy: 1.5,
    sleeping: 1.1,
    waking: 0,
  },
  evening: {
    idle: 2.6,
    curious: 2.0,
    sitting: 2.9,
    stretching: 1.7,
    yawning: 2.1,
    jumping: 0.25,
    wander: 1.2,
    playing: 1.1,
    happy: 1.4,
    sleeping: 1.9,
    waking: 0,
  },
  night: {
    idle: 1.4,
    curious: 0.8,
    sitting: 1.9,
    stretching: 0.8,
    yawning: 3.0,
    jumping: 0,
    wander: 0.5,
    playing: 0.3,
    happy: 0.5,
    sleeping: 4.2,
    waking: 0,
  },
};

const ACTION_COOLDOWNS_MS: Partial<Record<AutoAction, number>> = {
  stretching: 24000,
  yawning: 26000,
  jumping: 30000,
  wander: 22000,
  playing: 28000,
  happy: 24000,
  sleeping: 42000,
  waking: 18000,
};

const THOUGHT_POOL: Partial<Record<AutoAction, string[]>> = {
  stretching: ['Biiig kitten stretch~', 'Ah, that felt nice!'],
  yawning: ['Yaaawn… cozy air today.', 'Just a little sleepy…'],
  curious: ['Ooh, what is that?', 'Just checking on you!'],
  sitting: ['Keeping you company~', 'Comfy spot right here.'],
  playing: ['Gotcha, tiny butterfly!', 'Bat, bat, yarn ball!', 'Roll-roll-roll~'],
  happy: ['Feeling bouncy today!', "You're doing great!"],
  jumping: ['Boing! Little hop!', 'Wheee~'],
  sleeping: ['Zzz… sweet dreams.', 'Little catnap time…'],
  waking: ['Brrmp! Good to be back!', 'Woke up with a wiggle!'],
  wander: ['Pitter-patter patrol~', 'Exploring this corner!'],
};

function weightedPick<T extends string>(weights: Record<T, number>): T {
  const entries = (Object.entries(weights) as [T, number][]).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r <= 0) return key;
  }
  return entries[0][0];
}

function jitter(base: number, ratio = 0.25): number {
  const factor = 1 + (Math.random() * 2 - 1) * ratio;
  return Math.round(base * factor);
}

export function pickMood(period: DayPeriod): MochiMood {
  const raw = MOOD_WEIGHTS_BY_PERIOD[period];
  return weightedPick({
    energetic: raw.energetic || 1,
    sleepy: raw.sleepy || 1,
    curious: raw.curious || 1,
    affectionate: raw.affectionate || 1,
    mischievous: raw.mischievous || 1,
  });
}

function moodBoost(mood: MochiMood, action: AutoAction): number {
  if (mood === 'energetic' && (action === 'playing' || action === 'wander' || action === 'happy')) return 1.6;
  if (mood === 'sleepy' && (action === 'sleeping' || action === 'yawning' || action === 'sitting')) return 1.7;
  if (mood === 'curious' && (action === 'curious' || action === 'wander')) return 1.6;
  if (mood === 'affectionate' && (action === 'sitting' || action === 'happy')) return 1.5;
  if (mood === 'mischievous' && (action === 'playing' || action === 'wander')) return 1.7;
  return 1;
}

function toMode(action: AutoAction): MochiMode {
  switch (action) {
    case 'wander':
      return 'walking';
    case 'waking':
      return 'shaking';
    default:
      return action;
  }
}

function buildStep(action: AutoAction, period: DayPeriod, allowBubble = true): BrainStep {
  const playChoices: PlayActivity[] = ['ball', 'butterfly', 'roll'];
  const playActivity = action === 'playing'
    ? playChoices[Math.floor(Math.random() * playChoices.length)]
    : undefined;

  const durationMap: Record<AutoAction, number> = {
    idle: 4200,
    curious: 3800,
    sitting: 6800,
    stretching: 3600,
    yawning: 2900,
    jumping: 1350,
    wander: 2400,
    playing: 5200,
    happy: 2800,
    sleeping: period === 'night' ? 14000 : 8800,
    waking: 1800,
  };

  const pauseMap: Record<AutoAction, number> = {
    idle: 5200,
    curious: 6400,
    sitting: 7200,
    stretching: 5800,
    yawning: 6000,
    jumping: 4600,
    wander: 4800,
    playing: 6800,
    happy: 5600,
    sleeping: 3600,
    waking: 3200,
  };

  const pool = THOUGHT_POOL[action];
  const bubble =
    allowBubble && pool && Math.random() < (action === 'wander' ? 0.14 : 0.24)
      ? pool[Math.floor(Math.random() * pool.length)]
      : undefined;

  const wanderDx =
    action === 'wander'
      ? Math.round((Math.random() < 0.5 ? -1 : 1) * (28 + Math.random() * 44))
      : undefined;

  return {
    action,
    mode: toMode(action),
    playActivity,
    durationMs: jitter(durationMap[action], 0.24),
    pauseAfterMs: jitter(pauseMap[action], 0.3),
    wanderDx,
    wanderDy: action === 'wander' ? Math.round((Math.random() - 0.5) * 14) : undefined,
    bubble,
  };
}

/** Picks a varied opening state so every visit feels naturally alive. */
export function pickInitialStep(period: DayPeriod): BrainStep {
  if (period === 'night') {
    return buildStep(Math.random() < 0.6 ? 'sleeping' : 'yawning', period, false);
  }
  const choices: Record<AutoAction, number> = {
    idle: 3.0,
    sitting: 2.4,
    curious: 2.0,
    stretching: period === 'morning' ? 2.2 : 1.0,
    playing: period === 'afternoon' ? 1.6 : 0.8,
    happy: 0.7,
    yawning: 0.6,
    jumping: 0,
    wander: 0,
    sleeping: 0,
    waking: 0,
  };
  return buildStep(weightedPick(choices), period, false);
}

/** Computes the next autonomous step respecting cooldowns, sequences, and context. */
export function pickNextStep(
  memory: BrainMemory,
  nowMs: number,
  activeTab: NavTab,
  isStudying: boolean,
  completedHabits: number,
): BrainStep {
  const period = getDayPeriodIST();
  const last = memory.lastActions[memory.lastActions.length - 1];

  // Natural chained sequences
  if (last === 'sleeping') {
    return buildStep('waking', period);
  }
  if (last === 'waking') {
    return buildStep(Math.random() < 0.72 ? 'stretching' : 'curious', period);
  }
  if (last === 'yawning' && period === 'night' && Math.random() < 0.65) {
    return buildStep('sleeping', period);
  }
  if (last === 'playing' && Math.random() < 0.45) {
    return buildStep('happy', period);
  }

  const base = ACTION_WEIGHTS[period];
  const candidateWeights = {} as Record<AutoAction, number>;

  (Object.keys(base) as AutoAction[]).forEach((action) => {
    if (action === 'waking') {
      candidateWeights[action] = 0;
      return;
    }
    let w = base[action] * moodBoost(memory.currentMood, action);

    // Context awareness by page / activity
    if (isStudying || activeTab === 'Study') {
      if (action === 'sitting') w *= 2.0;
      if (action === 'curious') w *= 1.5;
      if (action === 'yawning' || action === 'sleeping') w *= 1.35;
      if (action === 'wander' || action === 'playing') w *= 0.25;
    } else if (activeTab === 'Vision board') {
      if (action === 'curious' || action === 'playing') w *= 1.7;
    }

    if (completedHabits >= 4 && (action === 'happy' || action === 'playing')) {
      w *= 1.35;
    }

    // Cooldowns & avoid repeating either of the last 2 actions
    const cd = memory.cooldownUntil[action] ?? 0;
    if (nowMs < cd && action !== 'idle' && action !== 'sitting') {
      w *= 0.08;
    }
    const prevAction = memory.lastActions[memory.lastActions.length - 2];
    if (action === last) {
      w *= 0.1;
    } else if (action === prevAction && action !== 'idle' && action !== 'sitting') {
      w *= 0.35;
    }

    candidateWeights[action] = w;
  });

  const chosen = weightedPick(candidateWeights);
  return buildStep(chosen, period);
}

export function getCooldownMs(action: AutoAction): number {
  return ACTION_COOLDOWNS_MS[action] ?? 0;
}
