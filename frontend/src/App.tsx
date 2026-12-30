import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ActiveDateBar } from './components/ActiveDateBar';
import { AuthModal } from './components/AuthModal';
import { EXPO_EASE } from './components/motion/MotionPrimitives';
import { AmbientDecor } from './components/AmbientDecor';
import { ConfettiBurst } from './components/ConfettiBurst';
import { DailyChecklistCard } from './components/DailyChecklistCard';
import { FocusStreaksRow } from './components/FocusStreaksRow';
import { EditorialHome } from './components/editorial/EditorialHome';
import { FullscreenMenu } from './components/editorial/FullscreenMenu';
import { IntroLoader } from './components/editorial/IntroLoader';
import { HabitModal } from './components/HabitModal';
import { HealthPage } from './components/health/HealthPage';
import { InternshipPage } from './components/internship/InternshipPage';
import { InternshipRoadmapCard } from './components/InternshipRoadmapCard';
import { MochiCard } from './components/MochiCard';
import { MochiCompanion } from './components/MochiCompanion';
import { MochiShopModal } from './components/MochiShopModal';
import { PageViewPlaceholder } from './components/PageViewPlaceholder';
import { Sidebar } from './components/Sidebar';
import { StreakCard } from './components/StreakCard';
import { StudyPage } from './components/study/StudyPage';
import { StudyTimerCard } from './components/StudyTimerCard';
import { ToastStack } from './components/ToastStack';
import { TonightCard } from './components/TonightCard';
import { TonightModal } from './components/TonightModal';
import { VisionBoardPage } from './components/vision/VisionBoardPage';
import { WaterTrackerCard } from './components/WaterTrackerCard';
import { WeeklyLineChart } from './components/WeeklyLineChart';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MochiProvider, useMochi } from './context/MochiContext';
import { syncApi } from './lib/syncService';
import {
  ALL_HABITS_BONUS_COINS,
  INITIAL_WATER_GLASSES,
  STREAK_THRESHOLD,
  STUDY_GOAL_BONUS_COINS,
  WATER_GOAL_GLASSES,
  WEEKLY_BASE_HOURS,
} from './data/homeData';
import { useFocusStreaks, type FocusStreakId } from './hooks/useFocusStreaks';
import { useRoutines, type EveningTaskDraft, type HabitDraft } from './hooks/useRoutines';
import { useStudyTimer, type StudySessionRecord } from './hooks/useStudyTimer';
import type { EveningTask, Habit } from './types/routines';
import { formatPrettyDateIST, formatTime12h, getTodayIST } from './utils/dateIST';

const WATER_STORAGE_KEY = 'ananyas-room-water-v1';

function loadWaterByDate(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(WATER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          out[k] = Math.max(0, Math.min(WATER_GOAL_GLASSES, Math.round(v)));
        }
      }
    }
    return out;
  } catch {
    return {};
  }
}

function RoomShell() {
  const {
    activeTab,
    setActiveTab,
    setIsStudying,
    setCompletedHabitsCount,
    sleeping,
    toggleSleep,
    coins,
    happiness,
    affection,
    ownedAccessories,
    equippedAccessory,
    ownedOutfits,
    equippedOutfit,
    ownedDecor,
    activeDecor,
    unlockedAchievements,
    unlockedStickers,
    bounceKey,
    confettiKey,
    tabHidden,
    toasts,
    pushToast,
    dismissToast,
    say,
    petMochi,
    onHabitCompleted,
    onRoadmapMilestone,
    onWaterUpdated,
    onStudyMilestone,
    unlockAchievement,
    buyOrEquipAccessory,
    buyOrEquipOutfit,
    buyOrToggleDecor,
  } = useMochi();

  const handleRoutineHabitComplete = useCallback(
    (label: string, nextCount: number, totalScheduled: number) => {
      const isAllDone = totalScheduled > 0 && nextCount === totalScheduled;
      onHabitCompleted(label, nextCount, isAllDone);
      if (nextCount === 1 && !unlockedAchievements.includes('first-habit')) {
        unlockAchievement(
          'first-habit',
          'First Little Thing!',
          'Cozy Heart sticker unlocked · +5 coins',
          '#F5B8DA',
          0,
          'heart',
        );
      } else if (
        nextCount === Math.min(STREAK_THRESHOLD, totalScheduled) &&
        totalScheduled > 0 &&
        !unlockedAchievements.includes('streak-7')
      ) {
        unlockAchievement(
          'streak-7',
          '7-Day Streak Glow!',
          'Butter Star sticker unlocked · Mochi is beaming!',
          '#F5D867',
          0,
          'star',
        );
      } else if (
        totalScheduled > 0 &&
        nextCount === totalScheduled &&
        !unlockedAchievements.includes('perfect-day')
      ) {
        unlockAchievement(
          'perfect-day',
          'Perfect Day!',
          `All ${totalScheduled} habits done · +${ALL_HABITS_BONUS_COINS} bonus coins`,
          '#9BAE64',
          ALL_HABITS_BONUS_COINS,
          'flower',
        );
      }
    },
    [onHabitCompleted, unlockAchievement, unlockedAchievements],
  );

  const handleEveningReminder = useCallback(
    (task: EveningTask) => {
      pushToast(
        `${formatTime12h(task.scheduledTime)} · ${task.title}`,
        'Tonight reminder (IST)',
        task.color,
      );
      say(`Time for ${task.title}!`, 4500);
    },
    [pushToast, say],
  );

  const routines = useRoutines({
    onHabitComplete: handleRoutineHabitComplete,
    onEveningReminder: handleEveningReminder,
  });

  const handleFocusStreakComplete = useCallback(
    (id: FocusStreakId, nextStreak: number) => {
      const label = id === 'dsa' ? 'DSA' : 'Guitar';
      const color = id === 'dsa' ? '#B6CBEA' : '#DCD0F7';
      pushToast(
        `${label} logged for today`,
        `${nextStreak} ${nextStreak === 1 ? 'day' : 'days'} in a row`,
        color,
      );
      say(`Nice ${label} session!`, 2800);
    },
    [pushToast, say],
  );

  const focusStreaks = useFocusStreaks({
    onCompleteToday: handleFocusStreakComplete,
  });

  const [activeDate, setActiveDate] = useState<string>(() => getTodayIST());
  const isEditingPastDate = activeDate !== routines.todayIST;

  const [waterByDate, setWaterByDate] = useState<Record<string, number>>(loadWaterByDate);
  const water = waterByDate[activeDate] ?? INITIAL_WATER_GLASSES;
  const { user, syncStatus } = useAuth();
  const waterEntryIdsByDateRef = useRef<Record<string, string[]>>({});
  const waterByDateRef = useRef<Record<string, number>>(waterByDate);
  waterByDateRef.current = waterByDate;

  useEffect(() => {
    try {
      window.localStorage.setItem(WATER_STORAGE_KEY, JSON.stringify(waterByDate));
    } catch {
      // Ignore storage errors
    }
  }, [waterByDate]);

  // Pull real water entries for activeDate from Supabase PostgreSQL whenever signed in & date changes
  useEffect(() => {
    if (!user || syncStatus !== 'connected') return;
    let active = true;
    syncApi
      .getWaterToday(activeDate)
      .then((res) => {
        if (!active) return;
        waterEntryIdsByDateRef.current[activeDate] = res.entries.map((e) => e.id);
        const glasses = Math.min(WATER_GOAL_GLASSES, Math.round(res.total_ml / res.glass_size_ml));
        setWaterByDate((prev) => ({ ...prev, [activeDate]: glasses }));
      })
      .catch(() => {
        // Keep local UI responsive if backend is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, [activeDate, user, syncStatus]);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [loaderReady, setLoaderReady] = useState<boolean>(false);
  const handleLoaderReady = useCallback(() => setLoaderReady(true), []);

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [tonightModalOpen, setTonightModalOpen] = useState(false);
  const [editingTonight, setEditingTonight] = useState<EveningTask | null>(null);

  const handleStudyComplete = useCallback(
    (record: StudySessionRecord) => {
      const mins = Math.round(record.durationSec / 60);
      onStudyMilestone(STUDY_GOAL_BONUS_COINS);
      say(`Yay! ${mins} min study done! I'm proud of you!`, 5000);
    },
    [onStudyMilestone, say],
  );

  const studyTimer = useStudyTimer({ onSessionComplete: handleStudyComplete });

  useEffect(() => {
    setIsStudying(studyTimer.running);
  }, [studyTimer.running, setIsStudying]);

  const { todayCompleted, todayTotal, completionPct, currentStreak, todayQualifies, thresholdForToday } =
    routines.streakSummary;

  useEffect(() => {
    setCompletedHabitsCount(todayCompleted);
  }, [setCompletedHabitsCount, todayCompleted]);

  const weekHours = (WEEKLY_BASE_HOURS + studyTimer.todayStats.totalTodaySec / 3600).toFixed(1);
  const activeHabitStats = routines.getHabitStatsForDate(activeDate);
  const activeCompletedIds = activeHabitStats.completedIds;
  const activeEveningTasks = routines.getEveningTasksForDate(activeDate);
  const activeEveningCompletedIds = routines.getEveningCompletedIdsForDate(activeDate);
  const activeEveningStats = routines.getEveningStatsForDate(activeDate);

  const studyCardProps = {
    mode: studyTimer.mode,
    activeMode: studyTimer.activeMode,
    status: studyTimer.status,
    running: studyTimer.running,
    paused: studyTimer.paused,
    completed: studyTimer.completed,
    targetMin: studyTimer.targetMin,
    elapsedSec: studyTimer.elapsedSec,
    remainingSec: studyTimer.remainingSec,
    progress: studyTimer.progress,
    soundMode: studyTimer.soundMode,
    lastCompleted: studyTimer.lastCompleted,
    todayStats: studyTimer.todayStats,
    focusOverlayOpen: studyTimer.focusOverlayOpen,
    onSetFocusOverlayOpen: studyTimer.setFocusOverlayOpen,
    onStart: studyTimer.start,
    onPause: studyTimer.pause,
    onResume: studyTimer.resume,
    onReset: studyTimer.reset,
    onSetMode: studyTimer.setMode,
    onSetDurationMinutes: studyTimer.setDurationMinutes,
    onCycleSoundMode: studyTimer.cycleSoundMode,
  };

  const handleSetWater = useCallback(
    (glasses: number) => {
      const targetDate = activeDate;
      const prev = waterByDateRef.current[targetDate] ?? INITIAL_WATER_GLASSES;
      setWaterByDate((map) => ({ ...map, [targetDate]: glasses }));
      waterByDateRef.current = { ...waterByDateRef.current, [targetDate]: glasses };
      if (user && syncStatus === 'connected') {
        const delta = glasses - prev;
        if (delta > 0) {
          for (let i = 0; i < delta; i++) {
            syncApi
              .addWaterEntry(250, targetDate)
              .then((entry) => {
                const list = waterEntryIdsByDateRef.current[targetDate] ?? [];
                waterEntryIdsByDateRef.current[targetDate] = [entry.id, ...list];
              })
              .catch(() => {});
          }
        } else if (delta < 0) {
          const list = waterEntryIdsByDateRef.current[targetDate] ?? [];
          const count = Math.min(-delta, list.length);
          const toUndo = list.splice(0, count);
          waterEntryIdsByDateRef.current[targetDate] = list;
          toUndo.forEach((eid) => {
            syncApi.undoWaterEntry(eid).catch(() => {});
          });
        }
      }
      const reached = glasses === WATER_GOAL_GLASSES;
      onWaterUpdated(glasses, reached);
      if (reached && !unlockedAchievements.includes('water-goal')) {
        unlockAchievement(
          'water-goal',
          'Hydration Star!',
          '2.5 L daily water goal reached!',
          '#B6CBEA',
        );
      } else if (reached) {
        pushToast(
          'Hydration goal reached!',
          `All 10 glasses logged for ${formatPrettyDateIST(targetDate)}.`,
          '#B6CBEA',
        );
      }
    },
    [activeDate, onWaterUpdated, pushToast, syncStatus, unlockAchievement, unlockedAchievements, user],
  );

  const handleSaveHabit = useCallback(
    (draft: HabitDraft) => {
      if (editingHabit) {
        routines.updateHabit(editingHabit.id, draft);
        pushToast('Habit updated', draft.title, '#F5B8DA');
      } else {
        routines.addHabit(draft);
        pushToast('Added little thing!', draft.title, '#F5B8DA');
      }
    },
    [editingHabit, pushToast, routines],
  );

  const handleDeleteHabit = useCallback(
    (id: string) => {
      routines.deleteHabit(id);
      pushToast('Habit removed', 'Past completion records preserved.', '#FBF5E6');
    },
    [pushToast, routines],
  );

  const handleSaveTonight = useCallback(
    (draft: EveningTaskDraft) => {
      if (editingTonight) {
        routines.updateEveningTask(editingTonight.id, draft);
        pushToast('Evening task updated', draft.title, draft.color);
      } else {
        routines.addEveningTask(draft);
        pushToast('Added to Tonight', draft.title, draft.color);
      }
    },
    [editingTonight, pushToast, routines],
  );

  const handleDeleteTonight = useCallback(
    (id: string) => {
      routines.deleteEveningTask(id);
      pushToast('Evening task removed', undefined, '#FBF5E6');
    },
    [pushToast, routines],
  );

  const handleStickerClick = useCallback(
    (message: string) => pushToast(message, undefined, '#FBF5E6'),
    [pushToast],
  );

  const isHome = activeTab === 'Home';

  return (
    <div className="room-canvas relative" data-tab-hidden={tabHidden ? 'true' : 'false'}>
      <AmbientDecor />

      <IntroLoader onReady={handleLoaderReady} />

      <div className="relative z-10 flex flex-wrap gap-[20px] w-full">
        {!isHome && <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />}

        <main className={isHome ? 'w-full min-w-0' : 'room-main'}>
          <AnimatePresence mode="wait">
            {isHome ? (
              <motion.div
                key="page-home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EXPO_EASE }}
              >
                <EditorialHome
                  ready={loaderReady}
                  onOpenMenu={() => setMenuOpen(true)}
                  onSelectTab={setActiveTab}
                  onOpenFocus={() => studyTimer.setFocusOverlayOpen(true)}
                  onOpenShop={() => setShopOpen(true)}
                  streak={currentStreak}
                  todayCompleted={todayCompleted}
                  todayTotal={todayTotal}
                  completionPct={completionPct}
                  water={water}
                  weekHours={weekHours}
                  coins={coins}
                  studyTodayMin={Math.floor(studyTimer.todayStats.totalTodaySec / 60)}
                  activeDateBar={
                    <ActiveDateBar
                      activeDate={activeDate}
                      todayIST={routines.todayIST}
                      onChangeDate={setActiveDate}
                    />
                  }
                  streakCard={
                    <StreakCard
                      streak={currentStreak}
                      todayQualifies={todayQualifies}
                      thresholdForToday={thresholdForToday}
                      todayCompleted={todayCompleted}
                      todayTotal={todayTotal}
                      completionPct={completionPct}
                      weekHours={weekHours}
                      weekThings={routines.weeklyThingsTotal}
                      series={routines.weeklySeries}
                    />
                  }
                  weeklyChart={
                    <WeeklyLineChart series={routines.weeklySeries} todayTotal={todayTotal} />
                  }
                  focusStreaks={
                    <FocusStreaksRow
                      activeDate={activeDate}
                      dsa={focusStreaks.dsa}
                      guitar={focusStreaks.guitar}
                      onToggleToday={focusStreaks.toggleToday}
                      onToggleDate={focusStreaks.toggleDate}
                    />
                  }
                  studyTimer={<StudyTimerCard {...studyCardProps} />}
                  waterTracker={<WaterTrackerCard water={water} onSetWater={handleSetWater} />}
                  checklist={
                    <DailyChecklistCard
                      activeDate={activeDate}
                      allHabits={routines.allHabits}
                      todayCompletedIds={activeCompletedIds}
                      completionPct={activeHabitStats.pct}
                      todayCompleted={activeHabitStats.completed}
                      todayTotal={activeHabitStats.total}
                      availableHistoryDates={routines.availableHistoryDates}
                      getHistoryForDate={routines.getHistoryForDate}
                      onToggleHabit={routines.toggleHabitCompletion}
                      onAddClick={() => {
                        setEditingHabit(null);
                        setHabitModalOpen(true);
                      }}
                      onEditClick={(habit) => {
                        setEditingHabit(habit);
                        setHabitModalOpen(true);
                      }}
                      onToggleActive={routines.toggleHabitActive}
                      onReorder={routines.reorderHabits}
                      onStickerClick={handleStickerClick}
                    />
                  }
                  roadmap={<InternshipRoadmapCard onMilestoneChange={onRoadmapMilestone} />}
                  mochiCard={
                    <MochiCard
                      completedCount={todayCompleted}
                      coins={coins}
                      happiness={happiness}
                      affection={affection}
                      sleeping={sleeping}
                      equippedAccessory={equippedAccessory}
                      bounceKey={bounceKey}
                      onToggleSleep={toggleSleep}
                      onPet={petMochi}
                      onOpenShop={() => setShopOpen(true)}
                      onStickerClick={handleStickerClick}
                    />
                  }
                  tonightCard={
                    <TonightCard
                      activeDate={activeDate}
                      tasks={activeEveningTasks}
                      completedIds={activeEveningCompletedIds}
                      stats={activeEveningStats}
                      onToggleComplete={(taskId) => routines.toggleEveningCompletion(taskId, activeDate)}
                      onToggleReminder={routines.toggleEveningReminder}
                      onAddClick={() => {
                        setEditingTonight(null);
                        setTonightModalOpen(true);
                      }}
                      onEditClick={(task) => {
                        setEditingTonight(task);
                        setTonightModalOpen(true);
                      }}
                      onReorder={routines.reorderEveningTasks}
                      onStickerClick={handleStickerClick}
                    />
                  }
                />
              </motion.div>
            ) : activeTab === 'Health & hygiene' ? (
              <HealthPage
                key="page-health-hygiene"
                water={water}
                onSetWater={handleSetWater}
              />
            ) : activeTab === 'Study' ? (
              <StudyPage
                key="page-study"
                studyCardProps={studyCardProps}
                studySessions={studyTimer.sessions}
                activeElapsedSec={
                  studyTimer.running || studyTimer.paused ? studyTimer.elapsedSec : 0
                }
              />
            ) : activeTab === 'Internship' ? (
              <InternshipPage key="page-internship" />
            ) : activeTab === 'Vision board' ? (
              <VisionBoardPage key="page-vision-board" />
            ) : (
              <PageViewPlaceholder
                key={`page-${activeTab}`}
                tab={activeTab}
                onReturnHome={() => setActiveTab('Home')}
              />
            )}
          </AnimatePresence>
        </main>

      </div>

      <FullscreenMenu
        open={menuOpen}
        activeTab={activeTab}
        onClose={() => setMenuOpen(false)}
        onSelectTab={setActiveTab}
        onOpenShop={() => setShopOpen(true)}
        onOpenFocus={() => studyTimer.setFocusOverlayOpen(true)}
      />

      <MochiCompanion />
      <ConfettiBurst triggerKey={confettiKey} />

      <HabitModal
        open={habitModalOpen}
        editingHabit={editingHabit}
        onClose={() => setHabitModalOpen(false)}
        onSave={handleSaveHabit}
        onDelete={handleDeleteHabit}
      />

      <TonightModal
        open={tonightModalOpen}
        editingTask={editingTonight}
        onClose={() => setTonightModalOpen(false)}
        onSave={handleSaveTonight}
        onDelete={handleDeleteTonight}
      />

      <MochiShopModal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        coins={coins}
        happiness={happiness}
        affection={affection}
        ownedAccessories={ownedAccessories}
        equippedAccessory={equippedAccessory}
        ownedOutfits={ownedOutfits}
        equippedOutfit={equippedOutfit}
        ownedDecor={ownedDecor}
        activeDecor={activeDecor}
        unlockedAchievements={unlockedAchievements}
        unlockedStickers={unlockedStickers}
        onBuyOrEquipAccessory={buyOrEquipAccessory}
        onBuyOrEquipOutfit={buyOrEquipOutfit}
        onBuyOrToggleDecor={buyOrToggleDecor}
      />

      <AuthModal />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Subtle sticky pill reminding you whenever you're editing a past day */}
      <AnimatePresence>
        {isEditingPastDate && (
          <motion.div
            key="past-date-pill"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.24, ease: EXPO_EASE }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[110] rounded-full bg-[#141414] text-[#FFFDF8] pl-4 pr-2 py-1.5 shadow-[0_12px_28px_rgba(20,20,20,0.28)] flex items-center gap-3 text-[12.5px] font-semibold whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#F5D867]" />
              Editing {formatPrettyDateIST(activeDate)}
            </span>
            <button
              type="button"
              onClick={() => setActiveDate(routines.todayIST)}
              className="rounded-full bg-[#F5B8DA] hover:bg-[#F5D867] text-[#141414] border-0 px-3 py-1 text-[11.5px] font-bold cursor-pointer transition-colors"
            >
              Back to today
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <MochiProvider>
          <RoomShell />
        </MochiProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
