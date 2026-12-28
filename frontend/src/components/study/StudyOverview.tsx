import { motion } from 'framer-motion';
import { StudyTimerCard, type StudyTimerCardProps } from '../StudyTimerCard';
import type { RoadmapTopicSeed } from '../../types/study';

interface WeeklyDayPoint {
  dateStr: string;
  label: string;
  isToday: boolean;
  minutes: number;
  hours: number;
}

interface StudyOverviewProps {
  totalStudyHours: number;
  completedSessionsCount: number;
  overallPct: number;
  completedTopics: number;
  totalTopics: number;
  learningTopics: number;
  streakDays: number;
  todaysGoalsCompleted: number;
  todaysGoalsTotal: number;
  todaysGoalsPct: number;
  dailyTargetMinutes: number;
  weeklyActivity: WeeklyDayPoint[];
  currentFocusTopic: RoadmapTopicSeed | null;
  studyCardProps: StudyTimerCardProps;
  onJumpToRoadmap: () => void;
  onJumpToPlan: () => void;
}

function formatHours(hours: number): string {
  if (hours <= 0) return '0.0';
  if (hours < 10) return hours.toFixed(1);
  return String(Math.round(hours));
}

export function StudyOverview({
  totalStudyHours,
  completedSessionsCount,
  overallPct,
  completedTopics,
  totalTopics,
  learningTopics,
  streakDays,
  todaysGoalsCompleted,
  todaysGoalsTotal,
  todaysGoalsPct,
  dailyTargetMinutes,
  weeklyActivity,
  currentFocusTopic,
  studyCardProps,
  onJumpToRoadmap,
  onJumpToPlan,
}: StudyOverviewProps) {
  const maxMinutes = Math.max(30, ...weeklyActivity.map((d) => d.minutes));
  const weekTotalMin = weeklyActivity.reduce((s, d) => s + d.minutes, 0);
  const weekTotalHrs = (weekTotalMin / 60).toFixed(1);

  return (
    <section id="study-overview" className="space-y-4 font-soft" aria-label="Study dashboard overview">
      {/* 4 Dynamic KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="room-card rounded-[22px] p-4 sm:p-5 border-[1.5px] border-[#C1D4EE]"
          style={{ background: 'linear-gradient(155deg, #EEF5FD 0%, #D9E8F9 100%)' }}
        >
          <span className="block text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#35557B]">
            Total learning
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-pixel text-[38px] sm:text-[44px] leading-none font-bold text-[#142D4C] tabular-nums">
              {formatHours(totalStudyHours)}
            </span>
            <span className="text-[15px] font-bold text-[#35557B]">hrs</span>
          </div>
          <p className="m-0 mt-1.5 text-[12.5px] text-[#3A5A80]">
            {completedSessionsCount === 0
              ? 'Start the timer to log hours'
              : `${completedSessionsCount} completed ${completedSessionsCount === 1 ? 'session' : 'sessions'}`}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="room-card rounded-[22px] p-4 sm:p-5 border-[1.5px] border-[#EBC0D8]"
          style={{ background: 'linear-gradient(155deg, #FEF2F8 0%, #F8DCEB 100%)' }}
        >
          <span className="block text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#7D2B56]">
            Roadmap progress
          </span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-pixel text-[38px] sm:text-[44px] leading-none font-bold text-[#561A3A] tabular-nums">
              {overallPct}%
            </span>
          </div>
          <div className="mt-2 h-[7px] w-full rounded-full bg-white/75 overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[#D26BA2]"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="room-card rounded-[22px] p-4 sm:p-5 border-[1.5px] border-[#C4D5AB]"
          style={{ background: 'linear-gradient(155deg, #F1F6E8 0%, #E0EACE 100%)' }}
        >
          <span className="block text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#466126]">
            Topics completed
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-pixel text-[38px] sm:text-[44px] leading-none font-bold text-[#253813] tabular-nums">
              {completedTopics}
            </span>
            <span className="text-[15px] font-bold text-[#4C652D]">/ {totalTopics}</span>
          </div>
          <p className="m-0 mt-1.5 text-[12.5px] text-[#445C27]">
            {learningTopics > 0 ? `${learningTopics} currently learning` : 'Pick a topic to start'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="room-card rounded-[22px] p-4 sm:p-5 border-[1.5px] border-[#ECD1A2]"
          style={{ background: 'linear-gradient(155deg, #FFF9EB 0%, #FAEBC7 100%)' }}
        >
          <span className="block text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#7D551A]">
            Learning streak
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-pixel text-[38px] sm:text-[44px] leading-none font-bold text-[#52350B] tabular-nums">
              {streakDays}
            </span>
            <span className="text-[15px] font-bold text-[#7D551A]">
              {streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="m-0 mt-1.5 text-[12.5px] text-[#6F4C18]">
            {streakDays > 0 ? 'Keep showing up softly!' : 'Log a session or topic today'}
          </p>
        </motion.div>
      </div>

      {/* Main Split Row: Weekly Activity + Today's Goals Summary  |  Live Study Timer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 flex flex-col gap-4">
          {/* Weekly Study Activity (real sessions from useStudyTimer) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="room-card rounded-[24px] bg-[#FFFDF8] border-[1.5px] border-[#EADCE4] p-5 flex-1 flex flex-col justify-between gap-4"
            style={{ boxShadow: '0 6px 20px rgba(138, 43, 99, 0.05)' }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D5B6C]">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
                  Weekly study activity
                </span>
                <h2 className="font-serif-editorial m-0 mt-0.5 text-[28px] font-bold text-[#1C1418] leading-tight">
                  Last 7 days
                </h2>
              </div>

              <div className="rounded-full bg-[#FBF2F7] border border-[#EBCBE0] px-3 py-1 text-[12.5px] font-bold text-[#7A2150] tabular-nums">
                {weekTotalHrs} hrs logged · goal {Math.round(dailyTargetMinutes / 60 * 10) / 10}h/day
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-[132px] pt-4">
              {weeklyActivity.map((day) => {
                const heightPct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxMinutes) * 100)) : 5;
                return (
                  <div key={day.dateStr} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-bold text-[#6E5663] tabular-nums h-[15px]">
                      {day.minutes > 0 ? `${day.minutes}m` : ''}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        title={`${day.label}: ${day.minutes} min`}
                        className="w-full max-w-[38px] rounded-t-[10px] rounded-b-[4px]"
                        style={{
                          background:
                            day.minutes > 0
                              ? day.isToday
                                ? 'linear-gradient(180deg, #E07AB5 0%, #8A2B63 100%)'
                                : 'linear-gradient(180deg, #B6CBEA 0%, #709CD1 100%)'
                              : '#EFE7EC',
                        }}
                      />
                    </div>
                    <span
                      className="text-[12px] font-bold"
                      style={{ color: day.isToday ? '#8A2B63' : '#6A5862' }}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {weekTotalMin === 0 && (
              <p className="m-0 text-[13px] text-[#7D6572] bg-[#FAF4F7] border border-dashed border-[#E6CDD9] rounded-[14px] px-3.5 py-2">
                No study sessions recorded yet this week — press <strong>Start focus</strong> on the timer to fill your first bar.
              </p>
            )}
          </motion.div>

          {/* Compact Today's Learning Goals + Focus Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={onJumpToPlan}
              className="room-card text-left rounded-[20px] bg-[#FFFDF8] border-[1.5px] border-[#E8D5DF] p-4 space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7D2B56]">
                  Today’s learning goals
                </span>
                <span className="font-pixel text-[14px] font-bold text-[#8A2B63] tabular-nums">
                  {todaysGoalsCompleted}/{todaysGoalsTotal}
                </span>
              </div>
              <div className="text-[16px] font-bold text-[#1A1417]">
                {todaysGoalsTotal === 0
                  ? 'Plan today’s calm study goals →'
                  : todaysGoalsCompleted === todaysGoalsTotal
                    ? 'All study goals completed!'
                    : `${todaysGoalsTotal - todaysGoalsCompleted} remaining today`}
              </div>
              <div className="h-[7px] w-full rounded-full bg-[#F5EAF0] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${todaysGoalsPct}%` }}
                  transition={{ duration: 0.45 }}
                  className="h-full rounded-full bg-[#E07AB5]"
                />
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={onJumpToRoadmap}
              className="room-card text-left rounded-[20px] bg-[#F2F6EB] border-[1.5px] border-[#C6D5AE] p-4 space-y-1.5 cursor-pointer"
            >
              <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B6328]">
                Up next in roadmap
              </span>
              <div className="text-[16px] font-bold text-[#253615] leading-snug line-clamp-1">
                {currentFocusTopic ? currentFocusTopic.title : 'Every topic complete!'}
              </div>
              <div className="text-[12.5px] font-semibold text-[#506830]">
                {currentFocusTopic
                  ? `~${currentFocusTopic.estimatedHours}h · ${currentFocusTopic.level} →`
                  : 'Time to build & celebrate →'}
              </div>
            </motion.button>
          </div>
        </div>

        {/* Reuse the EXACT single live StudyTimerCard instance (no duplicate timers!) */}
        <div className="xl:col-span-5 flex flex-col">
          <div className="flex-1 flex [&>*]:w-full">
            <StudyTimerCard {...studyCardProps} />
          </div>
        </div>
      </div>
    </section>
  );
}
