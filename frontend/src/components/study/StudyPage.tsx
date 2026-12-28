import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';
import { EXPO_EASE, FadeRise, WordReveal } from '../motion/MotionPrimitives';
import type { StudyTimerCardProps } from '../StudyTimerCard';
import type { StudySessionRecord } from '../../hooks/useStudyTimer';
import { useStudyStore } from '../../hooks/useStudyStore';
import type { DailyStudyGoal, RoadmapTopicSeed, TopicStatus } from '../../types/study';
import { getTodayIST } from '../../utils/dateIST';
import { AiRadarSection } from './AiRadarSection';
import { LearningInsightsCard } from './LearningInsightsCard';
import { ProjectsSection } from './ProjectsSection';
import { RoadmapTracksSection } from './RoadmapTracksSection';
import { StudyNotesSection } from './StudyNotesSection';
import { StudyOverview } from './StudyOverview';
import { TodaysStudyPlanCard } from './TodaysStudyPlanCard';

const SECTION_LINKS = [
  { id: 'study-overview', label: 'Overview' },
  { id: 'study-roadmap', label: 'Roadmap' },
  { id: 'study-notes', label: 'Notes' },
  { id: 'study-projects', label: 'Projects' },
  { id: 'study-plan', label: "Today's plan" },
  { id: 'study-ai-radar', label: 'AI Radar' },
  { id: 'study-insights', label: 'Insights' },
] as const;

interface StudyPageProps {
  studyCardProps: StudyTimerCardProps;
  studySessions: StudySessionRecord[];
  activeElapsedSec: number;
}

export function StudyPage({
  studyCardProps,
  studySessions,
  activeElapsedSec,
}: StudyPageProps) {
  const { pushToast, triggerMode, triggerCelebration, onRoadmapMilestone, say } = useMochi();
  const [showMigrationNote, setShowMigrationNote] = useState(true);

  const handleTopicStatusChange = useCallback(
    (topic: RoadmapTopicSeed, nextStatus: TopicStatus, trackCompleted: boolean) => {
      if (trackCompleted) {
        onRoadmapMilestone(topic.title, true, true);
        return;
      }
      if (nextStatus === 'completed') {
        onRoadmapMilestone(topic.title, true, false);
      } else if (nextStatus === 'learning') {
        say(`Ooh, learning ${topic.title} together!`, 3000);
      }
    },
    [onRoadmapMilestone, say],
  );

  const handleDailyGoalComplete = useCallback(
    (goal: DailyStudyGoal, allDone: boolean) => {
      if (allDone) {
        triggerCelebration("All of today's study goals done!");
        pushToast("Today's study plan complete!", 'Mochi is beaming at you!', '#F5B8DA');
      } else {
        triggerMode('happy', 2000);
        pushToast('Study goal checked off!', goal.title, '#B6CBEA');
      }
    },
    [pushToast, triggerCelebration, triggerMode],
  );

  const store = useStudyStore({
    sessions: studySessions,
    activeElapsedSec,
    onTopicStatusChange: handleTopicStatusChange,
    onDailyGoalComplete: handleDailyGoalComplete,
  });

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${getTodayIST()}T12:00:00Z`));

  const weeklyTotalHours = store.weeklyActivity.reduce((s, d) => s + d.hours, 0);
  const todayMinutesLogged = Math.floor(studyCardProps.todayStats.totalTodaySec / 60);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: EXPO_EASE }}
      className="relative flex flex-col gap-8 pb-[110px] font-soft"
    >
      {/* Subtle drifting studio pastel orbs (GPU-composited, lightweight) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <span className="health-orb-c absolute top-[8%] right-[6%] w-[360px] h-[360px] rounded-full opacity-40" />
        <span className="health-orb-d absolute bottom-[12%] left-[18%] w-[380px] h-[380px] rounded-full opacity-35" />
      </div>

      {/* Editorial Studio Header */}
      <header className="relative z-10 rounded-[28px] border-[1.5px] border-[#DFD2DA] px-5 sm:px-8 py-6 sm:py-7 overflow-hidden"
        style={{
          background:
            'linear-gradient(145deg, rgba(255,253,248,0.96) 0%, rgba(235,243,253,0.92) 48%, rgba(252,237,245,0.92) 100%)',
          boxShadow: '0 8px 28px rgba(138, 43, 99, 0.06)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#5C4C63]">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#5A8FD1]" />
              {todayFormatted} · IST
            </span>
            <h1 className="font-serif-editorial m-0 text-[40px] sm:text-[54px] font-bold leading-[0.98] tracking-[-0.025em]">
              <WordReveal
                text="Your little learning studio"
                wordClassName="health-title-shimmer"
                stagger={0.055}
                duration={0.78}
              />
            </h1>
            <p className="m-0 font-sans text-[15px] sm:text-[16px] font-medium text-[#664A5B]">
              Quiet focus, steady tracks, and gentle curiosity every day.
            </p>
          </div>

          <nav className="flex flex-wrap gap-1.5" aria-label="Study page sections">
            {SECTION_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollTo(link.id)}
                className="rounded-full bg-white/85 hover:bg-[#141414] hover:text-white border border-[#DECED8] px-3.5 py-1.5 text-[12.5px] font-bold text-[#4C3944] cursor-pointer transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Transparent note when legacy Roadmap data was carried over */}
        {store.legacyMigration && showMigrationNote && (
          <div className="mt-4 rounded-[16px] bg-white/80 border border-[#C6D5AE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#354E1B]">
            <span>
              <strong>Previous Roadmap merged:</strong>{' '}
              carried over{' '}
              {store.legacyMigration.topics.map((t) => `${t.name} (${t.progress}%)`).join(' · ')}
              {' '}into your 7-track learning roadmap. Original Home widget stays intact.
            </span>
            <button
              type="button"
              onClick={() => setShowMigrationNote(false)}
              className="bg-transparent border-0 text-[12px] font-bold text-[#537330] cursor-pointer underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </header>

      {/* 1. Study Dashboard Overview + Live Timer */}
      <FadeRise className="relative z-10" immediate delay={0.08}>
        <StudyOverview
          totalStudyHours={store.overallStats.totalStudyHours}
          completedSessionsCount={store.overallStats.completedSessionsCount}
          overallPct={store.overallStats.overallPct}
          completedTopics={store.overallStats.completedTopics}
          totalTopics={store.overallStats.totalTopics}
          learningTopics={store.overallStats.learningTopics}
          streakDays={store.overallStats.streakDays}
          todaysGoalsCompleted={store.todaysGoalsStats.completed}
          todaysGoalsTotal={store.todaysGoalsStats.total}
          todaysGoalsPct={store.todaysGoalsStats.pct}
          dailyTargetMinutes={store.dailyTargetMinutes}
          weeklyActivity={store.weeklyActivity}
          currentFocusTopic={store.overallStats.currentFocusTopic}
          studyCardProps={studyCardProps}
          onJumpToRoadmap={() => scrollTo('study-roadmap')}
          onJumpToPlan={() => scrollTo('study-plan')}
        />
      </FadeRise>

      {/* 2. Complete 7-Track Interactive Learning Roadmap */}
      <FadeRise className="relative z-10">
        <RoadmapTracksSection
          tracks={store.allActiveTracks}
          trackById={store.activeTrackById}
          trackStatsById={store.trackStatsById}
          topicsByTrack={store.topicsByTrack}
          isTracksCustomized={store.isTracksCustomized}
          isTrackTopicsCustomized={store.isTrackTopicsCustomized}
          continueLearningTopics={store.continueLearningTopics}
          nextRecommendedTopic={store.nextRecommendedTopic}
          getTopicRecord={store.getTopicRecord}
          getTopicSubtopics={store.getTopicSubtopics}
          onAddCustomTrack={store.addCustomTrack}
          onUpdateTrackMeta={store.updateTrackMeta}
          onDeleteTrack={store.deleteTrack}
          onResetTracks={store.resetTracks}
          onSetTopicStatus={store.setTopicStatus}
          onAddCustomTopic={store.addCustomTopic}
          onUpdateTopicMeta={store.updateTopicMeta}
          onDeleteTopic={store.deleteTopic}
          onMoveTopic={store.moveTopicInTrack}
          onResetTrackTopics={store.resetTrackTopics}
          onToggleSubtopic={store.toggleTopicSubtopic}
          onAddSubtopic={store.addTopicSubtopic}
          onRenameSubtopic={store.renameTopicSubtopic}
          onRemoveSubtopic={store.removeTopicSubtopic}
          onMoveSubtopic={store.moveTopicSubtopic}
          onResetSubtopics={store.resetTopicSubtopics}
        />
      </FadeRise>

      {/* 3. Categorized Short Notes (AI, Cloud, DSA, SQL, etc.) */}
      <FadeRise className="relative z-10">
        <StudyNotesSection tracks={store.allActiveTracks} />
      </FadeRise>

      {/* 4. Personal Projects & Progress */}
      <FadeRise className="relative z-10">
        <ProjectsSection />
      </FadeRise>

      {/* 5. Today's Study Plan */}
      <FadeRise className="relative z-10">
        <TodaysStudyPlanCard
          goals={store.todaysGoals}
          stats={store.todaysGoalsStats}
          tracks={store.allActiveTracks}
          trackById={store.activeTrackById}
          topicsByTrack={store.topicsByTrack}
          allActiveTopics={store.allActiveTopics}
          dailyTargetMinutes={store.dailyTargetMinutes}
          todayMinutesLogged={todayMinutesLogged}
          onSetDailyTargetMinutes={store.setDailyTargetMinutes}
          onAddGoal={store.addDailyGoal}
          onToggleGoal={store.toggleDailyGoal}
          onToggleGoalSync={store.toggleGoalSync}
          onRemoveGoal={store.removeDailyGoal}
          onReorderGoals={store.reorderDailyGoals}
          onMoveGoal={store.moveDailyGoal}
          onAddSubtask={store.addSubtask}
          onToggleSubtask={store.toggleSubtask}
          onRemoveSubtask={store.removeSubtask}
        />
      </FadeRise>

      {/* 4. AI Radar — Stay Updated (clean data-driven empty state, zero fake news) */}
      <FadeRise className="relative z-10">
        <AiRadarSection
          items={store.radarItems}
          lastUpdatedAt={store.radarLastUpdatedAt}
          onAddUserItem={store.addUserRadarItem}
          onRemoveItem={store.removeRadarItem}
        />
      </FadeRise>

      {/* 5. Learning Progress, Focus & Linked Capstone Projects */}
      <FadeRise className="relative z-10">
        <LearningInsightsCard
          tracks={store.allActiveTracks}
          trackStatsById={store.trackStatsById}
          topicsCompletedLast14Days={store.topicsCompletedLast14Days}
          weeklyTotalHours={weeklyTotalHours}
          currentFocusTopic={store.overallStats.currentFocusTopic}
          nextMilestone={store.overallStats.nextMilestone}
        />
      </FadeRise>
    </motion.div>
  );
}
