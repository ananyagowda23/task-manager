import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  HABIT_COIN_VALUE,
  MOCHI_ACCESSORIES,
  MOCHI_OUTFITS,
  ROOM_DECORATIONS,
  type AccessoryId,
  type NavTab,
  type OutfitId,
  type RoomDecorId,
  type StickerId,
} from '../data/homeData';
import { useAuth } from './AuthContext';
import { syncApi, type BackendMochiCatalogueItem } from '../lib/syncService';
import {
  getCooldownMs,
  getDayPeriodIST,
  pickInitialStep,
  pickMood,
  pickNextStep,
  type BrainMemory,
  type MochiMood,
} from '../utils/mochiBrain';

export type MochiMode =
  | 'idle'
  | 'walking'
  | 'running'
  | 'sitting'
  | 'stretching'
  | 'sleeping'
  | 'yawning'
  | 'jumping'
  | 'playing'
  | 'happy'
  | 'curious'
  | 'shaking';

export type PlayActivity = 'ball' | 'butterfly' | 'roll';
export type MochiFacing = 'left' | 'right';

interface PersistedProgression {
  bonusCoins: number;
  spentCoins: number;
  happiness: number;
  affection: number;
  petCount: number;
  ownedAccessories: AccessoryId[];
  equippedAccessory: AccessoryId | null;
  ownedOutfits: OutfitId[];
  equippedOutfit: OutfitId | null;
  ownedDecor: RoomDecorId[];
  activeDecor: RoomDecorId[];
  unlockedAchievements: string[];
  unlockedStickers: StickerId[];
}

const STORAGE_KEY = 'ananyas-room-mochi-v2';

const DEFAULT_PROGRESSION: PersistedProgression = {
  bonusCoins: 0,
  spentCoins: 0,
  happiness: 60,
  affection: 0,
  petCount: 0,
  ownedAccessories: [],
  equippedAccessory: null,
  ownedOutfits: [],
  equippedOutfit: null,
  ownedDecor: [],
  activeDecor: [],
  unlockedAchievements: [],
  unlockedStickers: [],
};

function loadProgression(): PersistedProgression {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESSION;
    const parsed = JSON.parse(raw) as Partial<PersistedProgression>;
    return {
      ...DEFAULT_PROGRESSION,
      ...parsed,
      happiness: Math.min(100, Math.max(0, parsed.happiness ?? DEFAULT_PROGRESSION.happiness)),
    };
  } catch {
    return DEFAULT_PROGRESSION;
  }
}

export interface ToastItem {
  id: number;
  title: string;
  subtitle?: string;
  color: string;
}

const CLICK_MESSAGES = [
  "Let's do this together!",
  "You're doing amazing!",
  'Pet me please!',
  'Mrrp? Playing time!',
  'Can we take a little break?',
  'Purr… your hands are warm.',
  'Are we studying today?',
  'A tiny stretch feels nice~',
] as const;

const TAB_MESSAGES: Record<NavTab, string> = {
  Home: "Let's do this together!",
  'Health & hygiene': "Let's drink some water!",
  Study: 'Ready to learn? Your roadmap is right here!',
  Internship: 'Yay! Every step counts!',
  'Vision board': 'Ooh, pretty things to bat at!',
};

interface MochiContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  mode: MochiMode;
  personalityMood: MochiMood;
  playActivity: PlayActivity;
  facing: MochiFacing;
  wanderOffset: { x: number; y: number };
  speech: string | null;
  sleeping: boolean;
  isPetting: boolean;
  setIsPetting: (petting: boolean) => void;
  toggleSleep: () => void;
  isStudying: boolean;
  setIsStudying: (studying: boolean) => void;
  completedHabitsCount: number;
  setCompletedHabitsCount: (count: number) => void;
  coins: number;
  happiness: number;
  affection: number;
  petCount: number;
  ownedAccessories: AccessoryId[];
  equippedAccessory: AccessoryId | null;
  ownedOutfits: OutfitId[];
  equippedOutfit: OutfitId | null;
  ownedDecor: RoomDecorId[];
  activeDecor: RoomDecorId[];
  unlockedAchievements: string[];
  unlockedStickers: StickerId[];
  bounceKey: number;
  confettiKey: number;
  tabHidden: boolean;
  toasts: ToastItem[];
  pushToast: (title: string, subtitle?: string, color?: string) => void;
  dismissToast: (id: number) => void;
  say: (message: string, durationMs?: number) => void;
  triggerMode: (nextMode: MochiMode, durationMs?: number, playKind?: PlayActivity) => void;
  previewMode: (nextMode: MochiMode) => void;
  triggerCelebration: (message?: string) => void;
  petMochi: () => void;
  onHabitCompleted: (label: string, nextCount: number, isAllDone?: boolean) => void;
  onRoadmapMilestone: (topicName: string, completedTopic: boolean, allDone: boolean) => void;
  onWaterUpdated: (glasses: number, goalReached: boolean) => void;
  onStudyMilestone: (bonusCoins: number) => void;
  unlockAchievement: (
    id: string,
    title: string,
    subtitle: string,
    color: string,
    bonus?: number,
    sticker?: StickerId,
  ) => void;
  buyOrEquipAccessory: (id: AccessoryId) => void;
  buyOrEquipOutfit: (id: OutfitId) => void;
  buyOrToggleDecor: (id: RoomDecorId) => void;
  setWalkState: (state: 'none' | 'walking' | 'running', facing?: MochiFacing) => void;
}

const MochiContext = createContext<MochiContextValue | null>(null);

export function MochiProvider({ children }: { children: ReactNode }) {
  const { user, session } = useAuth();
  const isSignedIn = Boolean(user && session?.access_token);
  const hydratedUserRef = useRef<string | null>(null);
  const mochiSlugToUuidRef = useRef<Map<string, BackendMochiCatalogueItem>>(new Map());
  const [activeTab, setActiveTabState] = useState<NavTab>('Home');
  const [progression, setProgression] = useState<PersistedProgression>(loadProgression);
  const [completedHabitsCount, setCompletedHabitsCount] = useState(0);
  const [isStudying, setIsStudying] = useState(false);
  const [sleepOverride, setSleepOverride] = useState<boolean | null>(null);
  const [transientMode, setTransientMode] = useState<MochiMode | null>(null);
  const [autoMode, setAutoMode] = useState<MochiMode>('idle');
  const [personalityMood, setPersonalityMood] = useState<MochiMood>(() =>
    pickMood(getDayPeriodIST()),
  );
  const [playActivity, setPlayActivity] = useState<PlayActivity>('ball');
  const [locomotion, setLocomotion] = useState<'none' | 'walking' | 'running'>('none');
  const [facing, setFacing] = useState<MochiFacing>('right');
  const [wanderOffset, setWanderOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPetting, setIsPetting] = useState(false);
  const [speech, setSpeech] = useState<string | null>(null);
  const [bounceKey, setBounceKey] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [tabHidden, setTabHidden] = useState(false);

  const speechTimerRef = useRef<number | null>(null);
  const transientTimerRef = useRef<number | null>(null);
  const brainTimerRef = useRef<number | null>(null);
  const brainStepTimerRef = useRef<number | null>(null);
  const brainReturnTimerRef = useRef<number | null>(null);
  const brainTurnTimerRef = useRef<number | null>(null);
  const toastTimersRef = useRef<Set<number>>(new Set());
  const brainMemoryRef = useRef<BrainMemory>({
    lastActions: [],
    cooldownUntil: {},
    currentMood: personalityMood,
  });
  const interruptedUntilRef = useRef<number>(0);
  const liveRef = useRef({ activeTab, isStudying, completedHabitsCount, sleeping: false, tabHidden });
  const toastIdRef = useRef(1);
  const messageIdxRef = useRef(0);
  const playIdxRef = useRef(0);
  const lastHabitReactionAtRef = useRef(0);
  const lastRoadmapReactionAtRef = useRef(0);

  const sleeping = sleepOverride ?? false; // autonomous sleeping handles natural naps; manual moon forces sleep

  liveRef.current = { activeTab, isStudying, completedHabitsCount, sleeping, tabHidden };

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progression));
    } catch {
      // Ignore storage errors
    }
  }, [progression]);

  // Hydrate Mochi catalogue, stats & inventory from backend when signed in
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
        const [catalogue, stats, inventory] = await Promise.all([
          syncApi.getMochiCatalogue(),
          syncApi.getMochiStats(),
          syncApi.listMochiInventory(),
        ]);
        if (cancelled) return;

        const bySlug = new Map<string, BackendMochiCatalogueItem>();
        const byId = new Map<string, BackendMochiCatalogueItem>();
        for (const item of catalogue) {
          bySlug.set(item.slug, item);
          byId.set(item.id, item);
        }
        mochiSlugToUuidRef.current = bySlug;

        const ownedAccessories: AccessoryId[] = [];
        const ownedOutfits: OutfitId[] = [];
        const ownedDecor: RoomDecorId[] = [];
        const activeDecor: RoomDecorId[] = [];
        let equippedAccessory: AccessoryId | null = null;
        let equippedOutfit: OutfitId | null = null;

        for (const inv of inventory) {
          const cat = byId.get(inv.item_id);
          if (!cat) continue;
          if (cat.category === 'accessory') {
            const slug = cat.slug as AccessoryId;
            ownedAccessories.push(slug);
            if (inv.is_equipped) equippedAccessory = slug;
          } else if (cat.category === 'outfit') {
            const slug = cat.slug as OutfitId;
            ownedOutfits.push(slug);
            if (inv.is_equipped) equippedOutfit = slug;
          } else if (cat.category === 'decor') {
            const slug = cat.slug as RoomDecorId;
            ownedDecor.push(slug);
            if (inv.is_equipped) activeDecor.push(slug);
          }
        }

        if (!cancelled) {
          setProgression((prev) => ({
            ...prev,
            happiness: stats.happiness,
            affection: Math.max(prev.affection, stats.affection),
            petCount: Math.max(prev.petCount, stats.pet_count),
            bonusCoins: Math.max(prev.bonusCoins, stats.bonus_coins),
            spentCoins: Math.max(prev.spentCoins, stats.spent_coins),
            ownedAccessories:
              ownedAccessories.length > 0 ? ownedAccessories : prev.ownedAccessories,
            equippedAccessory:
              ownedAccessories.length > 0 ? equippedAccessory : prev.equippedAccessory,
            ownedOutfits: ownedOutfits.length > 0 ? ownedOutfits : prev.ownedOutfits,
            equippedOutfit: ownedOutfits.length > 0 ? equippedOutfit : prev.equippedOutfit,
            ownedDecor: ownedDecor.length > 0 ? ownedDecor : prev.ownedDecor,
            activeDecor: ownedDecor.length > 0 ? activeDecor : prev.activeDecor,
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

  const clearBrainTimers = useCallback(() => {
    if (brainTimerRef.current) window.clearTimeout(brainTimerRef.current);
    if (brainStepTimerRef.current) window.clearTimeout(brainStepTimerRef.current);
    if (brainReturnTimerRef.current) window.clearTimeout(brainReturnTimerRef.current);
    if (brainTurnTimerRef.current) window.clearTimeout(brainTurnTimerRef.current);
  }, []);

  useEffect(() => {
    const toastTimers = toastTimersRef.current;
    return () => {
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (transientTimerRef.current) window.clearTimeout(transientTimerRef.current);
      toastTimers.forEach((id) => window.clearTimeout(id));
      toastTimers.clear();
      clearBrainTimers();
    };
  }, [clearBrainTimers]);

  // Mood gently drifts every few minutes based on IST time of day
  useEffect(() => {
    const id = window.setInterval(() => {
      const nextMood = pickMood(getDayPeriodIST());
      setPersonalityMood(nextMood);
      brainMemoryRef.current.currentMood = nextMood;
    }, 180000);
    return () => window.clearInterval(id);
  }, []);

  const pushToast = useCallback(
    (title: string, subtitle?: string, color = '#F5B8DA') => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, color }]);
      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(timerId);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3400);
      toastTimersRef.current.add(timerId);
    },
    [],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const say = useCallback((message: string, durationMs = 3500) => {
    setSpeech(message);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setSpeech(null), durationMs);
  }, []);

  // Interrupt autonomous state cleanly for user interaction, then resume after pause
  const markUserInterrupt = useCallback((pauseMs = 4500) => {
    interruptedUntilRef.current = Date.now() + pauseMs;
    setWanderOffset({ x: 0, y: 0 });
  }, []);

  // Core autonomous state machine loop (persists across all 7 pages!)
  useEffect(() => {
    if (tabHidden || reducedMotion) {
      clearBrainTimers();
      return;
    }

    let cancelled = false;

    const executeStep = (step: ReturnType<typeof pickNextStep>) => {
      if (cancelled) return;
      const now = Date.now();
      const mem = brainMemoryRef.current;
      mem.lastActions = [...mem.lastActions.slice(-4), step.action];
      const cd = getCooldownMs(step.action);
      if (cd > 0) mem.cooldownUntil[step.action] = now + cd;

      if (step.playActivity) setPlayActivity(step.playActivity);

      if (step.action === 'wander' && step.wanderDx) {
        const dx = step.wanderDx;
        const dy = step.wanderDy ?? 0;

        // Turn naturally toward the destination briefly before walking
        setFacing(dx < 0 ? 'left' : 'right');
        setAutoMode('curious');

        brainTurnTimerRef.current = window.setTimeout(() => {
          if (cancelled || Date.now() < interruptedUntilRef.current || liveRef.current.sleeping) {
            scheduleNext(2600);
            return;
          }
          setAutoMode('walking');
          setWanderOffset({ x: dx, y: dy });

          // Arrive, pause and observe curiously, then turn and walk home smoothly
          brainStepTimerRef.current = window.setTimeout(() => {
            if (cancelled || Date.now() < interruptedUntilRef.current || liveRef.current.sleeping) {
              scheduleNext(2800);
              return;
            }
            setAutoMode(Math.random() < 0.55 ? 'curious' : 'sitting');
            brainReturnTimerRef.current = window.setTimeout(() => {
              if (cancelled || Date.now() < interruptedUntilRef.current || liveRef.current.sleeping) {
                scheduleNext(2800);
                return;
              }
              setFacing(dx < 0 ? 'right' : 'left');
              setAutoMode('walking');
              setWanderOffset({ x: 0, y: 0 });
              brainTimerRef.current = window.setTimeout(() => {
                if (cancelled) return;
                setAutoMode('idle');
                scheduleNext(step.pauseAfterMs);
              }, 1150);
            }, 2600 + Math.random() * 1800);
          }, 1180);
        }, 280);
      } else {
        setAutoMode(step.mode);
        if (step.bubble && !liveRef.current.sleeping) {
          say(step.bubble, 3200);
        }
        brainStepTimerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          // Leave sleeping/waking chained tightly, relax back to idle otherwise
          if (step.action !== 'sleeping' && step.action !== 'yawning') {
            setAutoMode('idle');
          }
          scheduleNext(step.pauseAfterMs);
        }, step.durationMs);
      }
    };

    const scheduleNext = (delayMs: number) => {
      if (cancelled) return;
      brainTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        const now = Date.now();
        if (now < interruptedUntilRef.current || liveRef.current.sleeping) {
          scheduleNext(2600);
          return;
        }
        const next = pickNextStep(
          brainMemoryRef.current,
          now,
          liveRef.current.activeTab,
          liveRef.current.isStudying,
          liveRef.current.completedHabitsCount,
        );
        executeStep(next);
      }, delayMs);
    };

    // Start with a varied, natural opening state on arrival
    if (brainMemoryRef.current.lastActions.length === 0) {
      const opening = pickInitialStep(getDayPeriodIST());
      executeStep(opening);
    } else {
      scheduleNext(4200 + Math.random() * 2600);
    }

    return () => {
      cancelled = true;
      clearBrainTimers();
    };
  }, [clearBrainTimers, reducedMotion, say, tabHidden]);

  const triggerMode = useCallback(
    (nextMode: MochiMode, durationMs = 3200, playKind?: PlayActivity) => {
      markUserInterrupt(durationMs + 2200);
      if (playKind) setPlayActivity(playKind);
      setTransientMode(nextMode);
      if (transientTimerRef.current) window.clearTimeout(transientTimerRef.current);
      if (durationMs > 0) {
        transientTimerRef.current = window.setTimeout(() => setTransientMode(null), durationMs);
      }
    },
    [markUserInterrupt],
  );

  const previewMode = useCallback(
    (nextMode: MochiMode) => {
      if (nextMode === 'sleeping') {
        setSleepOverride(true);
        setTransientMode(null);
        say("Goodnight! I'll sleep too!", 3000);
        return;
      }
      setSleepOverride(false);
      if (nextMode === 'walking' || nextMode === 'running') {
        markUserInterrupt(5200);
        setLocomotion(nextMode);
        if (transientTimerRef.current) window.clearTimeout(transientTimerRef.current);
        transientTimerRef.current = window.setTimeout(() => setLocomotion('none'), 3400);
        say(nextMode === 'running' ? 'Zoomies!!' : 'Pitter patter~', 2600);
        return;
      }
      setLocomotion('none');
      if (nextMode === 'playing') {
        const order: PlayActivity[] = ['ball', 'butterfly', 'roll'];
        const chosen = order[playIdxRef.current % order.length];
        playIdxRef.current += 1;
        triggerMode('playing', 4800, chosen);
        say(
          chosen === 'ball'
            ? 'Catching the yarn ball!'
            : chosen === 'butterfly'
              ? 'Ooh, a tiny butterfly!'
              : 'Belly up! Pet me please!',
          3200,
        );
        return;
      }
      if (nextMode === 'jumping') {
        triggerMode('jumping', 1350);
        say('Boing! Little kitten leap!', 2200);
        return;
      }
      triggerMode(nextMode, nextMode === 'sitting' ? 6000 : 3800);
      if (nextMode === 'stretching') say('Biiig kitten stretch~', 2600);
      if (nextMode === 'yawning') say('Yaaawn… so cozy.', 2600);
      if (nextMode === 'curious') say('Hmm? What is that?', 2600);
      if (nextMode === 'happy') say("You're doing amazing!", 2800);
      if (nextMode === 'sitting') say('Resting my little paws here.', 2800);
    },
    [markUserInterrupt, say, triggerMode],
  );

  const triggerCelebration = useCallback(
    (message?: string) => {
      setBounceKey((k) => k + 1);
      setConfettiKey((k) => k + 1);
      triggerMode('happy', 3200);
      if (message) say(message, 4000);
    },
    [say, triggerMode],
  );

  const setWalkState = useCallback(
    (state: 'none' | 'walking' | 'running', nextFacing?: MochiFacing) => {
      if (state !== 'none') markUserInterrupt(3200);
      setLocomotion(state);
      if (nextFacing) setFacing(nextFacing);
    },
    [markUserInterrupt],
  );

  const setActiveTab = useCallback(
    (tab: NavTab) => {
      setActiveTabState(tab);
      setWanderOffset({ x: 0, y: 0 });
      if (!sleeping) {
        say(TAB_MESSAGES[tab], 3000);
      }
    },
    [say, sleeping],
  );

  const toggleSleep = useCallback(() => {
    const lateNow = getDayPeriodIST() === 'night';
    setSleepOverride((prev) => {
      const next = prev === null ? !lateNow : !prev;
      setTransientMode(null);
      if (!next) {
        // Adorable wake-up shake!
        triggerMode('shaking', 1600);
      }
      say(
        next ? "Goodnight! I'll sleep too!" : "Let's do this together!",
        3200,
      );
      return next;
    });
  }, [say, triggerMode]);

  const unlockAchievement = useCallback(
    (
      id: string,
      title: string,
      subtitle: string,
      color: string,
      bonus = 0,
      sticker?: StickerId,
    ) => {
      let newlyUnlocked = false;
      setProgression((prev) => {
        if (prev.unlockedAchievements.includes(id)) return prev;
        newlyUnlocked = true;
        return {
          ...prev,
          bonusCoins: prev.bonusCoins + bonus,
          happiness: Math.min(100, prev.happiness + 8),
          unlockedAchievements: [...prev.unlockedAchievements, id],
          unlockedStickers:
            sticker && !prev.unlockedStickers.includes(sticker)
              ? [...prev.unlockedStickers, sticker]
              : prev.unlockedStickers,
        };
      });
      pushToast(title, subtitle, color);
      if (newlyUnlocked && (id === 'perfect-day' || id === 'streak-7' || id === 'study-goal')) {
        setConfettiKey((k) => k + 1);
      }
    },
    [pushToast],
  );

  const coins = Math.max(
    0,
    completedHabitsCount * HABIT_COIN_VALUE + progression.bonusCoins - progression.spentCoins,
  );

  const petMochi = useCallback(() => {
    setBounceKey((k) => k + 1);
    const nextPets = progression.petCount + 1;
    const shouldUnlock =
      nextPets >= 3 && !progression.unlockedAchievements.includes('mochi-friend');

    setProgression((prev) => ({
      ...prev,
      petCount: prev.petCount + 1,
      affection: prev.affection + 2,
      happiness: Math.min(100, prev.happiness + 3),
      unlockedAchievements:
        shouldUnlock && !prev.unlockedAchievements.includes('mochi-friend')
          ? [...prev.unlockedAchievements, 'mochi-friend']
          : prev.unlockedAchievements,
      unlockedStickers:
        shouldUnlock && !prev.unlockedStickers.includes('moon')
          ? [...prev.unlockedStickers, 'moon']
          : prev.unlockedStickers,
    }));

    if (isSignedIn) {
      void syncApi.petMochi().catch(() => {});
    }

    if (sleeping) {
      say('Mrrp… cozy sleep pets~', 2800);
      return;
    }

    const pick = nextPets % 4;
    if (pick === 0) triggerMode('curious', 2800);
    else if (pick === 2) triggerMode('happy', 2600);
    else {
      const order: PlayActivity[] = ['ball', 'butterfly', 'roll'];
      triggerMode('playing', 3400, order[playIdxRef.current++ % order.length]);
    }

    if (shouldUnlock) {
      pushToast("Mochi's Best Friend!", 'Sleepy Moon sticker unlocked · +2 affection', '#F5B8DA');
      say("You're doing amazing! Best friends forever!", 3800);
      setConfettiKey((k) => k + 1);
    } else {
      const msg = CLICK_MESSAGES[messageIdxRef.current % CLICK_MESSAGES.length];
      messageIdxRef.current += 1;
      say(msg, 3400);
    }
  }, [isSignedIn, progression.petCount, progression.unlockedAchievements, pushToast, say, sleeping, triggerMode]);

  const onHabitCompleted = useCallback(
    (label: string, nextCount: number, isAllDone = false) => {
      const now = Date.now();
      const canReact = isAllDone || now - lastHabitReactionAtRef.current >= 9000;

      setBounceKey((k) => k + 1);
      setProgression((prev) => ({
        ...prev,
        happiness: Math.min(100, prev.happiness + (isAllDone ? 10 : 4)),
        affection: prev.affection + (isAllDone ? 3 : 1),
      }));

      if (isAllDone) {
        lastHabitReactionAtRef.current = now;
        triggerCelebration('Yay! Every single little thing done!');
        return;
      }

      if (canReact) {
        lastHabitReactionAtRef.current = now;
        const happyPhrases = [
          'Yay! Another little thing done!',
          'Mochi is wagging for you!',
          'So proud of your gentle steps!',
        ];
        triggerMode('happy', 2400);
        say(happyPhrases[nextCount % happyPhrases.length], 2600);
      }

      if (nextCount > 1 && canReact) {
        pushToast(`+${HABIT_COIN_VALUE} coins`, `${label} done!`, '#F5B8DA');
      }
    },
    [pushToast, say, triggerCelebration, triggerMode],
  );

  const onWaterUpdated = useCallback(
    (glasses: number, goalReached: boolean) => {
      if (goalReached) {
        triggerCelebration('Yay! All 10 glasses of water!');
        setProgression((prev) => ({
          ...prev,
          happiness: Math.min(100, prev.happiness + 6),
        }));
      } else if (glasses > 0) {
        setBounceKey((k) => k + 1);
      }
    },
    [triggerCelebration],
  );

  const onStudyMilestone = useCallback(
    (bonusCoins: number) => {
      setProgression((prev) => ({
        ...prev,
        affection: prev.affection + 5,
        happiness: Math.min(100, prev.happiness + 8),
      }));
      triggerCelebration('Can we take a little break? 25 min done!');
      unlockAchievement(
        'study-goal',
        'Focus Spark unlocked!',
        `25 min calm study · +${bonusCoins} coins & +5 affection`,
        '#B6CBEA',
        bonusCoins,
      );
    },
    [triggerCelebration, unlockAchievement],
  );

  const onRoadmapMilestone = useCallback(
    (topicName: string, completedTopic: boolean, allDone: boolean) => {
      const now = Date.now();
      if (allDone) {
        lastRoadmapReactionAtRef.current = now;
        setProgression((prev) => ({
          ...prev,
          happiness: Math.min(100, prev.happiness + 12),
          affection: prev.affection + 6,
          bonusCoins: prev.bonusCoins + 25,
        }));
        triggerCelebration('All roadmap milestones complete!!');
        pushToast('Roadmap Complete!', '+25 bonus coins & +6 affection', '#9BAE64');
        return;
      }

      if (completedTopic) {
        lastRoadmapReactionAtRef.current = now;
        setProgression((prev) => ({
          ...prev,
          happiness: Math.min(100, prev.happiness + 8),
          affection: prev.affection + 3,
          bonusCoins: prev.bonusCoins + 10,
        }));
        triggerCelebration(`Yay! ${topicName} milestone complete!`);
        pushToast(`${topicName} completed!`, '+10 coins · Mochi is cheering!', '#9BAE64');
        return;
      }

      if (now - lastRoadmapReactionAtRef.current >= 6000) {
        lastRoadmapReactionAtRef.current = now;
        setBounceKey((k) => k + 1);
        triggerMode('happy', 2000);
        say(`Nice progress on ${topicName}!`, 2400);
      }
    },
    [pushToast, say, triggerCelebration, triggerMode],
  );

  const buyOrEquipAccessory = useCallback(
    (id: AccessoryId) => {
      const meta = MOCHI_ACCESSORIES.find((a) => a.id === id);
      if (!meta) return;
      const owned = progression.ownedAccessories.includes(id);
      if (owned) {
        const unequipping = progression.equippedAccessory === id;
        setProgression((prev) => ({
          ...prev,
          equippedAccessory: unequipping ? null : id,
        }));
        const cat = mochiSlugToUuidRef.current.get(id);
        if (isSignedIn && cat) {
          void syncApi.equipMochiItem(cat.id, !unequipping).catch(() => {});
        }
        pushToast(
          unequipping ? `Removed ${meta.name}` : `Mochi put on ${meta.name}!`,
          undefined,
          '#F5D867',
        );
        if (!unequipping) triggerMode('happy', 1800);
        return;
      }
      if (coins < meta.cost) return;
      setProgression((prev) => ({
        ...prev,
        spentCoins: prev.spentCoins + meta.cost,
        ownedAccessories: [...prev.ownedAccessories, id],
        equippedAccessory: id,
        affection: prev.affection + 2,
      }));
      const cat = mochiSlugToUuidRef.current.get(id);
      if (isSignedIn && cat) {
        void syncApi
          .buyMochiItem(cat.id)
          .then(() => syncApi.equipMochiItem(cat.id, true))
          .catch(() => {});
      }
      triggerCelebration(`Unlocked ${meta.name}!`);
      pushToast(`Unlocked ${meta.name}!`, '+2 affection', '#F5D867');
    },
    [coins, isSignedIn, progression.equippedAccessory, progression.ownedAccessories, pushToast, triggerCelebration, triggerMode],
  );

  const buyOrEquipOutfit = useCallback(
    (id: OutfitId) => {
      const meta = MOCHI_OUTFITS.find((o) => o.id === id);
      if (!meta) return;
      const owned = progression.ownedOutfits.includes(id);
      if (owned) {
        const unequipping = progression.equippedOutfit === id;
        setProgression((prev) => ({
          ...prev,
          equippedOutfit: unequipping ? null : id,
        }));
        const cat = mochiSlugToUuidRef.current.get(id);
        if (isSignedIn && cat) {
          void syncApi.equipMochiItem(cat.id, !unequipping).catch(() => {});
        }
        pushToast(
          unequipping ? `Took off ${meta.name}` : `Mochi wears ${meta.name}!`,
          undefined,
          meta.color,
        );
        if (!unequipping) triggerMode('happy', 1800);
        return;
      }
      if (coins < meta.cost) return;
      setProgression((prev) => ({
        ...prev,
        spentCoins: prev.spentCoins + meta.cost,
        ownedOutfits: [...prev.ownedOutfits, id],
        equippedOutfit: id,
        affection: prev.affection + 3,
      }));
      const cat = mochiSlugToUuidRef.current.get(id);
      if (isSignedIn && cat) {
        void syncApi
          .buyMochiItem(cat.id)
          .then(() => syncApi.equipMochiItem(cat.id, true))
          .catch(() => {});
      }
      triggerCelebration(`New outfit: ${meta.name}!`);
      pushToast(`Unlocked ${meta.name}!`, '+3 affection', meta.color);
    },
    [coins, isSignedIn, progression.equippedOutfit, progression.ownedOutfits, pushToast, triggerCelebration, triggerMode],
  );

  const buyOrToggleDecor = useCallback(
    (id: RoomDecorId) => {
      const meta = ROOM_DECORATIONS.find((d) => d.id === id);
      if (!meta) return;
      const owned = progression.ownedDecor.includes(id);
      if (owned) {
        const isActive = progression.activeDecor.includes(id);
        setProgression((prev) => ({
          ...prev,
          activeDecor: isActive
            ? prev.activeDecor.filter((x) => x !== id)
            : [...prev.activeDecor, id],
        }));
        const cat = mochiSlugToUuidRef.current.get(id);
        if (isSignedIn && cat) {
          void syncApi.equipMochiItem(cat.id, !isActive).catch(() => {});
        }
        pushToast(
          isActive ? `Tucked away ${meta.name}` : `Placed ${meta.name} in your room!`,
          undefined,
          '#FBF5E6',
        );
        return;
      }
      if (coins < meta.cost) return;
      setProgression((prev) => ({
        ...prev,
        spentCoins: prev.spentCoins + meta.cost,
        ownedDecor: [...prev.ownedDecor, id],
        activeDecor: [...prev.activeDecor, id],
        happiness: Math.min(100, prev.happiness + 4),
      }));
      const cat = mochiSlugToUuidRef.current.get(id);
      if (isSignedIn && cat) {
        void syncApi
          .buyMochiItem(cat.id)
          .then(() => syncApi.equipMochiItem(cat.id, true))
          .catch(() => {});
      }
      triggerCelebration(`Added ${meta.name} to your room!`);
      pushToast(`Unlocked ${meta.name}!`, 'Visible around Mochi!', '#F5D867');
    },
    [coins, isSignedIn, progression.activeDecor, progression.ownedDecor, pushToast, triggerCelebration],
  );

  // Effective animation priority: navigation walk > manual interaction > forced sleep > autonomous brain!
  const mode: MochiMode = useMemo(() => {
    if (locomotion !== 'none') return locomotion;
    if (transientMode) return transientMode;
    if (sleeping) return 'sleeping';
    return autoMode;
  }, [autoMode, locomotion, sleeping, transientMode]);

  const value = useMemo<MochiContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      mode,
      personalityMood,
      playActivity,
      facing,
      wanderOffset,
      speech,
      sleeping: sleeping || mode === 'sleeping',
      isPetting,
      setIsPetting,
      toggleSleep,
      isStudying,
      setIsStudying,
      completedHabitsCount,
      setCompletedHabitsCount,
      coins,
      happiness: progression.happiness,
      affection: progression.affection,
      petCount: progression.petCount,
      ownedAccessories: progression.ownedAccessories,
      equippedAccessory: progression.equippedAccessory,
      ownedOutfits: progression.ownedOutfits,
      equippedOutfit: progression.equippedOutfit,
      ownedDecor: progression.ownedDecor,
      activeDecor: progression.activeDecor,
      unlockedAchievements: progression.unlockedAchievements,
      unlockedStickers: progression.unlockedStickers,
      bounceKey,
      confettiKey,
      tabHidden,
      toasts,
      pushToast,
      dismissToast,
      say,
      triggerMode,
      previewMode,
      triggerCelebration,
      petMochi,
      onHabitCompleted,
      onRoadmapMilestone,
      onWaterUpdated,
      onStudyMilestone,
      unlockAchievement,
      buyOrEquipAccessory,
      buyOrEquipOutfit,
      buyOrToggleDecor,
      setWalkState,
    }),
    [
      activeTab,
      bounceKey,
      buyOrEquipAccessory,
      buyOrEquipOutfit,
      buyOrToggleDecor,
      coins,
      completedHabitsCount,
      confettiKey,
      dismissToast,
      facing,
      isPetting,
      isStudying,
      mode,
      onHabitCompleted,
      onRoadmapMilestone,
      onStudyMilestone,
      onWaterUpdated,
      personalityMood,
      petMochi,
      playActivity,
      previewMode,
      progression,
      pushToast,
      say,
      setActiveTab,
      setWalkState,
      sleeping,
      speech,
      tabHidden,
      toasts,
      toggleSleep,
      triggerCelebration,
      triggerMode,
      unlockAchievement,
      wanderOffset,
    ],
  );

  return <MochiContext.Provider value={value}>{children}</MochiContext.Provider>;
}

export function useMochi() {
  const ctx = useContext(MochiContext);
  if (!ctx) throw new Error('useMochi must be used inside <MochiProvider>');
  return ctx;
}
