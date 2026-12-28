import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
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
import { formatTime12h } from './utils/dateIST';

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

  const [water, setWater] = useState<number>(INITIAL_WATER_GLASSES);
  const { user, syncStatus } = useAuth();
  const waterEntryIdsRef = useRef<string[]>([]);
  const waterRef = useRef<number>(INITIAL_WATER_GLASSES);
  waterRef.current = water;

  // Pull real water entries from Supabase PostgreSQL whenever signed in & connected
  useEffect(() => {
    if (!user || syncStatus !== 'connected') return;
    let active = true;
    syncApi
      .getWaterToday()
      .then((res) => {
        if (!active) return;
        waterEntryIdsRef.current = res.entries.map((e) => e.id);
        setWater(Math.min(WATER_GOAL_GLASSES, Math.round(res.total_ml / res.glass_size_ml)));
      })
      .catch(() => {
        // Keep local UI responsive if backend is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, [user, syncStatus]);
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
  const todayCompletedIds = routines.completedHabitIdsForDate(routines.todayIST);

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
      const prev = waterRef.current;
      setWater(glasses);
      waterRef.current = glasses;
      if (user && syncStatus === 'connected') {
        const delta = glasses - prev;
        if (delta > 0) {
          for (let i = 0; i < delta; i++) {
            syncApi
              .addWaterEntry(250, routines.todayIST)
              .then((entry) => {
                waterEntryIdsRef.current = [entry.id, ...waterEntryIdsRef.current];
              })
              .catch(() => {});
          }
        } else if (delta < 0) {
          const count = Math.min(-delta, waterEntryIdsRef.current.length);
          const toUndo = waterEntryIdsRef.current.splice(0, count);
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
        pushToast('Hydration goal reached!', 'All 10 glasses filled.', '#B6CBEA');
      }
    },
    [onWaterUpdated, pushToast, routines.todayIST, syncStatus, unlockAchievement, unlockedAchievements, user],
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
        pushToast('Added to Tonight!', `${formatTime12h(draft.scheduledTime)}: ${draft.title}`, draft.color);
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
                      allHabits={routines.allHabits}
                      todayCompletedIds={todayCompletedIds}
                      completionPct={completionPct}
                      todayCompleted={todayCompleted}
                      todayTotal={todayTotal}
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
                      tasks={routines.todayEveningTasks}
                      completedIds={routines.todayEveningCompletedIds}
                      stats={routines.eveningStats}
                      onToggleComplete={routines.toggleEveningCompletion}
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
